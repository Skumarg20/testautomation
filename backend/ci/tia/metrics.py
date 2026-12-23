#!/usr/bin/env python3
"""TIA health metrics from the tia-state history (run weekly, or read in the step summary).

    python backend/ci/tia/metrics.py --history .tia-state/history.json [--days 30]

  selection ratio      tests selected / catalogue                          (lower = faster, if accuracy holds)
  selection miss rate  runs where a Tier 4 test failed in the async regression wave while the selected tiers
                       passed / regression waves run                       (target 0; every miss -> fix the map)
  escaped defects      enter manually: production bugs whose area had a GO (tracked in Jira, label tia-escape)
  wall time            median minutes to the FINAL report, and to the partial report target (20 min)
  time saved           sum(full regression estimate - wall time)
  full fallback rate   share of runs forced to full regression (GLOBAL / unmapped): high = the map needs work
  flaky rate           flaky results / results; the 10 flakiest tests (quarantine candidates)
"""
from __future__ import annotations

import argparse
import datetime as dt
import statistics
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import read_json  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--history", required=True)
    ap.add_argument("--days", type=int, default=30)
    a = ap.parse_args()
    h = read_json(a.history, {"tests": {}, "runs": []})
    since = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=a.days)
    runs = [r for r in h["runs"] if dt.datetime.fromisoformat(r["at"]) >= since]
    final = [r for r in runs if r.get("stage", "final") == "final"]
    reg = [r for r in runs if r.get("stage") == "regression"]
    if not final:
        print("no runs in the window")
        return 0
    sel = [r["selected"] / max(r.get("catalog") or 1, 1) for r in final]
    walls = [r["wall_minutes"] for r in final if r.get("wall_minutes")]
    saved = sum(max((r.get("full_minutes_est") or 0) - (r.get("wall_minutes") or 0), 0) for r in final)
    misses = [r for r in reg if r.get("selection_miss")]
    tests = h["tests"].values()
    total = sum(t["runs"] for t in tests) or 1
    print(f"window             last {a.days} days: {len(final)} runs, {len(reg)} regression waves")
    print(f"verdicts           " + ", ".join(f"{v}: {sum(r['verdict'] == v for r in final)}" for v in ("GO", "NO-GO", "INCOMPLETE")))
    print(f"selection ratio    median {statistics.median(sel):.1%} of the catalogue")
    print(f"selection misses   {len(misses)} of {len(reg)} regression waves"
          + "".join(f"\n                   run {r['run_id']}: {', '.join(r['selection_miss'][:8])}" for r in misses[:5]))
    if walls:
        print(f"wall time          median {statistics.median(walls):.0f} min, p90 {sorted(walls)[int(len(walls) * .9)]:.0f} min")
    print(f"time saved         ≈ {saved / 60:.0f} h of wall time vs full regression on the same runners")
    print(f"full fallback      {sum(r.get('global') for r in final) / len(final):.0%} of runs; "
          f"unmapped files in {sum(1 for r in final if r.get('unmapped'))} run(s)")
    print(f"flaky rate         {sum(t['flaky'] for t in tests) / total:.2%} of results")
    worst = sorted(h["tests"].items(), key=lambda kv: -kv[1]["flaky"] / max(kv[1]["runs"], 1))[:10]
    for tid, t in worst:
        if t["flaky"]:
            print(f"                   {tid}: {t['flaky']}/{t['runs']} flaky")
    return 0


if __name__ == "__main__":
    sys.exit(main())
