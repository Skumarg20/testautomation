"""One final report for a whole run (Run screen > "Final report", Reports, and the mail to who started it).

What a QA needs without reading code: how many tests passed and failed, and for each failure the step it stopped
at, why in plain English (explain.py), what to do next, its screenshot and a link to its video. As a web page
(screenshots inside, so the downloaded file works on its own) and as an Excel sheet.

The run's own data stays where it is (the `runs` table and the case folders under artifacts/studio/run_<id>/); this
module only reads it. run_meta.json, written when the run ends, keeps who ran it, when and how long, so the report
still works after a Studio restart.
"""
from __future__ import annotations

import base64
import json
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
    """Everything the report shows."""
    from ui_studio import tests
    d = run_dir(job_id)
    m = meta(job_id)
    with state.db() as c:
        rows = [dict(r) for r in c.execute("SELECT * FROM runs WHERE dir LIKE ? ORDER BY ts", (str(d) + "%",))]
    who = _reviewers({r["test_id"] for r in rows})
    cases = []
    for r in rows:
        cd = Path(r["dir"])
        try:
            fail_at, steps = tests.run_steps(r)
        except Exception:  # noqa: BLE001
            fail_at, steps = -1, []
        x = tests._explain_run(r, fail_at, steps) if r["result"] != "Pass" else {}
        shots = _shots(cd) if r["result"] != "Pass" else []
        step = steps[fail_at].get("text", "") if isinstance(fail_at, int) and 0 <= fail_at < len(steps) else ""
        cases.append({"run": r["id"], "test": r["test_id"], "name": r["name"], "module": r["module"],
                      "result": r["result"], "word": WORDS.get(r["result"], r["result"]),
                      "seconds": float(r.get("seconds") or 0), "step": step,
                      "what": x.get("what", ""), "why": x.get("why", ""), "next": x.get("next", ""),
                      "bucket": BUCKET.get(x.get("side", ""), ""), "action": ACTION_TEXT.get(x.get("action", ""), ""),
                      "err": r["err"] or "", "shots": [str(p) for p in shots],
                      "video": (cd / "run.webm").exists(), "reviewer": who.get(r["test_id"], "")})
    count = {w: sum(1 for x in cases if x["result"] == k) for k, w in WORDS.items()}
    not_run = max(0, int(m.get("total") or 0) - len(cases))
    return {"meta": m, "cases": cases, "count": count, "not_run": not_run}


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


def html(job_id: str, base: str = "") -> str:
    """The report as one web page. `base` (the Studio's address, from the Mail settings) makes the video links work
    when the page is opened from a downloaded file; without it they are relative (inside the Studio)."""
    mo = model(job_id)
    m, cases, n = mo["meta"], mo["cases"], mo["count"]
    root = (base.rstrip("/") + "/") if base else ""
    bad = [x for x in cases if x["result"] != "Pass"]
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
        f"<td>{e(x['what'])}</td></tr>" for i, x in enumerate(cases))
    table = (f"<h2>All tests</h2><table><tr><th>#</th><th>Test</th><th>Module</th><th>Result</th><th>Time</th>"
             f"<th>What happened</th></tr>{rows}</table>")
    fails = ""
    for x in bad:
        img = ""
        for k, sp in enumerate(x["shots"]):
            try:
                b64 = base64.b64encode(Path(sp).read_bytes()).decode("ascii")
            except OSError:
                continue
            last = k == len(x["shots"]) - 1
            img += (f"<p class='h'>{'Screen when it failed' if last else 'Screen before it failed'}</p>"
                    f"<img src='data:image/png;base64,{b64}' alt='Screenshot'>")
        vid = (f"<a href='{e(root)}api/download?kind=video&amp;id={e(x['run'])}'>▶ Watch the video of this test</a>"
               if x["video"] else "<span class='h'>No video for this test.</span>")
        fails += (f"<div class='f'><h3>{e(x['test'])} · {e(x['name'])} <span class='{e(x['result'])}'>{e(x['word'])}</span></h3>"
                  + (f"<p class='tag'>{e(x['bucket'])}</p>" if x["bucket"] else "")
                  + f"<p><b>What happened:</b> {e(x['what'] or 'The test stopped.')}</p>"
                  + (f"<p><b>Why:</b> {e(x['why'])}</p>" if x["why"] else "")
                  + (f"<p><b>What to do:</b> {e(x['next'])}</p>" if x["next"] else "")
                  + (f"<p><b>Next step:</b> {e(x['action'])}</p>" if x["action"] else "")
                  + (f"<p class='h'>Step it stopped at: {e(x['step'])}</p>" if x["step"] else "")
                  + f"<p>{vid}</p>{img}"
                  + f"<details><summary>Technical message (for the automation team)</summary><pre>{e(x['err'])}</pre></details></div>")
    fails = f"<h2>Why the tests failed</h2>{fails}" if fails else "<h2>All tests passed</h2>"
    css = ("body{font-family:Segoe UI,Arial,sans-serif;margin:24px;color:#1d2433}h1{margin:0 0 4px}"
           ".tiles{display:flex;gap:10px;margin:12px 0}.t{border:1px solid #d9dde5;border-radius:8px;padding:8px 14px;"
           "min-width:110px}.t b{display:block;font-size:24px}.ok b{color:#14874A}.bad b{color:#D23A3A}"
           "table{border-collapse:collapse;width:100%}td,th{border:1px solid #d9dde5;padding:6px 8px;text-align:left;"
           "vertical-align:top;font-size:13px}.Pass{color:#14874A;font-weight:600}.Fail{color:#D23A3A;font-weight:600}"
           ".Blocked,.Skip{color:#9a6700;font-weight:600}.h{color:#667085;font-size:12px}.f{border:1px solid #f0c2c2;"
           "background:#fffafa;border-radius:8px;padding:10px 14px;margin:12px 0}.f img{max-width:100%;border:1px solid "
           "#ddd;margin-top:6px}.tag{display:inline-block;background:#eef2ff;border-radius:6px;padding:2px 8px;margin:0}"
           "pre{white-space:pre-wrap;font-size:11.5px}")
    return (f"<!doctype html><meta charset='utf-8'><title>Run report {e(job_id)}</title><style>{css}</style>"
            f"{head}{data}{fails}{table}")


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
    head = ("#", "Test", "Title", "Module", "Result", "Time (s)", "What happened", "Why", "What to do", "Next step",
            "Kind of problem", "Step it stopped at", "Video", "Technical message")
    t.append(head)
    fill = {"Pass": "E6F4EA", "Fail": "FDECEC", "Blocked": "FFF4D6", "Skip": "FFF4D6"}
    for i, x in enumerate(mo["cases"], 1):
        t.append((i, x["test"], x["name"], x["module"], x["word"], round(x["seconds"]), x["what"], x["why"], x["next"],
                  x["action"], x["bucket"], x["step"], "yes" if x["video"] else "", x["err"][:2000]))
        t.cell(row=i + 1, column=5).fill = PatternFill("solid", fgColor=fill.get(x["result"], "FFFFFF"))
    for c in t[1]:
        c.font = Font(bold=True)
    for col, w in zip("ABCDEFGHIJKLMN", (4, 14, 40, 12, 10, 8, 50, 50, 50, 45, 26, 40, 7, 60)):
        t.column_dimensions[col].width = w
    for row in t.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(wrap_text=True, vertical="top")
    t.freeze_panes = "A2"
    buf = BytesIO()
    wb.save(buf)
    return buf.getvalue()


def mail_text(job_id: str, link: str) -> tuple[str, str]:
    """(subject, text) of the mail to who started the run."""
    mo = model(job_id)
    n = mo["count"]
    bad = [x for x in mo["cases"] if x["result"] != "Pass"]
    subject = f"Test run {job_id}: {n['Passed']} passed, {n['Failed']} failed"
    by = mo["meta"].get("by") or "someone"
    lines = [f"The test run {job_id} started by {by} has ended: {n['Passed']} passed, {n['Failed']} failed, "
             f"{n['Blocked'] + n['Not run'] + mo['not_run']} blocked or not run.", ""]
    revs = sorted({x["reviewer"] for x in mo["cases"] if x["reviewer"]})
    for r in revs:
        mine = [x for x in mo["cases"] if x["reviewer"] == r]
        lines.append(f"Cases reviewed by {r}: {sum(1 for x in mine if x['result'] == 'Pass')} of {len(mine)} passed.")
    if revs:
        lines.append("")
    for x in bad[:30]:
        lines += ([f"- {x['test']} {x['name']}: {x['word']}" + (f" (reviewed by {x['reviewer']})" if x["reviewer"] else ""),
                   f"  {x['what']}"] + ([f"  What to do: {x['next']}"] if x["next"] else []))
    lines += ["", f"The full report with screenshots and videos: {link}"]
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
    the reviewers of its cases and the always-copied people."""
    from ui_studio import accounts, mailer, mode
    if not mode.SERVER:
        return
    mail = accounts.mail_settings()
    if not mail.get("ready"):
        return
    to, cc = recipients(job["id"], str((job.get("_owner") or {}).get("username") or ""))
    if not to:
        return
    link = f"{mail['studio_url'].rstrip('/')}/api/download?kind=runreport&id={job['id']}"
    subject, text = mail_text(job["id"], link)
    mailer.send(to, subject, text, cc=cc)
