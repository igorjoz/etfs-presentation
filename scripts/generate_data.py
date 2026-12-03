"""Export the numerical inputs and results consumed by the slide renderer."""

import csv
import json
import sys
from dataclasses import asdict, replace
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from src.models import (Experiment, allocations, area_radii, arbitrage, capitalization,
                        compound, orders, sampling, secondary_transfer, simulate, tracking, weights)


def fund_exposure(snapshot):
    """Approximate look-through exposure from the fund's published, rounded weights."""
    selected = snapshot["selected_holdings"]
    total_bps = 10_000
    remaining = total_bps - sum(row["weight_bps"] for row in selected)
    if remaining < 0 or any(row["weight_bps"] <= 0 for row in selected):
        raise ValueError("Invalid reported portfolio weights")
    rows = [*selected, {"name": "Rest of portfolio", "weight_bps": remaining}]
    return {**snapshot, "exposure": [
        {**row, "weight": row["weight_bps"] / total_bps,
         "usd": snapshot["example_usd"] * row["weight_bps"] / total_bps}
        for row in rows
    ]}


def generate():
    assets = list("ABCDE")
    price = [20, 15, 10, 5, 5]
    eligible_shares = [4] * 5
    float_factor = [0.5] * 5
    caps = capitalization(price, eligible_shares, float_factor)
    initial_caps = caps[:4]
    w = weights(initial_caps)
    value = 1_000_000
    initial, shares = allocations(value, w, price[:4])
    new_price = [price[0] * 1.25, *price[1:4]]
    new_caps = capitalization(new_price, eligible_shares[:4], float_factor[:4])
    marked = [p * q for p, q in zip(new_price, shares, strict=True)]
    updated_target, _ = allocations(sum(marked), weights(new_caps), new_price)
    replacement_weights = weights([*caps[:3], 0, caps[4]])
    replacement, _ = allocations(value, replacement_weights, price)
    base = Experiment(capitalization=tuple(initial_caps))
    configurations = dict(strong=base, weak=replace(base, k=0.12), zero=replace(base, pulse=0),
                          shallow=replace(base, depth=(4_000_000, 3_000_000, 2_000_000, 500_000)),
                          large=replace(base, pulse=300_000), ownership=replace(base, ownership_label=80),
                          distributed=replace(base, pressure_weights=(0.10, 0.20, 0.30, 0.40)),
                          slow=replace(base, k=0.02))
    annual_fees = [0.001, 0.015]
    fees = [[compound(10_000, 0.08, f, year) for year in range(31)] for f in annual_fees]
    opt = sampling()
    sampling_options = {}
    for count in (2, 3, 4):
        result = opt if count == 3 else sampling(representatives=count)
        sampling_options[count] = {key: result[key] for key in ("subset", "weights", "sampled_curve", "error", "difference")}
    data = dict(
        statistics=json.loads((ROOT / "data/verified_statistics.json").read_text(encoding="utf-8")),
        fund=fund_exposure(json.loads((ROOT / "data/voo_holdings_2026-09-30.json").read_text(encoding="utf-8"))),
        fund_equities=json.loads((ROOT / "data/voo_equities_2026-09-30.json").read_text(encoding="utf-8")),
        market=dict(assets=assets, price=price, caps=initial_caps, w=w, totals=[sum(initial_caps), sum(new_caps)],
                    radii=area_radii(initial_caps, 15), value=value, initial=initial, shares=shares,
                    new_price=new_price, new_caps=new_caps, new_w=weights(new_caps),
                    new_radii=area_radii(new_caps, 15), marked=marked, marked_value=sum(marked),
                    price_orders=orders(updated_target, marked), replacement_w=replacement_weights,
                    replacement=orders(replacement, [*initial, 0]), hhi=sum(x * x for x in w)),
        etf=dict(basket_per_share=100, premium_price=102, discount_price=98, unit=50_000,
                 creation=arbitrage(100, 102, 50_000), redemption=arbitrage(100, 98, 50_000, redeem=True),
                 cost_examples=[dict(fees=a, execution=b, **arbitrage(100, 102, 50_000, a, b))
                                for a, b in ((0, 0), (5_000, 30_000), (5_000, 105_000))],
                 transfer=secondary_transfer(1, 0, 1, 50_000)),
        fees=dict(annual=annual_fees, initial=10_000, gross=0.08, years=30,
                  curves=fees, gap=fees[0][-1]-fees[1][-1]),
        sampling={key: opt[key] for key in opt if key != "covariance"},
        sampling_options=sampling_options,
        tracking_examples=[tracking([-0.001]*4, [0]*4), tracking([-0.001,0.001,-0.001,0.001], [0]*4)],
        experiments={name: dict(config=asdict(config), **simulate(config))
                     for name, config in configurations.items()},
    )
    out = ROOT / "data/generated"
    out.mkdir(exist_ok=True)
    (out / "model.json").write_text(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False),
                                    encoding="utf-8")
    with (out / "simulation.csv").open("w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(["scenario", "step", "asset", "normalized_price", "normalized_reference",
                         "absolute_deviation", "next_step_flow_usd", "next_step_normalized_impact"])
        for name, scenario in data["experiments"].items():
            for step, row in enumerate(scenario["prices"]):
                for i, val in enumerate(row):
                    has_flow = step < len(scenario["flow"])
                    writer.writerow([name, step, assets[i], val, scenario["reference"][i],
                                     scenario["deviation"][step][i],
                                     scenario["flow"][step][i] if has_flow else "",
                                     scenario["impact"][step][i] if has_flow else ""])
    return data


if __name__ == "__main__":
    generate()
