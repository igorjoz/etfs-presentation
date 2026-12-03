"""Reproduce the dated VOO inventory from the two N-PORT extracts in sources.md."""

import argparse
import csv
import json
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORT_DATE = "2026-09-30"


def import_snapshot(weights_file, names_file, retrieved):
    source = json.loads(weights_file.read_text(encoding="utf-8"), parse_float=Decimal)
    if source["holdings_as_of"] != REPORT_DATE or source["positions"] != 503:
        raise ValueError("This importer is for the September 2026 filing")
    weights = source["holdings"]
    with names_file.open(encoding="utf-8-sig", newline="") as file:
        names = {row["Ticker"]: row for row in csv.DictReader(file) if row["Ticker"]}
    # The CSV maps this holding to its October symbol. Keep the September symbol.
    names["PSKY"] = names.pop("SKYD")
    if names.keys() != weights.keys():
        raise ValueError("The sources disagree about which securities were held")
    rows = []
    for ticker, pct in weights.items():
        row = names[ticker]
        if abs(pct - Decimal(row["Weight (%)"])) > Decimal(".0005"):
            raise ValueError(f"{ticker} does not match the second extract to its displayed precision")
        # Integer parts per million preserve the four published decimal places in percent.
        rows.append(dict(ticker=ticker, name=row["Holding"], weight_ppm=int(pct*10000)))
    rows.sort(key=lambda row: (-row["weight_ppm"], row["ticker"]))
    remaining = 1_000_000 - sum(row["weight_ppm"] for row in rows)
    if remaining <= 0 or any(row["weight_ppm"] <= 0 for row in rows):
        raise ValueError("The reported weights do not allow a positive residual")
    rows.append(dict(ticker="", name="Other net assets", weight_ppm=remaining))
    snapshot = {
        "fund": "Vanguard S&P 500 ETF (ETF share class of Vanguard 500 Index Fund)",
        "benchmark": "S&P 500",
        "as_of": REPORT_DATE,
        "retrieved": retrieved,
        "coverage": "U.S. equity positions reported by the Vanguard 500 Index Fund",
        "unit": "Parts per million of the fund series' net assets",
        "source_url": source["filing_url"],
        "extract_url": "https://tickerinside.com/api/v1/fund/VOO.json",
        "cross_check_url": "https://etfiq.com/funds/voo/holdings/voo-holdings.csv",
        "attribution": source["cite_as"],
        "limitations": "503 positive-weight equity lines, with share classes kept separate. Two lines displayed at zero weight in ETFIQ have no drawable area. Other net assets is the calculated remainder and includes rounding, cash and net non-equity items. Security-level sectors are omitted because the filing does not report them.",
    }
    return snapshot, rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("weights", type=Path)
    parser.add_argument("names", type=Path)
    parser.add_argument("--retrieved", required=True)
    args = parser.parse_args()
    metadata, rows = import_snapshot(args.weights, args.names, args.retrieved)
    prefix = json.dumps(metadata, ensure_ascii=False, indent=2)[:-2]
    contents = ",\n".join("    " + json.dumps(row, ensure_ascii=False) for row in rows)
    output = ROOT / f"data/voo_equities_{REPORT_DATE}.json"
    output.write_text(prefix + ',\n  "holdings": [\n' + contents + "\n  ]\n}\n", encoding="utf-8")
