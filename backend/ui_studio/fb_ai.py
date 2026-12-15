"""
AI check of team feedback: is it valid, what is it about, and what change would fix it.

The admin presses "Check with AI" on a feedback (or on all open ones). The AI reads the feedback, the test case it
names (its YAML block, or the saved Studio script) and the failed run (error, failing step, the plain-words
explanation) and answers: valid / invalid / needs more information, the category, a reason in plain words and,
when a test case is wrong, the exact text to change in that case's file.

Nothing is changed without the admin: "Approve & apply" writes the change after checking that the file has not
changed since the check, that only that one case changes, that the file still loads and that the case still runs
only in a QA test company. A backup is kept and the change is logged; the feedback is then marked fixed with a reply
the QA sees. Changes to the Studio's own Python code are never applied: they are shown as a suggestion.
"""
from __future__ import annotations

import hashlib
import json
import re
import shutil
import time

from config.settings import ROOT, settings
from ui_studio import state

VERDICTS = {"valid": "Valid", "invalid": "Not valid", "needs_info": "Needs more information"}
CATEGORIES = {"test_case": "Test case is wrong", "app_bug": "MargBooks bug", "studio_bug": "Studio / runner",
              "data": "Test data or company setup", "other": "Other"}
BACKUP_DIR = ROOT / "backups" / "feedback"
MAX_CASE = 6000


def _schema(con):
    con.execute("""CREATE TABLE IF NOT EXISTS feedback_ai(
        fid INTEGER PRIMARY KEY, ts REAL, at TEXT, verdict TEXT, category TEXT, reason TEXT, change_kind TEXT,
        file TEXT, case_id TEXT, old TEXT, new TEXT, suggestion TEXT, base_hash TEXT, tokens INTEGER DEFAULT 0,
        status TEXT DEFAULT 'proposed', decided_by TEXT DEFAULT '', decided_at TEXT DEFAULT '', note TEXT DEFAULT '')""")


state.add_schema(_schema)


class FeedbackAIError(ValueError):
    """Shown to the admin as it is (400)."""


# ------------------------------------------------------------------ what the AI is shown

def _case_source(test: str) -> dict:
    """{"file", "block", "kind"} of the case a feedback names: its block in a test-cases/*.yaml file, or the script of
    a Studio-saved test. {} when it is not found."""
    if not test:
        return {}
    from framework import case_loader
    for c in case_loader.load_all():
        if c.id == test:
            path = settings.TESTCASES / c.source_file
            block = _block(path.read_text(encoding="utf-8"), test)
            if block is not None:
                return {"file": path.relative_to(ROOT).as_posix(), "block": block, "kind": "yaml"}
    with state.db() as con:
        r = con.execute("SELECT code FROM tests WHERE id=?", (test,)).fetchone()
    if r and r["code"]:
        return {"file": "", "block": r["code"], "kind": "studio"}
    return {}


_ITEM = re.compile(r"^- ", re.M)


def _block_span(text: str, case_id: str) -> tuple[int, int] | None:
    """Start and end of a case's list item in a YAML file of cases ("- id: X" ... up to the next "- ")."""
    m = re.search(rf"^- (?:id:\s*['\"]?{re.escape(case_id)}['\"]?\s*$)", text, re.M)
    if not m:
        m = re.search(rf"^- [^\n]*\n(?:  [^\n]*\n|\n)*?  id:\s*['\"]?{re.escape(case_id)}['\"]?\s*$", text, re.M)
    if not m:
        return None
    nxt = _ITEM.search(text, m.end())
    return m.start(), (nxt.start() if nxt else len(text))


def _block(text: str, case_id: str) -> str | None:
    span = _block_span(text, case_id)
    return text[span[0]:span[1]] if span else None


def _run_info(run: str) -> str:
    if not run or not run.startswith("R-"):
        return ""
    try:
        from ui_studio import tests
        d = tests.run_detail(run)
    except Exception:  # noqa: BLE001
        return ""
    r = d.get("run") or {}
    steps = d.get("steps") or []
    fa = d.get("fail_at", r.get("fail_at", -1))
    near = [f"{k + 1}. [{s.get('status')}] {s.get('text')}" for k, s in enumerate(steps)
            if isinstance(fa, int) and fa >= 0 and fa - 4 <= k <= fa + 1]
    ex = d.get("explain") or {}
    return (f"run {r.get('id')}: {r.get('result')} at step {fa + 1 if isinstance(fa, int) else '?'}\n"
            f"error: {str(r.get('err') or '')[:700]}\nsteps near the failure:\n" + "\n".join(near)
            + (f"\nexplained: {ex.get('what', '')} {ex.get('why', '')}" if ex else ""))


SYSTEM = (
    "You check feedback that manual QA testers sent about automated MargBooks test cases (MargBooks is an "
    "accounting/billing web app; tests run in QA test companies per trade: Chemist, Grocery, Garment...). "
    "Decide if the feedback is VALID (it describes a real problem that should be fixed), INVALID (the test or app "
    "behaves as intended, it is a misunderstanding, a duplicate or noise) or NEEDS_INFO (cannot be decided from what "
    "you are given). Choose the category: test_case (steps, expected result or preconditions of the case are wrong), "
    "app_bug (MargBooks itself is wrong), studio_bug (the Studio or runner failed), data (stock, a party, a company "
    "setting), other.\n"
    "When the category is test_case and the case's YAML is given, propose the smallest text change in that YAML "
    "block: \"old\" must be copied EXACTLY from the block (one line or part of a line, unique in the block) and "
    "\"new\" is what replaces it. When the feedback says a setting, step or condition is missing, ADD it (for a "
    "setting, a precondition line in the same style as the others, e.g. 'Setting: <Control Room label> = Yes'); do "
    "not narrow where or for which trade the case runs instead. Never change the case id, never add steps that delete data, never name a company "
    "other than the QA test companies already used. For studio_bug write the code suggestion in \"suggestion\" "
    "(plain words, it is not applied). Otherwise leave old/new empty.\n"
    "The reason is for a manual tester and an admin: plain words, 1-3 sentences, no code.\n"
    "Reply JSON {\"verdict\":\"valid|invalid|needs_info\",\"category\":\"test_case|app_bug|studio_bug|data|other\","
    "\"reason\":\"...\",\"old\":\"...\",\"new\":\"...\",\"suggestion\":\"...\"}.")


def _prompt(fb: dict, src: dict) -> str:
    ctx = "\n".join(f"{k}: {v}" for k, v in (fb.get("context") or {}).items() if k != "Screen")
    parts = [f"feedback {fb['ref']} ({fb['kindName']}, from {fb['placeName']}) by {fb['by']}:\n{fb['text']}",
             f"test: {fb.get('test') or '-'}  run: {fb.get('run') or '-'}  step: {fb.get('step') or '-'}",
             f"error: {str(fb.get('error') or '')[:800]}" if fb.get("error") else "",
             f"more: {ctx}" if ctx else ""]
    if src.get("kind") == "yaml":
        parts.append(f"the case's YAML block ({src['file']}):\n{src['block'][:MAX_CASE]}")
    elif src.get("kind") == "studio":
        parts.append(f"the saved Studio test (Playwright script; not editable by your change):\n{src['block'][:MAX_CASE]}")
    ri = _run_info(fb.get("run") or "")
    if ri:
        parts.append(ri)
    return "\n\n".join(p for p in parts if p)


# ------------------------------------------------------------------ check, report

def _digest(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


def analyze(fid: int) -> dict:
    """Ask the AI about one feedback and store its answer (a new check replaces the last one)."""
    from ui_studio import feedback
    fb = _feedback(fid)
    src = _case_source(fb.get("test") or "")
    ans, tok, _cached = state.ai_json("feedback.check", SYSTEM, _prompt(fb, src), 900, fb.get("test") or "")
    ans = ans or {}
    verdict = ans.get("verdict") if ans.get("verdict") in VERDICTS else "needs_info"
    cat = ans.get("category") if ans.get("category") in CATEGORIES else "other"
    reason = str(ans.get("reason") or "").strip()[:1200] or "The AI gave no reason."
    old, new = str(ans.get("old") or ""), str(ans.get("new") or "")
    kind, file, base, why_none = "none", "", "", ""
    if cat == "test_case" and old and new and old != new:
        if src.get("kind") != "yaml":
            why_none = "The change is for a test that is not a YAML case; open it in Write to change it."
        elif src["file"].startswith("test-cases/library/"):
            why_none = ("This case comes from the test-case sheet (test-cases/library is made from it again): change "
                        "the sheet, not the file.")
        elif src["block"].count(old) != 1:
            why_none = "The AI's change did not match the case's text exactly once, so it cannot be applied."
        else:
            kind, file = "yaml", src["file"]
            base = _digest((ROOT / file).read_text(encoding="utf-8"))
    sugg = str(ans.get("suggestion") or "").strip()[:2000]
    if why_none:
        sugg = (sugg + "\n" if sugg else "") + why_none + (f"\nProposed: “{old[:200]}” → “{new[:200]}”" if old else "")
    row = {"fid": int(fid), "ts": time.time(), "at": time.strftime("%d-%b-%Y %H:%M"), "verdict": verdict,
           "category": cat, "reason": feedback._clean(reason, 1200, feedback._secrets()), "change_kind": kind,
           "file": file, "case_id": fb.get("test") or "", "old": old if kind == "yaml" else "",
           "new": new if kind == "yaml" else "", "suggestion": sugg, "base_hash": base, "tokens": int(tok or 0),
           "status": "proposed" if kind == "yaml" else "advice"}
    with state.db() as c:
        c.execute("INSERT OR REPLACE INTO feedback_ai(fid, ts, at, verdict, category, reason, change_kind, file, case_id,"
                  " old, new, suggestion, base_hash, tokens, status) VALUES(:fid,:ts,:at,:verdict,:category,:reason,"
                  ":change_kind,:file,:case_id,:old,:new,:suggestion,:base_hash,:tokens,:status)", row)
    return get(fid)


def get(fid: int) -> dict | None:
    with state.db() as c:
        r = c.execute("SELECT * FROM feedback_ai WHERE fid=?", (int(fid),)).fetchone()
    return _out(r) if r else None


def _out(r) -> dict:
    d = dict(r)
    d["verdictName"] = VERDICTS.get(d["verdict"], d["verdict"])
    d["categoryName"] = CATEGORIES.get(d["category"], d["category"])
    d["diff"] = _diff(d["old"], d["new"]) if d.get("change_kind") == "yaml" else ""
    return d


def _diff(old: str, new: str) -> str:
    import difflib
    return "\n".join(difflib.unified_diff(old.splitlines(), new.splitlines(), "before", "after", lineterm="", n=1))


def all_results() -> dict:
    """{feedback id: result} for the Feedback screen."""
    with state.db() as c:
        return {r["fid"]: _out(r) for r in c.execute("SELECT * FROM feedback_ai")}


def report() -> dict:
    """Counts for the report: per verdict, per category, and how many changes were applied / rejected."""
    out = {"verdict": {k: 0 for k in VERDICTS}, "category": {k: 0 for k in CATEGORIES},
           "status": {"proposed": 0, "applied": 0, "rejected": 0, "advice": 0}, "checked": 0}
    with state.db() as c:
        for r in c.execute("SELECT verdict, category, status FROM feedback_ai"):
            out["checked"] += 1
            out["verdict"][r["verdict"]] = out["verdict"].get(r["verdict"], 0) + 1
            out["category"][r["category"]] = out["category"].get(r["category"], 0) + 1
            out["status"][r["status"]] = out["status"].get(r["status"], 0) + 1
    return out


def _feedback(fid) -> dict:
    from ui_studio import feedback
    try:
        fid = int(fid)
    except (TypeError, ValueError):
        raise FeedbackAIError("Which feedback? The id is missing.") from None
    with state.db() as c:
        r = c.execute("SELECT * FROM feedback WHERE id=?", (fid,)).fetchone()
    if not r:
        raise KeyError("feedback not found")
    return feedback._row(r)


# ------------------------------------------------------------------ approve / reject

def apply(fid: int, who: str) -> dict:
    """Admin approved: write the proposed change into the case's YAML file (checked, backed up, logged) and mark the
    feedback fixed with a reply."""
    from ui_studio import feedback, team, tests
    res = get(fid)
    if not res:
        raise FeedbackAIError("Check this feedback with AI first.")
    if res["status"] != "proposed" or res["change_kind"] != "yaml":
        raise FeedbackAIError("There is no change to apply for this feedback.")
    path = (ROOT / res["file"]).resolve()
    tc = settings.TESTCASES.resolve()
    if tc not in path.parents or (tc / "library") in path.parents or (tc / "saved") in path.parents:
        raise FeedbackAIError("Only hand-written case files under test-cases/ can be changed from here.")
    text = path.read_text(encoding="utf-8")
    if _digest(text) != res["base_hash"]:
        raise FeedbackAIError("The case file changed since the AI check. Check this feedback again, then apply.")
    span = _block_span(text, res["case_id"])
    if not span:
        raise FeedbackAIError(f"{res['case_id']} is no longer in {res['file']}.")
    block = text[span[0]:span[1]]
    if block.count(res["old"]) != 1:
        raise FeedbackAIError("The text to change is not in the case exactly once any more. Check again.")
    new_text = text[:span[0]] + block.replace(res["old"], res["new"], 1) + text[span[1]:]
    _validate(new_text, res["case_id"], text)
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    bak = BACKUP_DIR / f"{path.stem}.{time.strftime('%Y%m%d-%H%M%S')}.FB-{int(fid):04d}.yaml"
    shutil.copy2(path, bak)
    path.write_text(new_text, encoding="utf-8")
    tests.invalidate_list()
    stamp = time.strftime("%d-%b-%Y %H:%M")
    with state.db() as c:
        c.execute("UPDATE feedback_ai SET status='applied', decided_by=?, decided_at=? WHERE fid=?", (who[:80], stamp, int(fid)))
    try:
        team.log(who, "feedback_apply", feedback.ref(fid), f"{res['case_id']} in {res['file']} (backup {bak.name})")
    except Exception:  # noqa: BLE001
        pass
    feedback.update(fid, "fixed", reply=f"Fixed in {res['case_id']} (checked by AI, approved by {who}): {res['reason']}",
                    by_name=who)
    return {"ok": True, "file": res["file"], "backup": bak.relative_to(ROOT).as_posix(), "result": get(fid)}


def _validate(new_text: str, case_id: str, old_text: str):
    """The file still loads, the case is still there with its id, nothing else changed, and it still runs only in
    a QA test company."""
    import yaml
    from framework import case_loader, qa_company
    try:
        new_cases = yaml.safe_load(new_text) or []
        old_cases = yaml.safe_load(old_text) or []
    except yaml.YAMLError as e:
        raise FeedbackAIError(f"After the change the file is not valid YAML ({str(e)[:160]}); nothing was written.") from None
    nb = {c.get("id"): c for c in new_cases if isinstance(c, dict)}
    ob = {c.get("id"): c for c in old_cases if isinstance(c, dict)}
    if case_id not in nb or set(nb) != set(ob):
        raise FeedbackAIError("The change would add, remove or rename a case; nothing was written.")
    if any(nb[k] != ob[k] for k in nb if k != case_id):
        raise FeedbackAIError("The change would touch another case; nothing was written.")
    try:
        case_loader.TestCase(source_file="check", **nb[case_id])
    except Exception as e:  # noqa: BLE001
        raise FeedbackAIError(f"After the change the case does not load ({str(e)[:160]}); nothing was written.") from None
    for st in nb[case_id].get("steps") or []:
        if isinstance(st, dict) and st.get("action") == "use_company":
            co = str(st.get("value") or st.get("target") or "")
            if co and not qa_company.is_test_company(co):
                raise FeedbackAIError(f"The change would run the case in “{co}”, which is not a QA test company.")


def reject(fid: int, who: str, note: str = "") -> dict:
    from ui_studio import feedback
    if not get(fid):
        raise FeedbackAIError("Check this feedback with AI first.")
    with state.db() as c:
        c.execute("UPDATE feedback_ai SET status='rejected', decided_by=?, decided_at=?, note=? WHERE fid=?",
                  (who[:80], time.strftime("%d-%b-%Y %H:%M"), feedback._clean(note, 500, feedback._secrets()), int(fid)))
    return get(fid)
