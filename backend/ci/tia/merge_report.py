#!/usr/bin/env python3
"""Stage 8 - merge every shard's Playwright JSON into ONE report: HTML + JUnit XML + JSON + Markdown summary.

    python backend/ci/tia/merge_report.py --results-dir dl/ --manifest out/manifest.json --impact out/impact.json \
        --stage partial|final|regression --out report/

--results-dir holds the downloaded shard artifacts, any layout: every `results.json` under it is read, and the
folder name `res-<wave>-<slot>` (set by run-shard.mjs / the Jenkinsfile) says which wave/credential slot ran it.

Verdict
  NO-GO       a smoke test failed, or a required test failed after its retries
  INCOMPLETE  a required test has no result (shard crashed / timed out / was cancelled) -> treated as NO-GO
  GO          every required test passed (flaky = passed on retry: GO, listed as a warning)
  At stage "partial" the verdict is PROVISIONAL (only smoke + fast wave are in).
"""
from __future__ import annotations

import argparse
import html
import os
import re
import sys
import time
from collections import Counter, defaultdict
from pathlib import Path
from xml.sax.saxutils import escape as xml_escape

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles are cp1252
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import read_json, write_json  # noqa: E402

ANSI = re.compile(r"\x1b\[[0-9;]*m")
STATUS_MAP = {"expected": "passed", "flaky": "flaky", "unexpected": "failed", "skipped": "skipped"}
SECRETS_RX = re.compile(r"(password|passwd|pwd|pin|token|login\?c=)[^\s&\"']*", re.I)


def clean_error(s: str) -> str:
    """No ANSI colour codes, no secrets (a hand-off URL carries the sign-in), at most 1500 chars."""
    return SECRETS_RX.sub(r"\1=***", ANSI.sub("", s or ""))[:1500]


def walk_suites(suites, file_hint=""):
    for s in suites or []:
        f = s.get("file") or file_hint
        for sp in s.get("specs", []):
            yield sp.get("file") or f, sp   # Playwright writes the path on the spec and on the file suite
        yield from walk_suites(s.get("suites"), f)


def read_shard(path: Path) -> list[dict]:
    m = re.search(r"res-(\w+)-([\w]+)", path.as_posix())
    wave, slot = (m.group(1), m.group(2)) if m else ("?", "?")
    data = read_json(path, {})
    rows = []
    for f, sp in walk_suites(data.get("suites")):
        for t in sp.get("tests", []):
            res = t.get("results", [])
            last = res[-1] if res else {}
            status = STATUS_MAP.get(t.get("status"), "failed")
            if last.get("status") == "timedOut" and status == "failed":
                status = "timedOut"
            err = "\n".join(clean_error(e.get("message", "")) for e in (last.get("errors") or [])[:2])
            att = [{"name": a.get("name"), "path": Path(a["path"]).name if a.get("path") else None}
                   for a in last.get("attachments", []) if a.get("name") in ("screenshot", "video", "trace")]
            rows.append({
                "file": "tests/" + f.replace("\\", "/").lstrip("/") if not f.startswith("tests/") else f,
                "title": sp.get("title", ""), "status": status, "wave": wave, "slot": slot,
                "duration_s": round(sum(r.get("duration", 0) for r in res) / 1000, 1),
                "retries": max(len(res) - 1, 0), "error": err, "attachments": att,
            })
    return rows


def junit(rows: list[dict], path: Path) -> None:
    by_mod = defaultdict(list)
    for r in rows:
        by_mod[r.get("module", "unknown")].append(r)
    out = ['<?xml version="1.0" encoding="UTF-8"?>', f'<testsuites name="MargBooks TIA" tests="{len(rows)}">']
    for mod, rs in sorted(by_mod.items()):
        fails = sum(r["status"] in ("failed", "timedOut", "not run") for r in rs)
        skips = sum(r["status"] == "skipped" for r in rs)
        out.append(f'  <testsuite name="{xml_escape(mod)}" tests="{len(rs)}" failures="{fails}" skipped="{skips}">')
        for r in rs:
            name = xml_escape(f"{r['id']} {r.get('title', '')[:150]}", {'"': "&quot;"})
            out.append(f'    <testcase classname="{xml_escape(mod)}.T{r.get("tier", "?")}" name="{name}" time="{r.get("duration_s", 0)}">')
            if r["status"] in ("failed", "timedOut", "not run"):
                out.append(f'      <failure message="{xml_escape(r["status"], {chr(34): "&quot;"})}">{xml_escape(r.get("error", ""))}</failure>')
            elif r["status"] == "skipped":
                out.append("      <skipped/>")
            elif r["status"] == "flaky":
                out.append("      <system-out>flaky: passed on retry</system-out>")
            out.append("    </testcase>")
        out.append("  </testsuite>")
    out.append("</testsuites>")
    path.write_text("\n".join(out), encoding="utf-8")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--results-dir", required=True)
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--impact", required=True)
    ap.add_argument("--stage", choices=["partial", "final", "regression"], required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    man = read_json(a.manifest)
    imp = read_json(a.impact)
    by_file = {t["file"]: t for t in man["tests"]}
    waves_in = {"partial": {"smoke", "fast"}, "final": {"smoke", "fast", "rest"},
                "regression": {"smoke", "fast", "rest", "regression"}}[a.stage]

    results: dict[str, dict] = {}
    for p in sorted(Path(a.results_dir).rglob("results.json")):
        for r in read_shard(p):
            t = by_file.get(r["file"])
            if not t:
                continue
            prev = results.get(t["id"])
            if prev and prev["status"] in ("passed", "flaky"):
                continue
            results[t["id"]] = {**t, **r}

    rows = []
    for t in man["tests"]:
        if t["wave"] not in waves_in:
            continue
        rows.append(results.get(t["id"]) or {**t, "status": "not run", "slot": "-", "duration_s": 0, "error":
                    "no result: the shard crashed, timed out or was cancelled before this test", "attachments": []})

    req = [r for r in rows if r["required"]]
    cnt = Counter(r["status"] for r in req)
    smoke_bad = [r for r in rows if r["tier"] == 0 and r["status"] not in ("passed", "flaky", "skipped")]
    failed = [r for r in req if r["status"] in ("failed", "timedOut")]
    missing = [r for r in req if r["status"] == "not run"]
    if smoke_bad and any(r["status"] != "not run" for r in smoke_bad):
        verdict = "NO-GO"
        why = f"{len(smoke_bad)} smoke test(s) failed: the deployment is broken"
    elif failed:
        verdict, why = "NO-GO", f"{len(failed)} required test(s) failed after retries"
    elif missing:
        verdict, why = "INCOMPLETE", f"{len(missing)} required test(s) have no result (treated as NO-GO)"
    else:
        verdict, why = "GO", "every required test passed" + (f" ({cnt['flaky']} flaky)" if cnt["flaky"] else "")
    if a.stage == "partial":
        verdict, why = f"PROVISIONAL {verdict}", why + " - smoke + fast wave only; the final report follows"

    per_mod = defaultdict(Counter)
    per_tier = defaultdict(Counter)
    for r in rows:
        per_mod[r["module"]][r["status"]] += 1
        per_tier[f"T{r['tier']}"][r["status"]] += 1

    started = float(os.environ.get("TIA_STARTED_EPOCH", "0") or 0)
    wall_min = round((time.time() - started) / 60, 1) if started else None
    full_min = man["full_regression_est_minutes_on_shards"]
    # Jenkins: BUILD_URL; GitHub Actions: server/repo/actions/runs/id; anything else: TIA_RUN_URL
    run_url = (os.environ.get("TIA_RUN_URL") or os.environ.get("BUILD_URL") or (
        f"{os.environ.get('GITHUB_SERVER_URL', '')}/{os.environ.get('GITHUB_REPOSITORY', '')}/actions/runs/"
        f"{os.environ['GITHUB_RUN_ID']}" if os.environ.get("GITHUB_RUN_ID") else ""))

    summary = {
        "stage": a.stage, "verdict": verdict, "why": why,
        "environment": os.environ.get("DEPLOY_ENV", ""), "deployed_at": os.environ.get("DEPLOY_TIME", ""),
        "run_url": run_url,
        "repos": imp.get("repos", []), "mode": man["mode"], "requested_mode": imp.get("requested_mode"),
        "global_reasons": imp.get("global_reasons", []),
        "impacted_modules": {m: v["level"] for m, v in imp.get("modules", {}).items()},
        "unmapped": imp.get("unmapped", []), "warnings": imp.get("warnings", []),
        "catalog_total": man["catalog_total"], "selected_required": man["selected_required"],
        "counts": dict(cnt), "in_this_report": len(rows),
        "per_module": {m: dict(c) for m, c in sorted(per_mod.items())},
        "per_tier": {t: dict(c) for t, c in sorted(per_tier.items())},
        "wall_minutes": wall_min, "full_regression_est_minutes_on_shards": full_min,
        "minutes_saved_est": round(full_min - wall_min, 1) if wall_min is not None else None,
        "failures": [{k: r.get(k) for k in ("id", "title", "module", "tier", "priority", "status", "slot", "wave",
                                            "error", "attachments", "reasons", "retries")} for r in {x["id"]: x for x in smoke_bad + failed + missing}.values()],
        "flaky": [r["id"] for r in rows if r["status"] == "flaky"],
    }

    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    write_json(out / "summary.json", summary)
    (out / "verdict.txt").write_text(verdict + "\n", encoding="utf-8")   # for Jenkins / shell steps
    write_json(out / "results.json", rows)
    junit(rows, out / "junit.xml")
    (out / "summary.md").write_text(markdown(summary), encoding="utf-8")
    (out / "index.html").write_text(html_report(summary, rows, imp, man), encoding="utf-8")
    print(f"[report] {a.stage}: {verdict} - {why}; {dict(cnt)}")
    return 0


# ----------------------------------------------------------------------------- renderers
def markdown(s: dict) -> str:
    icon = {"GO": "✅", "NO-GO": "❌", "INCOMPLETE": "⚠️"}.get(s["verdict"].split()[-1], "⏳")
    c = s["counts"]
    lines = [
        f"## {icon} {s['verdict']} — {s['environment']} ({s['stage']} report)",
        f"_{s['why']}_", "",
        f"| Passed | Failed | Flaky | Skipped | Not run | Selected / total |", "|---|---|---|---|---|---|",
        f"| {c.get('passed', 0)} | {c.get('failed', 0) + c.get('timedOut', 0)} | {c.get('flaky', 0)} | {c.get('skipped', 0)} "
        f"| {c.get('not run', 0)} | {s['selected_required']} / {s['catalog_total']} |", "",
        "**Commits:** " + "; ".join(f"`{r['repo']}` {str(r.get('base') or '-')[:8]}..{str(r.get('head') or '-')[:8]}"
                                     f" ({', '.join(r.get('authors') or []) or '-'})" for r in s["repos"]),
        "**Impacted:** " + (", ".join(f"{m} ({lv})" for m, lv in s["impacted_modules"].items()) or "none")
        + (f" — **FULL REGRESSION**: {s['global_reasons'][0].get('why')} `{s['global_reasons'][0].get('file', '')}`" if s["global_reasons"] else ""),
    ]
    if s["wall_minutes"] is not None:
        lines.append(f"**Time:** {s['wall_minutes']} min (full regression on the same runners ≈ {s['full_regression_est_minutes_on_shards']} min)")
    if s["unmapped"]:
        lines.append(f"⚠️ **{len(s['unmapped'])} unmapped file(s)** — widened the run; add rules to impact-map.yaml")
    if s["failures"]:
        lines += ["", "### Failures"] + [f"- `{f['id']}` [{f['module']}, T{f['tier']}, slot {f['slot']}] {f['status']}: "
                                         f"{(f['error'] or '').splitlines()[0][:140] if f['error'] else ''}" for f in s["failures"][:15]]
    if s["flaky"]:
        lines.append(f"\n**Flaky (passed on retry):** {', '.join(s['flaky'][:20])}")
    if s["run_url"]:
        lines.append(f"\n[Full report and artifacts]({s['run_url']})")
    return "\n".join(lines) + "\n"


def html_report(s: dict, rows: list[dict], imp: dict, man: dict) -> str:
    e = html.escape
    colour = {"passed": "#1a7f37", "flaky": "#9a6700", "failed": "#cf222e", "timedOut": "#cf222e",
              "not run": "#6e7781", "skipped": "#6e7781"}
    vcol = "#1a7f37" if s["verdict"].endswith("GO") and "NO-GO" not in s["verdict"] else "#cf222e"

    def table(head, body):
        return ("<table><thead><tr>" + "".join(f"<th>{e(h)}</th>" for h in head) + "</tr></thead><tbody>"
                + "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in body) + "</tbody></table>")

    status_cols = ["passed", "failed", "timedOut", "flaky", "skipped", "not run"]
    mod_rows = [[e(m)] + [str(c.get(k, 0)) for k in status_cols] for m, c in s["per_module"].items()]
    tier_rows = [[e(t)] + [str(c.get(k, 0)) for k in status_cols] for t, c in s["per_tier"].items()]
    change_rows = [[e(f["repo"]), e(f["file"]), e(f.get("status") or ""), e(", ".join(f.get("kinds", []))),
                    e(str(f.get("result"))), e("; ".join(f.get("functions", [])))[:200]] for f in imp.get("file_map", [])[:500]]
    fail_rows = [[e(f["id"]), e(f["module"]), f"T{f['tier']}", e(f["slot"]), f"<b style='color:{colour.get(f['status'], '#000')}'>{e(f['status'])}</b>",
                  f"<pre>{e(f['error'] or '')}</pre>", e(", ".join(a["name"] + ":" + str(a["path"]) for a in f.get("attachments") or [])),
                  e("; ".join(f.get("reasons") or []))] for f in s["failures"]]
    all_rows = [[e(r["id"]), e(r["module"]), f"T{r['tier']}", e(r["wave"]), e(str(r.get("slot", "-"))),
                 f"<span style='color:{colour.get(r['status'], '#000')}'>{e(r['status'])}</span>", str(r.get("duration_s", "")),
                 e("; ".join(r.get("reasons") or []))[:300]] for r in rows]
    unm = [[e(u["repo"]), e(u["file"]), e(str(u["fallback"]))] for u in s["unmapped"]]

    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>TIA report - {e(s['environment'])} - {e(s['verdict'])}</title>
<style>body{{font:14px system-ui,sans-serif;margin:24px;color:#1f2328}}h1{{color:{vcol}}}table{{border-collapse:collapse;margin:8px 0 24px;width:100%}}
th,td{{border:1px solid #d0d7de;padding:4px 8px;text-align:left;vertical-align:top}}th{{background:#f6f8fa}}pre{{white-space:pre-wrap;margin:0;max-height:160px;overflow:auto}}
.kpi{{display:inline-block;margin-right:24px}}.kpi b{{font-size:22px;display:block}}details{{margin:8px 0}}</style></head><body>
<h1>{e(s['verdict'])}</h1><p>{e(s['why'])}</p>
<p><b>Environment</b> {e(s['environment'])} · <b>Deployed</b> {e(s['deployed_at'])} · <b>Stage</b> {e(s['stage'])} ·
<b>Mode</b> {e(str(s['requested_mode']))} → {e(s['mode'])} {f"· <a href='{e(s['run_url'])}'>CI run</a>" if s['run_url'] else ''}</p>
<div>{''.join(f"<span class='kpi'><b>{s['counts'].get(k, 0)}</b>{k}</span>" for k in status_cols)}
<span class='kpi'><b>{s['selected_required']} / {s['catalog_total']}</b>selected / total</span>
<span class='kpi'><b>{s['wall_minutes'] if s['wall_minutes'] is not None else '-'} min</b>wall time (full ≈ {s['full_regression_est_minutes_on_shards']} min)</span></div>
<h2>Commits</h2>{table(['Repo', 'Range', 'Authors', 'Commits', 'Note'], [[e(r['repo']), e(f"{str(r.get('base') or '-')[:10]}..{str(r.get('head') or '-')[:10]}"), e(', '.join(r.get('authors') or [])), str(len(r.get('commits') or [])), e(str(r.get('history') or r.get('error') or ('no baseline' if r.get('no_baseline') else '')))] for r in s['repos']])}
<h2>Impact</h2>{table(['Module', 'Level', 'Why (first changes)'], [[e(m), e(v['level']), e('; '.join(f"{x.get('repo', '')}:{x.get('file', '')} ({x.get('rule')})" for x in v['reasons'][:4]))] for m, v in imp.get('modules', {}).items()])}
{('<p><b>GLOBAL → full regression:</b> ' + e('; '.join(f"{g.get('repo', '')}:{g.get('file', '')} {g.get('why')}" for g in s['global_reasons'][:10])) + '</p>') if s['global_reasons'] else ''}
{('<h2 style="color:#9a6700">Unmapped files (coverage gap)</h2>' + table(['Repo', 'File', 'Fallback used'], unm)) if unm else ''}
{('<h2>Warnings</h2><ul>' + ''.join(f'<li>{e(w)}</li>' for w in s['warnings']) + '</ul>') if s['warnings'] else ''}
<h2>Failures</h2>{table(['Test', 'Module', 'Tier', 'Slot', 'Status', 'Error', 'Artifacts', 'Selected because'], fail_rows) if fail_rows else '<p>None.</p>'}
<h2>By module</h2>{table(['Module'] + status_cols, mod_rows)}
<h2>By tier</h2>{table(['Tier'] + status_cols, tier_rows)}
<details><summary><b>Changed files ({len(imp.get('file_map', []))})</b></summary>{table(['Repo', 'File', 'St', 'Kinds', 'Mapped to', 'Functions'], change_rows)}</details>
<details><summary><b>Every test in this report ({len(rows)})</b></summary>{table(['Test', 'Module', 'Tier', 'Wave', 'Slot', 'Status', 'Sec', 'Selected because'], all_rows)}</details>
<p style="color:#6e7781">Screenshots, videos and traces: the build artifacts <code>res-&lt;wave&gt;-&lt;slot&gt;/</code> of the CI run (Playwright HTML report inside).</p>
</body></html>"""


if __name__ == "__main__":
    sys.exit(main())
