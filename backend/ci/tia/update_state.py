#!/usr/bin/env python3
"""Stage 10 - remember what was tested, on the `tia-state` branch (checked out at .tia-state/).

    python backend/ci/tia/update_state.py --state .tia-state --env qa --report report/ --impact out/impact.json

  * history.json        every test result of this run -> durations (EMA), fail / flaky counts, last 20 statuses
  * last_tested.json    { "<env>": { "<repo>": {"sha": ..., "at": ..., "run": ...} } }
                        ADVANCED ONLY ON GO. After a NO-GO / INCOMPLETE the next run diffs from the same old
                        baseline, so a change is never "forgotten" because a red run moved the marker past it.

state_git.py save commits and pushes .tia-state/ afterwards (one small commit per run).
"""
from __future__ import annotations

import argparse
import datetime as dt
import os
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles are cp1252
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import History, read_json, write_json  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--state", required=True)
    ap.add_argument("--env", required=True)
    ap.add_argument("--report", required=True)
    ap.add_argument("--impact", required=True)
    a = ap.parse_args()

    state = Path(a.state)
    run_id = os.environ.get("GITHUB_RUN_ID") or os.environ.get("BUILD_TAG") or "local"   # GitHub / Jenkins
    now = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    summary = read_json(Path(a.report) / "summary.json")
    rows = read_json(Path(a.report) / "results.json", [])

    hist = History.load(state / "history.json")
    regression = summary["stage"] == "regression"
    for r in rows:
        # the regression report repeats the required waves: record only Tier 4 there (no double counting)
        if r["status"] != "not run" and (not regression or r["tier"] == 4):
            hist.record(r["id"], r["status"], float(r.get("duration_s") or 0), run_id)
    t4_failed = [r["id"] for r in rows if r["tier"] == 4 and r["status"] in ("failed", "timedOut")]
    hist.data["runs"].append({"run_id": run_id, "at": now, "env": a.env, "stage": summary["stage"],
                              "verdict": summary["verdict"], "selected": summary["selected_required"],
                              "catalog": summary["catalog_total"], "counts": summary["counts"],
                              "wall_minutes": summary["wall_minutes"],
                              "full_minutes_est": summary["full_regression_est_minutes_on_shards"],
                              "mode": summary["mode"], "impacted": summary["impacted_modules"],
                              "unmapped": len(summary["unmapped"]), "global": bool(summary["global_reasons"]),
                              # a Tier 4 test failing while the selected tiers were green = SELECTION MISS
                              "selection_miss": t4_failed if regression else []})
    hist.save(state / "history.json")
    if regression:
        print(f"[state] regression stage: {len(t4_failed)} Tier 4 failure(s) recorded as possible selection misses")
        return 0

    last = read_json(state / "last_tested.json", {})
    if summary["verdict"] == "GO":
        for r in read_json(a.impact)["repos"]:
            if r.get("head"):
                last.setdefault(a.env, {})[r["repo"]] = {"sha": r["head"], "at": now, "run": run_id}
        write_json(state / "last_tested.json", last)
        print(f"[state] GO: baseline for {a.env} moved to the deployed commits")
    else:
        print(f"[state] {summary['verdict']}: baseline kept (the next run re-tests these changes too)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
