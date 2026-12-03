from dataclasses import replace
from math import pi, prod
from statistics import stdev

import pytest

from src.models import (Experiment, allocations, area_radii, arbitrage, capitalization,
                        compound, objective, orders, sampling, secondary_transfer, simulate,
                        tracking, weights)


def test_dated_voo_holdings_exposure(data):
    fund = data["fund"]
    assert (fund["fund_ticker"], fund["as_of"], fund["example_usd"]) == ("VOO", "2026-09-30", 1000)
    rows = fund["exposure"]
    assert [(row.get("ticker"), row["weight_bps"], row["usd"]) for row in rows] == [
        ("NVDA", 840, 84), ("AAPL", 740, 74), ("MSFT", 580, 58), ("AMZN", 370, 37), (None, 7470, 747)
    ]
    assert sum(row["usd"] for row in rows) == fund["example_usd"]


@pytest.mark.parametrize("caps", [[1, 2, 3], [0, 7], [5], [40, 30, 20, 10]])
def test_weights_normalize_and_are_scale_invariant(caps):
    base = weights(caps)
    assert sum(base) == pytest.approx(1)
    assert all(w >= 0 for w in base)
    assert base == pytest.approx(weights([13 * x for x in caps]))


def test_float_adjustment_and_circle_areas():
    assert capitalization([2, 8], [100, 25], [.75, .25]) == [150, 50]
    sizes = [40, 30, 20, 10]
    areas = [pi * r * r for r in area_radii(sizes, 5)]
    assert [a / sum(areas) for a in areas] == pytest.approx([.4, .3, .2, .1])


@pytest.mark.parametrize("caps", [[], [0, 0], [1, -2], [float("nan")], [float("inf")]])
def test_invalid_weights(caps):
    with pytest.raises(ValueError):
        weights(caps)


def test_invalid_float_and_allocation():
    with pytest.raises(ValueError):
        capitalization([1], [1], [1.01])
    with pytest.raises(ValueError):
        allocations(100, [.3, .6], [2, 4])
    with pytest.raises(ValueError):
        allocations(100, [1], [0])


def test_full_replication_survives_price_change(data):
    market = data["market"]
    assert sum(market["initial"]) == market["value"] == 1_000_000
    assert market["new_caps"] == [50, 30, 20, 10]
    assert market["new_w"] == pytest.approx([50 / 110, 30 / 110, 20 / 110, 10 / 110])
    for prices, holdings in [(market["price"][:4], market["initial"]),
                              (market["new_price"], market["marked"])]:
        assert [p*q for p,q in zip(prices, market["shares"], strict=True)] == holdings
    assert market["marked"] == [500_000, 300_000, 200_000, 100_000]
    assert market["price_orders"] == pytest.approx([0]*4, abs=1e-8)


def test_reconstitution_balances_cash_and_holdings(data):
    market = data["market"]
    assert market["replacement"] == [0, 0, 0, -100_000, 100_000]
    assert sum(market["replacement"]) == 0
    ending = [a+b for a,b in zip([*market["initial"],0],market["replacement"],strict=True)]
    assert ending == [400_000, 300_000, 200_000, 0, 100_000]
    assert sum(ending) == market["value"]
    assert orders([2, 1], [1, 2]) == [1, -1]


def test_optimization_constraints_and_out_of_sample_evaluation(data):
    s = data["sampling"]
    x = s["weights"]
    assert len(s["subset"]) == 18
    assert sum(x) == pytest.approx(1, abs=1e-10)
    assert min(x) >= 0
    assert all(x[i] == 0 for i in set(range(108)) - set(s["subset"]))
    assert s["objective"] <= s["initial_objective"]
    assert s["weights"] == sampling()["weights"]
    assert len(s["sampled_returns"]) == s["test_days"] == 100
    assert len(s["benchmark_returns"]) == s["test_days"]
    assert s["sampled_curve"][-1] == pytest.approx(prod(1+r for r in s["sampled_returns"]))
    assert s["error"] == pytest.approx(stdev(a-b for a,b in zip(s["sampled_returns"],s["benchmark_returns"])))


def test_covariance_is_symmetric_positive_semidefinite():
    s = sampling()
    cov = s["covariance"]
    for i, row in enumerate(cov):
        assert row[i] > 0
        assert row == pytest.approx([col[i] for col in cov])
        assert all(abs(entry) <= (row[i]*cov[j][j])**.5 for j,entry in enumerate(row))
    for j in range(5):
        v = [((i+1)*(j+1) % 31)/31 - .5 for i in range(len(cov))]
        assert sum(a*b*c for i,a in enumerate(v) for b,c in zip(v,cov[i])) >= -1e-12


def test_objective_known_covariance_and_turnover():
    x, w = [.7, .3], [.5, .5]
    assert objective(x,w,[[4,1],[1,9]],w,.1) == pytest.approx(.04*4-.08+.04*9+.1*.4)


def test_tracking_difference_is_not_tracking_error():
    r = tracking([-.001]*4, [0]*4)
    assert r["error"] == 0
    assert r["mean_gap"] == -.001
    assert r["difference"] == pytest.approx(.999**4-1)
    r = tracking([-.001,.001,-.001,.001],[0]*4)
    assert r["error"] > .001
    assert r["mean_gap"] == 0
    assert r["difference"] < 0


def test_creation_and_redemption_accounting(data):
    e = data["etf"]
    assert (e["basket_per_share"],e["premium_price"],e["unit"]) == (100,102,50_000)
    assert e["creation"] == dict(basket=5_000_000,etf=5_100_000,gross=100_000,net=100_000)
    assert e["redemption"] == dict(basket=5_000_000,etf=4_900_000,gross=100_000,net=100_000)
    assert arbitrage(100,102,50_000,5_000,30_000)["net"] == 65_000
    assert arbitrage(100,102,50_000,5_000,105_000)["net"] == -10_000


def test_secondary_transfer_conserves_outstanding_shares():
    assert secondary_transfer(22, 7, 3, 500) == (19,10,500)


@pytest.mark.parametrize("fee", [.001,.015])
def test_compounding_matches_iterative_accounting(fee):
    annual = 10_000
    for _ in range(30):
        annual *= 1.08
        annual -= annual * fee
    assert compound(10_000,.08,fee,30) == pytest.approx(annual)
    assert compound(10_000,.08,fee,30) != round(annual)


def test_fee_comparison(data):
    fees = data["fees"]
    assert fees["curves"][0][0] == fees["curves"][1][0] == 10_000
    assert fees["curves"][0][-1] > fees["curves"][1][-1]
    assert round(fees["curves"][0][-1]) == 97_651
    assert round(fees["curves"][1][-1]) == 63_944
    assert compound(10_000,.08,.001,0) == 10_000


def test_shock_flow_and_proportional_depth(data):
    r = data["experiments"]["strong"]
    assert r["reference"] == [1.1,1,1,1]
    assert r["flow"][0] == [40_000,30_000,20_000,10_000]
    assert sum(r["flow"][0]) == r["config"]["pulse"]
    assert all(sum(f) == 0 for f in r["flow"][1:])
    assert r["impact"][0] == [.01]*4
    assert r["prices"][1] == pytest.approx([1.055,1.01,1.01,1.01])
    assert r["prices"][2] == pytest.approx([1.07525,1.0055,1.0055,1.0055])
    assert simulate(Experiment()) == simulate(Experiment())


def test_zero_flow_and_equilibrium():
    no_flow = simulate(Experiment(pulse=0))
    assert all(impact == [0]*4 for impact in no_flow["impact"])
    assert all(row[1:] == [1]*3 for row in no_flow["prices"])
    equilibrium = simulate(Experiment(pulse=0,shock=0))
    assert all(row == [1]*4 for row in equilibrium["prices"])


def test_convergence_and_nonconvergence(data):
    for r in data["experiments"].values():
        d0,d1 = r["deviation"][0][0],r["deviation"][1][0]
        t = r["config"]["tolerance"]
        end = r["config"]["steps"]
        k = r["config"]["k"]
        d = [d0]+[d1*(1-k)**(step-1) for step in range(1,end+1)]
        assert r["metrics"][0]["maximum"] == pytest.approx(max(d))
        assert r["metrics"][0]["residual"] == pytest.approx(d[-1])
        assert r["metrics"][0]["first_within"] == next((i for i,x in enumerate(d) if x<=t),None)
        assert all(p > 0 for row in r["prices"] for p in row)
    assert data["experiments"]["slow"]["metrics"][0]["first_within"] is None


def test_controlled_changes_and_ownership(data):
    x = data["experiments"]
    config = x["strong"]["config"]
    assert {**config,"k":.12} == x["weak"]["config"]
    assert x["strong"]["flow"] == x["weak"]["flow"]
    for part in ("prices","metrics","impact","flow"):
        assert x["strong"][part] == x["ownership"][part]
    assert x["shallow"]["impact"][0][3] == 2*x["strong"]["impact"][0][3]
    assert x["large"]["impact"][0][3] == 3*x["strong"]["impact"][0][3]
    assert sum(x["distributed"]["flow"][0]) == 100_000


@pytest.mark.parametrize("changes", [dict(depth=(3,2,1,0)), dict(depth=(3,2,1,-1)),
                                     dict(k=0),dict(k=1.5),dict(pulse=-100_000_000)])
def test_invalid_market_parameters(changes):
    with pytest.raises(ValueError):
        simulate(replace(Experiment(),**changes))
