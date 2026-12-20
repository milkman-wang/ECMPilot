#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Verify and summarize the public ECMPilot field snapshot. Offline, Python 3.9+."""

import argparse
import csv
import hashlib
import json
import math
from collections import Counter
from pathlib import Path

DEFAULT = Path(__file__).resolve().parent.parent.parent / "docs/public/data"
CSV_FILES = ("targets", "windows", "trend", "histogram", "resources", "age",
             "reconnect", "overhead", "panel")


def require(ok, message):
    if not ok:
        raise ValueError(message)


def load(folder):
    expected = {"metadata.json"} | {name + ".csv" for name in CSV_FILES}
    lines = (folder / "SHA256SUMS").read_text(encoding="ascii").splitlines()
    entries = [line.split("  ") for line in lines]
    require(len(entries) == len(expected) and all(len(x) == 2 for x in entries)
            and {name for _, name in entries} == expected, "unexpected checksum manifest")
    for digest, name in entries:
        content = (folder / name).read_bytes()
        require(hashlib.sha256(content).hexdigest() == digest, "checksum mismatch: " + name)
    meta = json.loads((folder / "metadata.json").read_text(encoding="utf-8"))
    require(meta["dataset"] == "ecmpilot-field-01" and meta["schema"] == 1,
            "unsupported snapshot")
    data = {}
    for name in CSV_FILES:
        with (folder / (name + ".csv")).open(encoding="ascii", newline="") as stream:
            data[name] = []
            for row in csv.DictReader(stream):
                item = {}
                for key, value in row.items():
                    if key in ("target", "group", "mode"):
                        item[key] = value
                    else:
                        item[key] = int(value) if value.isdigit() else float(value)
                        require(math.isfinite(item[key]), "invalid value in " + name)
                data[name].append(item)
    verify(data, meta["field"])
    return data


def total(rows, key):
    return sum(row[key] for row in rows)


def verify(data, meta):
    rows = data["targets"]
    require(len(rows) == len({r["target"] for r in rows}) == meta["targets"]
            and Counter(r["group"] for r in rows) == meta["groups"], "target coverage")
    for r in rows:
        require(r["issued"] + r["empty"] + r["inactive"] ==
                r["answered"] + r["failed"] + r["timeout"] + r["lost"],
                "connection accounting")
        require(r["kept"] <= r["checked"] and r["available"] <= r["stock"],
                "inventory or retest count")
    windows = data["windows"]
    require([[w["from_s"], w["to_s"]] for w in windows] == meta["capture_ranges_s"]
            and sum(w["to_s"] - w["from_s"] for w in windows) == meta["capture_span_s"],
            "capture length")
    for w in windows:
        parts = [s for s in data["trend"] if s["window"] == w["window"]]
        cursor = w["from_s"]
        for s in parts:
            require(cursor == s["from_s"] < s["to_s"], "non-contiguous subwindows")
            cursor = s["to_s"]
        require(cursor == w["to_s"], "capture coverage")
        for field in ("preferred_n", "control_n", "preferred_valid", "control_valid",
                      "ordinary_n", "forward_n"):
            require(total(parts, field) == w[field], "subwindow count: " + field)
    for key in ("preferred", "control"):
        n = total(rows, key + "_valid")
        require(n == total(data["histogram"], key) == total(windows, key + "_valid"),
                "clean RTT count: " + key)
        require(n + total(rows, key + "_retry") == total(rows, key + "_n")
                == total(windows, key + "_n"), "captured count: " + key)
    overhead = data["overhead"][0]
    require(total(rows, "ordinary_n") == total(windows, "ordinary_n")
            and total(windows, "forward_n") == overhead["matched_syn"]
            and total(rows, "probes") == overhead["accounted"]
            and total(data["resources"], "samples") == overhead["samples"],
            "cross-table coverage")


def reduction(row, measure):
    control = row["control_" + measure + "_ms"]
    diff = control - row["preferred_" + measure + "_ms"]
    return diff, 100 * diff / control


def summarize(rows, measure, weight):
    pairs = [r for r in rows if r["control_valid"] and r["preferred_valid"]]
    require(pairs, "no matched targets in this selection")
    weights = [r["preferred_valid"] if weight == "business" else 1 for r in pairs]
    gains = [reduction(r, measure) for r in pairs]

    def average(index):
        return math.fsum(w * g[index] for w, g in zip(weights, gains)) / sum(weights)

    counts = {key: total(rows, key) for key in (
        "issued", "empty", "inactive", "conflicts", "checked", "kept", "answered",
        "retransmitted", "failed", "timeout", "lost", "available", "stock", "ordinary_n",
        "preferred_n", "preferred_retry", "preferred_valid", "control_n", "control_retry",
        "control_valid")}
    n = counts["issued"] + counts["empty"] + counts["inactive"]
    return {
        "targets": len(pairs), "connections": n, **counts,
        "hit_pct": 100 * counts["issued"] / n if n else None,
        "retention_pct": 100 * counts["kept"] / counts["checked"] if counts["checked"] else None,
        "measure": measure, "weight": weight, "gain_ms": average(0), "gain_pct": average(1),
        "mean_or_median_at_least_2pct": sum(
            max(reduction(r, m)[1] for m in ("mean", "median")) >= 2 for r in pairs),
        "p95_worse_ms": {r["target"]: round(-reduction(r, "p95")[0], 3)
                         for r in pairs if reduction(r, "p95")[0] < 0}
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=DEFAULT)
    parser.add_argument("--group", choices=("A", "B", "C"))
    parser.add_argument("--target", help="anonymous ID, e.g. T02")
    parser.add_argument("--measure", choices=("mean", "median", "p95"), default="mean")
    parser.add_argument("--weight", choices=("business", "equal"), default="business")
    args = parser.parse_args()
    try:
        data = load(args.data)
        selected = [r for r in data["targets"] if
                    (not args.group or args.group == r["group"]) and
                    (not args.target or args.target == r["target"])]
        report = summarize(selected, args.measure, args.weight)
    except (OSError, ValueError, KeyError, IndexError, ZeroDivisionError) as exc:
        parser.error(str(exc))
    if not (args.group or args.target):
        other = data["reconnect"]
        ages = data["age"]
        report["separate_studies"] = {
            "same_band": total(other, "fast_again") + total(other, "slow_again"),
            "repeats": total(other, "fast_n") + total(other, "slow_n"),
            "age_complete_pairs": total(ages, "valid_pairs"),
            "age_graded": total(ages, "graded"),
            "age_kept": total(ages, "kept"),
        }
    report = {k: round(v, 8) if isinstance(v, float) else v for k, v in report.items()}
    print(json.dumps(report, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
