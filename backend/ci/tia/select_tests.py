#!/usr/bin/env python3
"""Stage 4 - test selection and prioritisation -> the test selection manifest (JSON).

    python backend/ci/tia/select_tests.py --impact out/impact.json --history .tia-state/history.json \
        --shards 5 --out out/manifest.json

Tiers
  T0  smoke / critical path (always, except mode impacted-only)
  T1  tests of DIRECTLY impacted modules (feature-matched tests first when only a feature changed), p0 -> p3
  T2  tests of INDIRECTLY impacted modules (and the rest of a module whose change was feature-level)
  T3  failed / flaky in the last N runs and not yet selected (catches "fixed?" and fragile areas)
  T4  everything else (full regression; required only in mode full, otherwise the optional async wave)

Waves (what runs together, then reports)
  smoke       T0                                      -> fail fast: a red smoke stops the run
  fast        T1 in priority order until the wall-time budget is used -> PARTIAL report
  rest        the remaining T1, T2, T3                -> FINAL report + GO / NO-GO
  regression  T4                                      -> optional, after the final report (or required in mode full)

Every selected test carries `reasons`: the change (repo:file -> rule) that selected it.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles are cp1252
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import PRIORITY_RANK, History, Spec, glob_match, load_catalog, load_map, read_json, write_json  # noqa: E402


def feature_selects(spec: Spec, sel: dict) -> bool:
    if any(glob_match(spec.id, g) for g in sel.get("ids", [])):
        return True
    rx = sel.get("title_regex")
    return bool(rx and re.search(rx, spec.title, re.I))


def short_reasons(mod_info: dict, limit: int = 3) -> list[str]:
    out = []
    for r in mod_info.get("reasons", [])[:limit]:
        where = f"{r.get('repo', '')}:{r.get('file', '')}".strip(":")
        out.append(f"{r['level']} {where} ({r.get('rule', '')})".strip())
    more = len(mod_info.get("reasons", [])) - limit
    if more > 0:
        out.append(f"... and {more} more change(s)")
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--impact", required=True)
    ap.add_argument("--map", default=None)
    ap.add_argument("--history", default=None)
    ap.add_argument("--shards", type=int, required=True, help="number of credentials available (N)")
    ap.add_argument("--budget-minutes", type=float, default=None, help="override selection.fast_wave_budget_minutes")
    ap.add_argument("--remaining", choices=["skip", "async", "required"], default="async",
                    help="what to do with T4 when the mode is not full")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    cfg = load_map(a.map)
    imp = read_json(a.impact)
    hist = History.load(a.history)
    sel_cfg = cfg.get("selection", {})
    budget_s = 60 * (a.budget_minutes or sel_cfg.get("fast_wave_budget_minutes", 20))
    window = int(sel_cfg.get("history_window", 5))
    mode = imp["effective_mode"]
    modules = imp["modules"]
    features = {m: (cfg["modules"].get(m) or {}).get("features") or {} for m in cfg.get("modules", {})}

    catalog = load_catalog(cfg)
    chosen: dict[str, dict] = {}

    def pick(spec: Spec, tier: int, reasons: list[str]) -> None:
        cur = chosen.get(spec.id)
        if cur and cur["tier"] <= tier:
            return
        chosen[spec.id] = {
            "id": spec.id, "file": spec.file, "module": spec.module, "priority": spec.priority,
            "category": spec.category, "company": spec.company, "creates_data": spec.creates_data,
            "changes_settings": spec.changes_settings, "serial": spec.serial,
            "est_s": hist.duration(spec), "recently_bad": hist.recently_bad(spec.id, window),
            "flaky_rate": round(hist.flaky_rate(spec.id), 3), "tier": tier, "reasons": reasons,
        }

    for s in catalog:
        info = modules.get(s.module)
        # T0 ------------------------------------------------------------------
        if s.smoke and mode != "impacted-only":
            pick(s, 0, ["smoke / critical path (always runs)"])
        if mode == "smoke-only":
            continue
        # T1 / T2 -------------------------------------------------------------
        if info and info["level"] in ("DIRECT", "GLOBAL"):
            if info["all_features"] or not info["features"]:
                pick(s, 1, short_reasons(info))
            else:
                hit = [f for f in info["features"] if feature_selects(s, (features[s.module].get(f) or {}).get("select", {}))]
                if hit:
                    pick(s, 1, [f"feature {', '.join(hit)}"] + short_reasons(info))
                else:
                    pick(s, 2, [f"same module as changed feature(s) {', '.join(info['features'])}"] + short_reasons(info, 1))
        elif info and info["level"] == "INDIRECT":
            pick(s, 2, short_reasons(info))
        # T3 ------------------------------------------------------------------
        if s.id not in chosen and hist.recently_bad(s.id, window):
            pick(s, 3, [f"failed or flaky in the last {window} runs"])
        # T4 / full ----------------------------------------------------------
        if s.id not in chosen:
            pick(s, 4, ["full regression (GLOBAL impact)" if mode == "full" else "remaining regression"])

    # cap T3 so a bad week does not double the run; the worst offenders first
    t3 = sorted((t for t in chosen.values() if t["tier"] == 3), key=lambda t: -t["flaky_rate"])
    for t in t3[int(sel_cfg.get("tier3_max", 40)):]:
        t["tier"], t["reasons"] = 4, t["reasons"] + ["(over the tier3_max cap)"]

    # order: tier, then priority, recently failing first, then CORE before others, then shortest first
    ordered = sorted(chosen.values(), key=lambda t: (
        t["tier"], PRIORITY_RANK.get(t["priority"], 2), not t["recently_bad"], t["category"] != "CORE", t["est_s"], t["id"]))

    # waves ------------------------------------------------------------------
    full_required = mode == "full" or a.remaining == "required"
    # The fast wave is filled by simulating the slots: with isolation "shared" a company's tests must stay on the
    # slot that owns that company, so "capacity = budget x N" would overfill one slot (seen in the dry run: 29 min
    # for a 20 min budget). A test goes in only if ITS slot still has room; serial tests wait for the rest wave.
    shared = cfg.get("isolation", "shared") == "shared"
    loads = [0.0] * max(a.shards, 1)
    owner: dict[str, int] = {}
    for t in ordered:
        fits = False
        if t["tier"] == 1 and not t["serial"]:
            slot = owner.get(t["company"]) if shared else None
            if slot is None:
                slot = min(range(len(loads)), key=loads.__getitem__)
            if loads[slot] + t["est_s"] <= budget_s:
                loads[slot] += t["est_s"]
                if shared:
                    owner[t["company"]] = slot
                fits = True
        if t["tier"] == 0:
            t["wave"] = "smoke"
        elif fits:
            t["wave"] = "fast"
        elif t["tier"] in (1, 2, 3) or full_required:
            t["wave"] = "rest"          # in mode full every test counts for the verdict
        else:
            t["wave"] = "regression"    # optional, runs after the final report
        t["required"] = t["tier"] < 4 or full_required
    if a.remaining == "skip" and mode != "full":
        ordered = [t for t in ordered if t["tier"] < 4]

    def stats(rows):
        return {"tests": len(rows), "est_minutes_serial": round(sum(r["est_s"] for r in rows) / 60, 1)}

    by_wave = {w: stats([t for t in ordered if t["wave"] == w]) for w in ("smoke", "fast", "rest", "regression")}
    by_tier = {f"T{i}": stats([t for t in ordered if t["tier"] == i]) for i in range(5)}
    full_s = sum(hist.duration(s) for s in catalog)
    manifest = {
        "mode": mode,
        "shards": a.shards,
        "catalog_total": len(catalog),
        "selected_required": sum(1 for t in ordered if t["required"]),
        "full_regression_est_minutes_serial": round(full_s / 60, 1),
        "full_regression_est_minutes_on_shards": round(full_s / 60 / max(a.shards, 1), 1),
        "by_wave": by_wave,
        "by_tier": by_tier,
        "fast_wave_budget_minutes": budget_s / 60,
        "tests": ordered,
    }
    write_json(a.out, manifest)
    (Path(a.out).parent / "mode.txt").write_text(mode + "\n", encoding="utf-8")   # for Jenkins / shell steps
    print(f"[select] mode {mode}: {manifest['selected_required']} required of {len(catalog)}; "
          + ", ".join(f"{w} {v['tests']} (~{v['est_minutes_serial']} min serial)" for w, v in by_wave.items()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
