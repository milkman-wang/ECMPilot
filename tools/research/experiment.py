#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Read local ECMPilot captures without a network connection. Python 3.9+."""

import argparse
import json
import math
from collections import Counter
from itertools import groupby
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


def percent(numerator, denominator):
    return round(100 * numerator / denominator, 4) if denominator else None


def allocation(counts):
    preferred = counts["issued"] - counts["pilot"]
    require(preferred >= 0, "pilot counters do not align with allocations")
    matches = preferred + counts["empty"] + counts["inactive"]
    return {
        "matches": matches, "preferred": preferred,
        "empty": counts["empty"], "inactive": counts["inactive"],
        "excluded_pilot": counts["pilot"], "hit_pct": percent(preferred, matches),
        "conflicts": counts["conflicts"], "graded": counts["checked"],
        "kept": counts["kept"], "retention_pct": percent(counts["kept"], counts["checked"]),
    }


def quick(target, paths):
    before, after = [json.loads(p.read_text(encoding="utf-8")) for p in paths]
    require(all(s["state"] == "running" and s["panel_api"] == 1 for s in (before, after)),
            "need two running API 1 snapshots")
    require(after["updated"] > before["updated"], "wait for a fresh snapshot")
    require(all(before[k] == after[k] for k in ("started", "config_hash")),
            "service restarted or configuration changed")
    a, b = [s["targets"][target] for s in (before, after)]
    keys = ("wan", "address", "device", "target", "port", "mode", "strategy")
    require(all(a[k] == b[k] for k in keys), "target identity changed")

    def delta(old, new, field):
        require(new[field] >= old[field], "counter reset, take a new baseline")
        return new[field] - old[field]

    counts = {key: delta(a, b, key) for key in ("issued", "conflicts", "checked", "kept")}
    for key in ("empty", "inactive"):
        counts[key] = delta(a, b, "fallback_" + key)
    counts["pilot"] = delta(a["stats"]["pilot"], b["stats"]["pilot"], "Attempted")
    stats = {}
    for kind in ("optimized", "ordinary", "control", "recheck", "explore"):
        old, new = a["stats"][kind], b["stats"][kind]
        stats[kind] = {key: delta(old, new, key) for key in
                       ("Attempted", "Connected", "Failed", "Timeout", "Retransmit", "BindError", "Lost")}
    return {
        "mode": b["mode"], "elapsed_s": after["updated"] - before["updated"],
        "end_state": b["state"], "ready": b["available"], "goal": b["stock"],
        "allocation": allocation(counts), "observed": stats,
    }


def distribution(samples):
    """Keep exact pooled quantiles only when every valid observation has a bin."""
    n = sum(s["N"] for s in samples)
    if not n:
        return {"n": 0, "median_ms": None, "p95_ms": None}
    if len(samples) == 1:
        return {"n": n, "median_ms": samples[0]["Median"], "p95_ms": samples[0]["P95"]}
    bins = Counter()
    for sample in samples:
        if sum(count for _, count in sample["Bins"] or []) != sample["N"]:
            return {"n": n, "median_ms": None, "p95_ms": None}
        for us, count in sample["Bins"]:
            require(us > 0 and count > 0, "invalid latency bins")
            bins[us] += count
    ordered = sorted(bins.items())

    def rank(index):
        for us, count in ordered:
            index -= count
            if index < 0:
                return us / 1000
        raise ValueError("invalid quantile rank")

    median = (rank((n - 1) // 2) + rank(n // 2)) / 2
    return {"n": n, "median_ms": round(median, 4), "p95_ms": rank((95 * n - 1) // 100)}


def compare(rows, key):
    pairs = [(r["Control"], r[key]) for r in rows if r["Control"]["N"] and r[key]["N"]]
    if not pairs:
        return None
    require(all(c["Mean"] > 0 and v["Mean"] > 0 for c, v in pairs), "invalid mean")
    n = sum(v["N"] for _, v in pairs)
    base = math.fsum(c["Mean"] * v["N"] for c, v in pairs) / n
    measured = math.fsum(v["Mean"] * v["N"] for _, v in pairs) / n
    return {
        "matched_intervals": len(pairs),
        "control": distribution([c for c, _ in pairs]),
        "measured": distribution([v for _, v in pairs]),
        "weighted_control_mean_ms": round(base, 4),
        "mean_ms": round(measured, 4), "gain_ms": round(base - measured, 4),
        "gain_pct": percent(base - measured, base),
        "p95_worse_intervals": sum(v["P95"] > c["P95"] for c, v in pairs),
    }


def summarize(rows):
    totals = Counter()
    for row in rows:
        totals.update(row["Counts"])
    names = ("business_attempts", "business_connected", "business_failed", "business_timeouts",
             "business_retransmitted", "probe_attempts", "probe_failed", "probe_timeouts",
             "probe_retransmitted", "probe_bind_errors", "probe_rx_bytes", "probe_tx_bytes",
             "probes_accounted")
    require(all(k in row["Counts"] for row in rows for k in names),
            "incomplete history, use a current core")
    groups = ("Control", "Optimized", "Recheck", "Ordinary")
    return {
        "intervals": len(rows), "covered_s": sum(r["At"] - r["From"] for r in rows),
        "allocation": allocation(totals),
        "counters": {k: totals[k] for k in names},
        "valid": {k: sum(r[k]["N"] for r in rows) for k in groups},
        "dropped": {k: sum(r[k]["Dropped"] for r in rows) for k in groups},
        "business": compare(rows, "Optimized"), "probe": compare(rows, "Recheck"),
    }


def history(mode, path):
    with path.open(encoding="utf-8") as stream:
        header = json.loads(next(stream))
        require(header["format"] == 1 and header["mode"] == mode, "unexpected capture mode")
        start, end = header["from"], header["to"]
        require(0 < start < end, "invalid period")
        rows = []
        for line in stream:
            row = json.loads(line)
            if row == {"finished": True}:
                require(not stream.read().strip(), "extra data after end of capture")
                break
            require("error" not in row, "core history unavailable")
            require(row["Target"] == header["target"], "mixed targets")
            require(start <= row["From"] <= row["At"] <= end, "row outside requested period")
            if row["From"] < row["At"]:
                rows.append(row)
        else:
            raise ValueError("incomplete capture, collect again")

    rows.sort(key=lambda row: row["From"])
    require(all(a["At"] <= b["From"] for a, b in zip(rows, rows[1:])),
            "overlapping intervals or a clock change")
    observed = sum(r["At"] - r["From"] for r in rows)
    report = {
        "requested_s": end - start, "covered_s": observed, "uncovered_s": end - start - observed,
        "coverage_pct": percent(observed, end - start), "segments": [],
    }

    def identity(row):
        return row["WAN"], row["Address"], row["Remote"]

    for _, group in groupby(rows, identity):
        period = list(group)
        segment = {"from_s": period[0]["From"] - start, "to_s": period[-1]["At"] - start,
                   **summarize(period)}
        if mode == "long":
            segment["by_day"] = [
                {"day": idx + 1, **summarize(list(day))}
                for idx, day in groupby(period, lambda r: (r["From"] - start) // 86400)
            ]
        report["segments"].append(segment)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_subparsers(dest="mode", required=True)
    snap = modes.add_parser("quick", help="difference of two live snapshots")
    snap.add_argument("target")
    snap.add_argument("before", type=Path)
    snap.add_argument("after", type=Path)
    for mode in ("standard", "long"):
        modes.add_parser(mode, help="closed intervals from collect.sh").add_argument("file", type=Path)
    args = parser.parse_args()
    try:
        if args.mode == "quick":
            result = quick(args.target, (args.before, args.after))
        else:
            result = history(args.mode, args.file)
        print(json.dumps(result, indent=2, allow_nan=False))
    except ValueError as error:
        parser.error(str(error))
    except (OSError, KeyError, TypeError, StopIteration, AttributeError):
        parser.error("cannot read expected ECMPilot fields, check the input files and target")


if __name__ == "__main__":
    main()
