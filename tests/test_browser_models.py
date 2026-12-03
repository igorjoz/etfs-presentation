import json
import math
import shutil
import subprocess
from pathlib import Path

import pytest

from src.models import evaluate_sampling, sampling_observations

ROOT = Path(__file__).resolve().parents[1]


def assert_nested_close(actual, expected):
    if isinstance(expected, dict):
        for key, value in expected.items():
            assert_nested_close(actual[key], value)
    elif isinstance(expected, (list, tuple)):
        assert len(actual) == len(expected)
        for found, desired in zip(actual, expected, strict=True):
            assert_nested_close(found, desired)
    elif isinstance(expected, float):
        assert math.isclose(actual, expected, rel_tol=1e-10, abs_tol=1e-9)
    else:
        assert actual == expected


@pytest.fixture(scope="module")
def computed(data):
    if not shutil.which("node"):
        pytest.skip("Node is required for browser-model parity")
    script = """
      const {readFileSync}=require('node:fs');
      const {reprice,fees,arbitrage,simulate,exposure,diversified,decline,ownership}=require('./src/lab-models.js');
      const data=JSON.parse(readFileSync('data/generated/model.json','utf8'));
      const f=data.fees, e=data.etf;
      console.log(JSON.stringify({
        price:reprice(data.market,.25),
        fee:fees(f.initial,f.gross,f.annual,f.years),
        create:arbitrage(e.basket_per_share,e.premium_price,e.unit,0),
        redeem:arbitrage(e.basket_per_share,e.discount_price,e.unit,0),
        costly:arbitrage(e.basket_per_share,e.premium_price,e.unit,125000),
        exposure:exposure(data.fund,1000),
        scaled:exposure(data.fund,2400),
        diversified:[diversified(1000,10,0,0,-.5),diversified(1000,10,0,0,.5),diversified(1000,10,1,0,-.5)],
        decline:decline(10000,-.2),
        ownership:[ownership(.25),ownership(.6)],
        experiments:Object.fromEntries(Object.entries(data.experiments).map(
          ([name,{config}])=>[name,simulate(config)]))
      }));
    """
    result = subprocess.run(["node","-e",script],cwd=ROOT,capture_output=True,check=True,text=True,encoding="utf-8")
    return data,json.loads(result.stdout)


def test_price_fee_and_arbitrage_browser_parity(computed):
    data, browser = computed
    expected = data["market"]
    assert_nested_close(browser["price"], {
        "prices":expected["new_price"],"holdings":expected["marked"],"total":expected["marked_value"],
        "caps":expected["new_caps"],"weights":expected["new_w"],"trades":expected["price_orders"],
    })
    assert_nested_close(browser["fee"], data["fees"])
    assert browser["create"]["gross"] == browser["redeem"]["gross"] == 100_000
    assert browser["costly"]["net"] == -25_000


def test_market_browser_model_matches_full_python_trajectories(computed):
    data, browser = computed
    assert_nested_close(browser["experiments"],data["experiments"])
    runs = browser["experiments"]
    assert [runs[preset]["metrics"][0]["first_within"] for preset in ("strong","weak","zero")] == [5,23,6]
    assert [runs[preset]["impact"][0][3] for preset in ("strong","shallow","large")] == [.01,.02,.03]
    assert runs["ownership"]["prices"] == runs["strong"]["prices"]


def test_sampling_options_respect_candidate_support(computed):
    data,_ = computed
    for representatives, outcome in data["sampling_options"].items():
        assert len(outcome["subset"]) == int(representatives)*data["sampling"]["sectors"]
        assert min(outcome["weights"]) >= 0
        assert sum(outcome["weights"]) == pytest.approx(1)
        assert all(w==0 or i in outcome["subset"] for i,w in enumerate(outcome["weights"]))


def test_held_out_observations_cannot_change_sampled_weights():
    universe, sectors, train, held_out = sampling_observations(721)
    original = evaluate_sampling(universe,sectors,train,held_out,721,3,.000002)
    alternate = [row[:] for row in held_out]
    for row in alternate:
        row[original["subset"][0]] += .015
    modified = evaluate_sampling(universe,sectors,train,alternate,721,3,.000002)
    assert (len(train),len(held_out)) == (192,100)
    assert original["covariance"] == modified["covariance"]
    assert original["weights"] == modified["weights"]
    assert original["sampled_curve"] != modified["sampled_curve"]


def test_story_exposure_sums_and_concentration(computed):
    source,browser = computed
    result = browser["exposure"]
    assert_nested_close(result["rows"],source["fund"]["exposure"])
    assert result["selected"] == pytest.approx(.253)
    assert result["rest"] == pytest.approx(.747)
    assert sum(r["usd"] for r in browser["scaled"]["rows"]) == pytest.approx(2400)


def test_diversification_handles_losers_winners_and_other_holdings(computed):
    _,browser = computed
    outcomes = browser["diversified"]
    assert [(r["single"],r["spread"]) for r in outcomes] == [(500,950),(1500,1050),(1000,950)]
    assert outcomes[0]["positions"] == [50] + [100]*9


def test_perfect_tracking_and_ownership_labels(computed):
    _,browser = computed
    example = browser["decline"]
    assert example["benchmark"] == example["tracker"]
    assert example["tracker"][0] == 10_000 and example["end"] == 8_000
    assert example["loss"] == -2000
    assert browser["ownership"] == [{"passive":.25,"active":.75},{"passive":.6,"active":.4}]
