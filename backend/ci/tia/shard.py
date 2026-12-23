#!/usr/bin/env python3
"""Stage 5 - duration-balanced sharding with company ownership, one shard per credential slot.

    python backend/ci/tia/shard.py --manifest out/manifest.json --slots 1,2,3,4,5 --out out/shards

Writes, per wave:  out/shards/<wave>/slot-<k>.txt   (spec files, one per line, run order)
                   out/shards/<wave>/serial.txt     (the @serial tests: run alone after the parallel shards)
                   out/shards/<wave>/plan.json      (who runs what, est. minutes per slot, the company owners)
                   out/shards/<wave>/slots.txt      (the slots that have tests, space-separated: read by the Jenkinsfile)
and, on GitHub Actions, a matrix per wave in $GITHUB_OUTPUT.

Why buckets, not single tests:
  MargBooks allows ONE tab per login, so a slot is one browser, tests one after another.
  BASELINE_EACH_TEST puts a company's Control Room settings back to its baseline at every test start, and 1215
  specs write bills/vouchers. Two slots on the same QA company at the same time would undo each other's
  settings and change each other's stock/outstanding figures. With isolation: shared every company is a bucket
  owned by ONE slot per wave; with isolation: per_user (each credential has its own copy of the QA companies)
  tests are spread one by one.

Balancing: Longest-Processing-Time-first greedy (biggest bucket to the least-loaded slot), within 4/3 of optimal.
A bucket larger than the ideal share is split ONLY into its read-only, no-settings tests when
`--split-readonly` is set (they cannot disturb the owner, though they can still read moving figures).
"""
from __future__ import annotations

import argparse
import heapq
import json
import os
import sys
from collections import defaultdict
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles are cp1252
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import load_map, read_json, write_json  # noqa: E402


def lpt(items: list[tuple[float, str, list[dict]]], slots: list[str]) -> dict[str, list[dict]]:
    """items: (seconds, bucket name, tests). Returns slot -> tests, balanced by seconds."""
    heap = [(0.0, i, s) for i, s in enumerate(slots)]
    heapq.heapify(heap)
    out: dict[str, list[dict]] = {s: [] for s in slots}
    for secs, _name, tests in sorted(items, key=lambda x: -x[0]):
        load, i, s = heapq.heappop(heap)
        out[s].extend(tests)
        heapq.heappush(heap, (load + secs, i, s))
    return out


def shard_wave(tests: list[dict], slots: list[str], isolation: str, split_readonly: bool) -> tuple[dict, list[dict], dict]:
    serial = [t for t in tests if t["serial"]]
    par = [t for t in tests if not t["serial"]]
    owners: dict[str, str] = {}
    if isolation == "per_user":
        items = [(t["est_s"], t["id"], [t]) for t in par]
        return lpt(items, slots), serial, owners

    buckets: dict[str, list[dict]] = defaultdict(list)
    for t in par:
        buckets[t["company"]].append(t)
    ideal = sum(t["est_s"] for t in par) / max(len(slots), 1)
    items = []
    for comp, ts in buckets.items():
        secs = sum(t["est_s"] for t in ts)
        if split_readonly and secs > ideal:
            ro = [t for t in ts if not t["creates_data"] and not t["changes_settings"]]
            rw = [t for t in ts if t not in ro]
            items.append((sum(t["est_s"] for t in rw), comp, rw))
            items += [(t["est_s"], f"{comp}#ro:{t['id']}", [t]) for t in ro]
        else:
            items.append((secs, comp, ts))
    plan = lpt(items, slots)
    for s, ts in plan.items():
        for t in ts:
            if t["creates_data"] or t["changes_settings"]:
                owners.setdefault(t["company"], s)
    return plan, serial, owners


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--map", default=None)
    ap.add_argument("--slots", required=True, help="credential slot numbers, e.g. 1,2,3,4,5 (N = how many)")
    ap.add_argument("--split-readonly", action="store_true")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    cfg = load_map(a.map)
    isolation = cfg.get("isolation", "shared")
    man = read_json(a.manifest)
    slots = [s.strip() for s in a.slots.split(",") if s.strip()]
    out = Path(a.out)
    gh_out = os.environ.get("GITHUB_OUTPUT")
    lines = []

    pos = {t["id"]: i for i, t in enumerate(man["tests"])}  # manifest order = tier/priority order
    for wave in ("smoke", "fast", "rest", "regression"):
        tests = [t for t in man["tests"] if t["wave"] == wave]
        # smoke is the fail-fast gate: always spread its read-only tests, whatever --split-readonly says
        plan, serial, owners = shard_wave(tests, slots, isolation, a.split_readonly or wave == "smoke")
        wdir = out / wave
        wdir.mkdir(parents=True, exist_ok=True)
        active = []
        summary = {"wave": wave, "isolation": isolation, "slots": {}, "serial": [t["id"] for t in serial],
                   "company_owner": owners}
        for s, ts in plan.items():
            # inside a slot: a company's tests stay together (fewer company switches), companies ordered by their
            # most important test, tests inside a company in manifest (tier -> priority) order
            first_pos: dict[str, int] = {}
            for t in ts:
                first_pos[t["company"]] = min(first_pos.get(t["company"], 10**9), pos[t["id"]])
            ts.sort(key=lambda t: (first_pos[t["company"]], pos[t["id"]]))
            (wdir / f"slot-{s}.txt").write_text("".join(t["file"] + "\n" for t in ts), encoding="utf-8")
            secs = sum(t["est_s"] for t in ts)
            summary["slots"][s] = {"tests": len(ts), "est_minutes": round(secs / 60, 1), "ids": [t["id"] for t in ts]}
            if ts:
                active.append(s)
        (wdir / "slots.txt").write_text(" ".join(active), encoding="utf-8")
        (wdir / "serial.txt").write_text("".join(t["file"] + "\n" for t in serial), encoding="utf-8")
        mins = [v["est_minutes"] for v in summary["slots"].values() if v["tests"]]
        summary["est_wall_minutes"] = round(max(mins, default=0) + sum(t["est_s"] for t in serial) / 60, 1)
        write_json(wdir / "plan.json", summary)
        matrix = json.dumps({"slot": active})
        lines += [f"matrix_{wave}={matrix}", f"has_{wave}={'true' if active or serial else 'false'}",
                  f"has_serial_{wave}={'true' if serial else 'false'}"]
        print(f"[shard] {wave}: {len(tests)} tests -> slots {[(s, summary['slots'][s]['tests'], summary['slots'][s]['est_minutes']) for s in plan]}"
              f" + {len(serial)} serial; est. wall {summary['est_wall_minutes']} min")

    if gh_out:
        with open(gh_out, "a", encoding="utf-8") as fh:
            fh.write("\n".join(lines) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
