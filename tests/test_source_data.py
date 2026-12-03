import json
from pathlib import Path

import pytest


ROOT = Path(__file__).resolve().parents[1]


def load(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def test_voo_net_asset_weights_and_exposure():
    filing = load("voo_equities_2026-09-30.json")
    positions = filing["holdings"]
    assert filing["as_of"] == "2026-09-30"
    assert filing["benchmark"] == "S&P 500"
    assert filing["source_url"].endswith("000003640526000657/")
    assert len(positions) == len({row["ticker"] for row in positions}) == 504
    assert all(row["weight_ppm"] > 0 for row in positions)
    assert sum(row["weight_ppm"] for row in positions) == 1_000_000
    weights = {row["ticker"]: row["weight_ppm"] for row in positions}
    featured = ("NVDA", "AAPL", "MSFT", "AMZN")
    assert sum(weights[ticker] for ticker in featured) == 252_323
    assert [round(1_000 * weights[ticker] / 1e6, 2) for ticker in featured] == [83.80, 73.69, 57.75, 37.08]
    assert sum(100_000 * weight / 1e6 for weight in weights.values()) == pytest.approx(100_000)
    assert weights[""] == 1_006
    assert "PSKY" in weights and "SKYD" not in weights


def test_fund_history_and_ownership_keep_their_source_populations():
    statistics = load("verified_statistics.json")
    history = statistics["fund_history"]
    observations = history["observations"]
    assert [(row["year"], row["index"], row["active"], row["assets_trillion"])
            for row in observations] == [
        (2010, 19, 81, 9.9), (2015, 28, 72, 14.9), (2020, 40, 60, 24.8), (2025, 52, 48, 36.6),
    ]
    assert history["index_assets_2025_trillion"] == 19.1
    assert "long-term" in history["coverage"] and "commodity ETFs" in history["exclusions"]
    stocks = statistics["stock_ownership"]
    assert stocks["as_of"] == f"{observations[-1]['year']}-12-31"
    assert (stocks["index"], stocks["active"], stocks["other"]) == (19, 11, 69)
    assert "99%" in stocks["rounding"] and stocks["unit"] == "Percent of U.S. stock market capitalization"
    month = statistics["monthly_snapshot"]
    index = month["index_usd_billions"]
    active = month["active_usd_billions"]
    assert month["as_of"] == "2026-10-31"
    assert (index, active) == (21608.0, 18327.2)
    assert round(100 * index / (index + active), 1) == month["index_pct"] == 54.1
