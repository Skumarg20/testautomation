"""One final report for a whole run (Run screen > "Final report", Reports, and the mail to who started it).

What a QA needs without reading code: how many tests passed and failed, and for each failure the step it stopped
at, why in plain English (explain.py), what to do next, its screenshot and a link to its video. As a web page
(screenshots inside, so the downloaded file works on its own) and as an Excel sheet. Since 2-Jan-2027 every test
also shows what its test case checks (expected result) and its steps, and the script's own steps with pass / fail;
the web page goes with the run mail as an attached HTML file.

The run's own data stays where it is (the `runs` table and the case folders under artifacts/studio/run_<id>/); this
module only reads it. run_meta.json, written when the run ends, keeps who ran it, when and how long, so the report
still works after a Studio restart.
"""
from __future__ import annotations

import base64
import json
import re
import time
from html import escape as e
from io import BytesIO
from pathlib import Path

from ui_studio import state

META = "run_meta.json"
WORDS = {"Pass": "Passed", "Fail": "Failed", "Skip": "Not run", "Blocked": "Blocked"}
ACTION_TEXT = {
    "rerun": "Run it again: the Studio puts the settings and the QA test data right before every run.",
    "login": "Fix your MargBooks login in Settings > My MargBooks login, then run again.",
    "bug": "Check it by hand in MargBooks; if MargBooks is wrong, report it as a MargBooks bug (bug pack).",
    "script": "The test script needs a change: tell the automation team (Report a problem).",
    "feedback": "A Test Studio problem: report it with the Feedback button.",
}
# the one step a Playwright script run was saved as before its own steps were kept (2-Jan-2027): not a real step
PLACEHOLDER = "Run the Playwright script "
BUCKET = {"setup": "Test data / company settings", "login": "Login or network", "app": "Check in MargBooks (possible bug)",
          "test": "Test script needs a fix", "studio": "Test Studio problem"}


def run_dir(job_id: str) -> Path:
    import re
    from ui_studio import executor
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,40}", str(job_id or "")):
        raise KeyError("run not found")
    d = (executor.RUNS_DIR / f"run_{job_id}").resolve()
    if d.parent != executor.RUNS_DIR.resolve():
        raise KeyError("run not found")
    return d


def save_meta(job: dict) -> None:
    """Called when a run ends (executor._run_thread)."""
    owner = job.get("_owner") or {}
    meta = {"id": job.get("id", ""), "state": job.get("state", ""), "title": job.get("title", ""),
            "by": owner.get("username") or job.get("who") or "", "mb_user": owner.get("mb_user", ""),
            "started": job.get("created") or time.time(), "ended": time.time(), "seconds": job.get("seconds") or 0,
            "total": job.get("total") or 0, "done": job.get("done") or 0,
            "data": [{k: v for k, v in d.items() if k in ("company", "have", "created", "failed", "unknown", "error")}
                     for d in (job.get("data") or [])],
            # a run in the QA's own company (company_mode.py): the company and the tests skipped there, with why
            "company_mode": job.get("company_mode") or {}, "skipped": list(job.get("skipped") or [])}
    try:
        (Path(job["dir"]) / META).write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    except (OSError, KeyError, TypeError):
        pass


def meta(job_id: str) -> dict:
    try:
        return json.loads((run_dir(job_id) / META).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        from ui_studio import executor
        j = executor.JOBS.get(job_id) or {}
        if not j:
            raise KeyError("run not found")
        owner = j.get("_owner") or {}
        return {"id": job_id, "state": j.get("state", ""), "by": owner.get("username") or j.get("who") or "",
                "mb_user": owner.get("mb_user", ""), "started": j.get("created") or time.time(), "ended": 0,
                "seconds": j.get("seconds") or 0, "total": j.get("total") or 0, "done": j.get("done") or 0, "data": []}


def owner(job_id: str) -> str:
    return str(meta(job_id).get("by") or "")


def _reviewers(test_ids: set) -> dict:
    """Test id -> the e-mail of who reviewed it (its verification block, reviewer_links.json)."""
    from ui_studio import tests
    try:
        rows = tests.list_tests()
        rows = rows.get("tests", rows) if isinstance(rows, dict) else rows
    except Exception:  # noqa: BLE001
        return {}
    return {t["id"]: str((t.get("ver") or {}).get("reviewerEmail") or "").lower()
            for t in rows if t.get("id") in test_ids and (t.get("ver") or {}).get("reviewerEmail")}


def model(job_id: str) -> dict:
    """Everything the report shows. Every test carries what its test case says (steps, expected result: 2-Jan-2027),
    the script's own steps with pass / fail, and for a failure the step it stopped at and the failed check in plain
    words."""
    from ui_studio import tests
    from ui_studio.explain import failed_check
    d = run_dir(job_id)
    m = meta(job_id)
    with state.db() as c:
        rows = [dict(r) for r in c.execute("SELECT * FROM runs WHERE dir LIKE ? ORDER BY ts", (str(d) + "%",))]
    who = _reviewers({r["test_id"] for r in rows})
    texts = tests.run_case_texts([r["test_id"] for r in rows])
    cases = []
    for r in rows:
        cd = Path(r["dir"])
        try:
            fail_at, steps = tests.run_steps(r)
        except Exception:  # noqa: BLE001
            fail_at, steps = -1, []
        gone = tests.files_gone(r)
        x = tests._explain_run(r, fail_at, steps) if r["result"] != "Pass" else {}
        shots = _shots(cd) if r["result"] != "Pass" and not gone else []
        step = steps[fail_at].get("text", "") if r["result"] != "Pass" and isinstance(fail_at, int) \
            and 0 <= fail_at < len(steps) else ""
        if step.startswith(PLACEHOLDER):         # a run saved before the script's own steps were kept: no real step
            step = ""
        cases.append({"run": r["id"], "test": r["test_id"], "name": r["name"], "module": r["module"],
                      "result": r["result"], "word": WORDS.get(r["result"], r["result"]),
                      "seconds": float(r.get("seconds") or 0), "step": step,
                      "what": x.get("what", ""), "why": x.get("why", ""), "next": x.get("next", ""),
                      "bucket": BUCKET.get(x.get("side", ""), ""), "action": ACTION_TEXT.get(x.get("action", ""), ""),
                      "err": r["err"] or "", "shots": [str(p) for p in shots],
                      "video": (cd / "run.webm").exists(), "reviewer": who.get(r["test_id"], ""),
                      "check": failed_check(r["err"] or "") if r["result"] != "Pass" else "",
                      "case": texts.get(r["test_id"]) or {"steps": [], "expected": [], "preconditions": []},
                      "steps": [{"text": str(s.get("text") or ""), "status": s.get("status") or "skip",
                                 "secs": s.get("secs"), "why": s.get("why") or ""} for s in steps],
                      "gone": gone})
    count = {w: sum(1 for x in cases if x["result"] == k) for k, w in WORDS.items()}
    not_run = max(0, int(m.get("total") or 0) - len(cases))
    return {"meta": m, "cases": cases, "count": count, "not_run": not_run}


def plain_what(what: str) -> str:
    """explain()'s "what" without the "Step 85 failed:" it starts with: that number is the test library's own count
    of actions, not a step the QA sees; the report names the real step next to it ("Where it failed")."""
    out = re.sub(r"^(?:Step \d+|A step)(?:\s+failed)?\s*[:.]\s*", "", what or "").strip()
    return (out[:1].upper() + out[1:]) if out else (what or "")


def _shots(cd: Path, most: int = 3) -> list[Path]:
    """The screens of a failed test in the order they were taken, the last ones: what the test saw just before it
    failed (a script's own screenshots, then the screen when it failed). Playwright's 'test-failed' one is taken after
    the clean-up (it shows the dashboard), so it is used only when there is nothing else."""
    import hashlib
    pngs, seen = [], set()
    for p in sorted(cd.glob("*.png"), key=lambda p: p.stat().st_mtime):
        h = hashlib.sha1(p.read_bytes()).hexdigest()       # an attached file is copied twice (file + attachment)
        if h not in seen:
            seen.add(h)
            pngs.append(p)
    own = [p for p in pngs if "test-failed" not in p.name]
    return (own or pngs)[-most:]


def _when(t) -> str:
    try:
        return time.strftime("%d-%b-%Y %H:%M", time.localtime(float(t)))
    except (TypeError, ValueError):
        return ""


def _mins(s) -> str:
    s = int(float(s or 0))
    return f"{s // 60} min {s % 60} s" if s >= 60 else f"{s} s"


_MARK = {"ok": ("✓", "sok"), "bad": ("✗", "sbad"), "skip": ("–", "sskip")}


def _items(title: str, items: list, tag: str = "ol") -> str:
    if not items:
        return ""
    return f"<p class='k'>{e(title)}</p><{tag}>" + "".join(f"<li>{e(str(t))}</li>" for t in items) + f"</{tag}>"


def _script_steps(steps: list) -> str:
    """The script's own steps, each with ✓ passed, ✗ failed or – not run, and its time."""
    if not steps:
        return ""
    li = ""
    for s in steps:
        mark, cls = _MARK.get(s["status"], _MARK["skip"])
        secs = s.get("secs")
        li += (f"<li class='{cls}'><span class='m'>{mark}</span>{e(s['text'])}"
               + (f" <span class='h'>{e(str(secs))} s</span>" if secs not in (None, "") and s["status"] != "skip" else "")
               + (f" <span class='h'>({e(s['why'])})</span>" if s.get("why") else "")
               + (" <span class='h'>(not run)</span>" if s["status"] == "skip" and not s.get("why") else "") + "</li>")
    return f"<p class='k'>What the script did</p><ol class='st'>{li}</ol>"


def _case_block(x: dict, root: str, shots: str) -> str:
    """One test: what its test case checks and its steps, the script's steps with pass / fail, and for a test that
    did not pass the step it stopped at, the failed check, why and what to do, screenshots and the video link."""
    cs = x.get("case") or {}
    body = (_items("What it checks (expected result)", cs.get("expected") or [], "ul")
            + _items("Before the test", cs.get("preconditions") or [], "ul")
            + _items("Test case steps", cs.get("steps") or []) + _script_steps(x.get("steps") or []))
    if x["gone"]:                             # the clean-up kept only the last 2 runs of this test
        from ui_studio.tests import FILES_GONE
        files = f"<p class='h'>{e(FILES_GONE)}.</p>"
    else:
        files = (f"<p><a href='{e(root)}api/download?kind=video&amp;id={e(x['run'])}'>▶ Watch the video of this test</a>"
                 "</p>" if x["video"] else "<p class='h'>No video for this test.</p>")
    if x["result"] == "Pass":
        return (f"<details class='p'><summary><b>{e(x['test'])}</b> · {e(x['name'])} <span class='Pass'>Passed</span>"
                f" <span class='h'>{e(_mins(x['seconds']))}</span></summary>{body}{files}</details>")
    img = ""
    pics = x["shots"] if shots == "all" else x["shots"][-1:] if shots == "last" else []
    for k, sp in enumerate(pics):
        try:
            b64 = base64.b64encode(Path(sp).read_bytes()).decode("ascii")
        except OSError:
            continue
        last = k == len(pics) - 1
        img += (f"<p class='h'>{'Screen when it failed' if last else 'Screen before it failed'}</p>"
                f"<img src='data:image/png;base64,{b64}' alt='Screenshot'>")
    if x["shots"] and shots == "none":
        img = "<p class='h'>Screenshots left out to keep the mail small: open the report in the Studio to see them.</p>"
    where = x["step"] or ("not known (this run was saved as one step)" if x["result"] == "Fail" else "")
    return (f"<div class='f'><h3>{e(x['test'])} · {e(x['name'])} <span class='{e(x['result'])}'>{e(x['word'])}</span></h3>"
            + (f"<p class='tag'>{e(x['bucket'])}</p>" if x["bucket"] else "")
            + (f"<p class='chk'>{e(x['check'])}</p>" if x["check"] else "")
            + (f"<p><b>Where it failed:</b> {e(where)}</p>" if where else "")
            + f"<p><b>What happened:</b> {e(plain_what(x['what']) or 'The test stopped.')}</p>"
            + (f"<p><b>Why:</b> {e(x['why'])}</p>" if x["why"] else "")
            + (f"<p><b>What to do:</b> {e(x['next'])}</p>" if x["next"] else "")
            + (f"<p><b>Next step:</b> {e(x['action'])}</p>" if x["action"] else "")
            + body + files + img
            + f"<details><summary>Technical message (for the automation team)</summary><pre>{e(x['err'])}</pre></details></div>")


def html(job_id: str, base: str = "", shots: str = "all") -> str:
    """The report as one web page. `base` (the Studio's address, from the Mail settings) makes the video links work
    when the page is opened from a downloaded file or the mail; without it they are relative (inside the Studio).
    `shots`: "all" (the last 3 screens of each failed test), "last" (one) or "none" (a mail that would be too big)."""
    mo = model(job_id)
    m, cases, n = mo["meta"], mo["cases"], mo["count"]
    root = (base.rstrip("/") + "/") if base else ""
    bad = [x for x in cases if x["result"] != "Pass"]
    good = [x for x in cases if x["result"] == "Pass"]
    head = (f"<h1>Run report · {e(job_id)}</h1>"
            f"<p>Run by <b>{e(m.get('by') or '-')}</b> with the MargBooks login <b>{e(m.get('mb_user') or '-')}</b> · "
            f"started {e(_when(m.get('started')))} · took {e(_mins(m.get('seconds')))}"
            + (" · <b>stopped before the end</b>" if m.get("state") == "stopped" else "") + "</p>"
            f"<div class='tiles'><div class='t ok'><b>{n['Passed']}</b>passed</div>"
            f"<div class='t bad'><b>{n['Failed']}</b>failed</div>"
            f"<div class='t'><b>{n['Blocked'] + n['Not run'] + mo['not_run']}</b>blocked / not run</div>"
            f"<div class='t'><b>{len(cases) + mo['not_run']}</b>tests in the run</div></div>")
    data = ""
    for d in m.get("data") or []:
        made, failed = d.get("created") or [], d.get("failed") or {}
        if made or failed:
            data += (f"<li><b>{e(d.get('company', ''))}</b>: "
                     + (f"created {e(', '.join(made))}. " if made else "")
                     + (f"could NOT create {e(', '.join(failed))}." if failed else "") + "</li>")
    data = f"<h2>Test data made before the tests</h2><ul>{data}</ul>" if data else ""
    cm = m.get("company_mode") or {}
    if cm.get("company"):
        data = (f"<p>Ran in the tester's own company <b>{e(cm['company'])}</b>"
                + (f" (second company <b>{e(cm['second'])}</b>)" if cm.get("second") else "") + ", not in the QA test "
                "companies.</p>") + data
    sk = m.get("skipped") or []
    if sk:
        data += ("<h2>Skipped in this company</h2><p class='h'>They would fail there for a reason that is not a "
                 "MargBooks bug (another trade, no GST, or two companies needed).</p><ul>"
                 + "".join(f"<li><b>{e(s.get('display_id', ''))}</b> · {e(s.get('name', ''))}: {e(s.get('why', ''))}</li>"
                           for s in sk) + "</ul>")
    rows = "".join(
        f"<tr><td>{i + 1}</td><td><b>{e(x['test'])}</b><br><span class='h'>{e(x['name'])}</span></td>"
        f"<td>{e(x['module'])}</td><td class='{e(x['result'])}'>{e(x['word'])}</td><td>{e(_mins(x['seconds']))}</td>"
        f"<td>{e(x['check'] or plain_what(x['what']))}"
        + (f"<br><span class='h'>Where: {e(x['step'])}</span>" if x["step"] else "") + "</td></tr>"
        for i, x in enumerate(cases))
    table = (f"<h2>All tests</h2><table><tr><th>#</th><th>Test</th><th>Module</th><th>Result</th><th>Time</th>"
             f"<th>What happened</th></tr>{rows}</table>")
    fails = "".join(_case_block(x, root, shots) for x in bad)
    fails = f"<h2>Why the tests failed</h2>{fails}" if fails else "<h2>All tests passed</h2>"
    passed = (f"<h2>Passed tests ({len(good)})</h2><p class='h'>Open a test to see what it checks and its steps.</p>"
              + "".join(_case_block(x, root, shots) for x in good)) if good else ""
    css = ("body{font-family:Segoe UI,Arial,sans-serif;margin:24px;color:#1d2433}h1{margin:0 0 4px}"
           ".tiles{display:flex;gap:10px;margin:12px 0}.t{border:1px solid #d9dde5;border-radius:8px;padding:8px 14px;"
           "min-width:110px}.t b{display:block;font-size:24px}.ok b{color:#14874A}.bad b{color:#D23A3A}"
           "table{border-collapse:collapse;width:100%}td,th{border:1px solid #d9dde5;padding:6px 8px;text-align:left;"
           "vertical-align:top;font-size:13px}.Pass{color:#14874A;font-weight:600}.Fail{color:#D23A3A;font-weight:600}"
           ".Blocked,.Skip{color:#9a6700;font-weight:600}.h{color:#667085;font-size:12px}.f{border:1px solid #f0c2c2;"
           "background:#fffafa;border-radius:8px;padding:10px 14px;margin:12px 0}.f img{max-width:100%;border:1px solid "
           "#ddd;margin-top:6px}.tag{display:inline-block;background:#eef2ff;border-radius:6px;padding:2px 8px;margin:0}"
           ".chk{font-weight:700;color:#9b1c1c;margin:6px 0}.k{font-weight:600;margin:10px 0 2px}ol,ul{margin:2px 0;"
           "padding-left:22px}li{font-size:13px;margin:1px 0}ol.st{list-style:decimal}.st .m{display:inline-block;"
           "width:16px;font-weight:700}.sok .m{color:#14874A}.sbad{color:#D23A3A;font-weight:600}.sskip{color:#8a94a6}"
           "details.p{border:1px solid #d9dde5;border-radius:8px;padding:6px 12px;margin:6px 0;background:#fbfcfe}"
           "details.p summary{cursor:pointer}pre{white-space:pre-wrap;font-size:11.5px}")
    return (f"<!doctype html><meta charset='utf-8'><title>Run report {e(job_id)}</title><style>{css}</style>"
            f"{head}{data}{fails}{passed}{table}")


MAIL_LIMIT = 10 * 1024 * 1024       # the attached report: bigger than this, fewer screenshots (many mail servers stop ~20 MB)


def attachment(job_id: str, base: str = "", limit: int | None = None) -> tuple[bytes, str]:
    """(the report as an HTML file for the mail, which screenshots it has: "all" / "last" / "none"). Over the limit
    it keeps only the last screenshot of each failed test, then none (the mail says so)."""
    limit = MAIL_LIMIT if limit is None else limit
    page = b""
    for shots in ("all", "last", "none"):
        page = html(job_id, base, shots).encode("utf-8")
        if len(page) <= limit:
            return page, shots
    return page, "none"


def xlsx(job_id: str) -> bytes:
    """The same report as an Excel sheet: Summary + one row per test."""
    import openpyxl
    from openpyxl.styles import Alignment, Font, PatternFill
    mo = model(job_id)
    m, n = mo["meta"], mo["count"]
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Summary"
    for row in (("Run", job_id), ("Run by", m.get("by") or ""), ("MargBooks login", m.get("mb_user") or ""),
                ("Started", _when(m.get("started"))), ("Took", _mins(m.get("seconds"))),
                ("Passed", n["Passed"]), ("Failed", n["Failed"]),
                ("Blocked / not run", n["Blocked"] + n["Not run"] + mo["not_run"]),
                ("Tests in the run", len(mo["cases"]) + mo["not_run"])):
        ws.append(row)
    for c in ws["A"]:
        c.font = Font(bold=True)
    ws.column_dimensions["A"].width, ws.column_dimensions["B"].width = 20, 40
    t = wb.create_sheet("Tests")
    head = ("#", "Test", "Title", "Module", "Result", "Time (s)", "Failed check", "Where it failed", "What happened",
            "Why", "What to do", "Next step", "Kind of problem", "What it checks (expected result)", "Test case steps",
            "What the script did", "Video", "Technical message")
    t.append(head)
    fill = {"Pass": "E6F4EA", "Fail": "FDECEC", "Blocked": "FFF4D6", "Skip": "FFF4D6"}
    word = {"ok": "passed", "bad": "FAILED", "skip": "not run"}
    for i, x in enumerate(mo["cases"], 1):
        cs = x["case"]
        did = "\n".join(f"{k}. [{word.get(s['status'], 'not run')}] {s['text']}" for k, s in enumerate(x["steps"], 1))
        t.append((i, x["test"], x["name"], x["module"], x["word"], round(x["seconds"]), x["check"], x["step"],
                  plain_what(x["what"]), x["why"], x["next"], x["action"], x["bucket"],
                  "\n".join(cs.get("expected") or [])[:5000],
                  "\n".join(f"{k}. {s}" for k, s in enumerate(cs.get("steps") or [], 1))[:10000], did[:10000],
                  "files removed" if x["gone"] else "yes" if x["video"] else "", x["err"][:2000]))
        t.cell(row=i + 1, column=5).fill = PatternFill("solid", fgColor=fill.get(x["result"], "FFFFFF"))
    for c in t[1]:
        c.font = Font(bold=True)
    for col, w in zip("ABCDEFGHIJKLMNOPQR", (4, 14, 40, 12, 10, 8, 45, 40, 50, 50, 50, 45, 26, 50, 60, 60, 12, 60)):
        t.column_dimensions[col].width = w
    for row in t.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top")
    t.freeze_panes = "A2"
    buf = BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _short(items: list, most: int = 220) -> str:
    text = "; ".join(" ".join(str(x).split()) for x in items if str(x).strip())
    return text if len(text) <= most else text[:most - 1].rstrip() + "…"


def mail_text(job_id: str, link: str, shots: str = "all") -> tuple[str, str]:
    """(subject, text) of the mail to who started the run: short, one block per test that did not pass. The full
    report (every test's steps, expected result and screenshots) goes with it as an HTML file (send_mail)."""
    mo = model(job_id)
    n, m = mo["count"], mo["meta"]
    bad = [x for x in mo["cases"] if x["result"] != "Pass"]
    subject = f"Test run {job_id}: {n['Passed']} passed, {n['Failed']} failed"
    by = m.get("by") or "someone"
    lines = [f"Run by {by} on {_when(m.get('started')) or '-'} (took {_mins(m.get('seconds'))}): {n['Passed']} passed, "
             f"{n['Failed']} failed, {n['Blocked'] + n['Not run'] + mo['not_run']} blocked or not run.", ""]
    revs = sorted({x["reviewer"] for x in mo["cases"] if x["reviewer"]})
    for r in revs:
        mine = [x for x in mo["cases"] if x["reviewer"] == r]
        lines.append(f"Cases reviewed by {r}: {sum(1 for x in mine if x['result'] == 'Pass')} of {len(mine)} passed.")
    if revs:
        lines.append("")
    if bad:
        lines += ["Tests that did not pass:", ""]
    for i, x in enumerate(bad[:30], 1):
        why = x["check"] or " ".join(p for p in (plain_what(x["what"]), x["why"]) if p)
        lines.append(f"{i}. {x['test']} · {x['name']}: {x['word']}"
                     + (f" (reviewed by {x['reviewer']})" if x["reviewer"] else ""))
        if (x["case"] or {}).get("expected"):
            lines.append(f"   What it checks: {_short(x['case']['expected'])}")
        if x["step"]:
            lines.append(f"   Where it failed: {x['step']}")
        if why:
            lines.append(f"   Why: {why[:400]}")
        if x["next"]:
            lines.append(f"   What to do: {x['next']}")
        lines.append("")
    if len(bad) > 30:
        lines += [f"... and {len(bad) - 30} more: see the attached report.", ""]
    lines.append("The full report (every test's steps, expected result and screenshots) is attached as an HTML file: "
                 "open it in any browser, no login needed.")
    if shots == "last":
        lines.append("To keep the mail small it has only the last screenshot of each failed test; all of them are in "
                     "the Studio report.")
    elif shots == "none":
        lines.append("To keep the mail small the screenshots were left out of it; they are in the Studio report.")
    lines += ["", f"Videos and the report in the Studio: {link}"]
    return subject, "\n".join(lines)


def can_read(job_id: str, user: dict) -> bool:
    """Who may open a run's report: who ran it, an admin, and everyone the report was mailed to."""
    if user.get("role") == "admin":
        return True
    u = str(user.get("username") or "").lower()
    by = owner(job_id).lower()
    if not by or u == by:
        return True
    to, cc = recipients(job_id, by)
    return bool(u) and u in [to, *cc]


def recipients(job_id: str, runner: str) -> tuple[str, list[str]]:
    """(to, cc): who started the run, then the reviewers of its cases and the always-copied people (Mail settings,
    default Ajay and Sanjeev), each once."""
    from ui_studio import accounts
    runner = runner.strip().lower()
    revs = sorted({x["reviewer"] for x in model(job_id)["cases"] if x["reviewer"]})
    everyone = ([runner] if "@" in runner else []) + revs + accounts.report_cc()
    seen: list[str] = []
    for x in everyone:
        if x and x not in seen:
            seen.append(x)
    return (seen[0], seen[1:]) if seen else ("", [])


def send_mail(job: dict) -> None:
    """Server mode, a mail server set: the report goes to who started the run (their Studio user is their e-mail),
    the reviewers of its cases and the always-copied people, with the whole report attached as an HTML file that
    opens in any browser without a login (2-Jan-2027)."""
    from ui_studio import accounts, mailer, mode
    if not mode.SERVER:
        return
    mail = accounts.mail_settings()
    if not mail.get("ready"):
        return
    to, cc = recipients(job["id"], str((job.get("_owner") or {}).get("username") or ""))
    if not to:
        return
    base = mail["studio_url"].rstrip("/")
    link = f"{base}/api/download?kind=runreport&id={job['id']}"
    page, shots = attachment(job["id"], base)
    subject, text = mail_text(job["id"], link, shots)
    mailer.send(to, subject, text, cc=cc, attachments=[(f"Run report {job['id']}.html", page, "text/html")])
