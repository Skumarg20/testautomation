"""A run's real steps and the test case with every result (2-Jan-2027).

Before, a reviewed Playwright script was saved as ONE step ("Run the Playwright script ..."), the report never said
what the test case checks, the failed check was buried in the technical message, and the run mail was one vague
line per failure. Now: the script's steps come from report.json (test.step) or the spec's comments, the test case's
steps and expected result go with every result (drawer, report, Excel, mail), the failed check is said in plain
words, a run whose files were cleaned up says so, and the mail carries the whole report as an HTML file.
"""
from __future__ import annotations

import io
import json
from pathlib import Path

import openpyxl
import pytest

from ui_studio import direct, executor, explain, mailer, runreport, state, store, tests


# ------------------------------------------------------------------ fake Playwright reports and specs

def _report(status: str, steps: list | None = None, err: dict | None = None, spec: str = "tests/acc/TC_X.spec.ts") -> dict:
    res = {"status": status, "duration": 1000, "steps": steps or []}
    if err:
        res["errors"] = [err]
        res["error"] = {"message": err["message"], "stack": err.get("stack", "")}
    return {"suites": [{"file": spec, "specs": [{"file": spec, "line": 5, "tests": [{"results": [res]}]}]}]}


def _lib_error(msg: str, spec_line: int, spec: str = "TC_X.spec.ts") -> dict:
    """A failed app.* call: Playwright's location is lib/app.ts; the spec's own line is only in the stack."""
    stack = (f"{msg}\n    at App.runOne (C:\\r\\test-scripts\\lib\\app.ts:310:23)\n"
             f"    at C:\\r\\test-scripts\\tests\\acc\\{spec}:{spec_line}:16")
    return {"message": stack, "stack": stack,
            "location": {"file": "C:\\r\\test-scripts\\lib\\app.ts", "line": 310, "column": 23}}


STEP_SPEC = """// TC_X: header comment that is not a step
// Expected:
//   - The bill is saved
import { test, expect } from '../../lib/fixtures';

test('title', { tag: ['@TC_X'] }, async ({ app }) => {
  app.meta({ id: 'TC_X' });
  await app.useCompany('QA Chemist');
  await test.step('1. Open Sale > Bill', async () => {
    await app.press('Alt+N');
  });
  await test.step(`2. Pick the party ${party}`, async () => {
    await app.fill('#party', party);
  });
  await test.step('3. Save (F10)', async () => {
    await app.press('F10');
  });
  await test.step('4. Check the list', async () => {
    expect(1).toBe(1);
  });
});
"""

COMMENT_SPEC = """// TC_Y: Saved sale bill posts the ledgers
// Preconditions:
//   - Data: local bill item 1000
//   - Manual steps: save -> Report > Ledger for Sales
//   - KB: not for the QA
// Expected:
//   - Sales 900.00 Cr, CGST 54.00 Cr
import { test, expect } from '../../lib/fixtures';

// a helper above the test: its comments are not steps
async function helper(app) {
  await app.press('Alt+H');
}

test('title', { tag: ['@TC_Y'] }, async ({ app }) => {
  app.meta({ id: 'TC_Y', createsData: true });
  await app.useCompany('QA GST Pharma Distribution');
  await app.press('Alt+H');
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Search Sales
  await app.fill('input', 'Sales');

  // Remember Sales balance
  await app.readValue('xpath=//div', 's0');
});
"""


def test_first_error_gives_the_spec_line_not_the_library_line():
    rep = _report("failed", err=_lib_error("StepFailed: Step 85 failed: wait_text Saved", 14))
    msg, line = direct._first_error(rep)
    assert msg.startswith("StepFailed: Step 85 failed") and line == 14       # not app.ts:310
    # an expect() in the spec itself: its location is the spec
    rep = _report("failed", err={"message": "Error: x", "location": {"file": "C:\\r\\tests\\acc\\TC_X.spec.ts", "line": 21}})
    assert direct._first_error(rep) == ("Error: x", 21)


def test_test_steps_from_report_json_with_the_steps_never_reached():
    rep = _report("failed", steps=[
        {"title": "1. Open Sale > Bill", "duration": 2500},
        {"title": "2. Pick the party QA_Party_7", "duration": 1200,
         "error": {"message": "Error: party list\n\nexpect(received).toBe(expected)"}}],
        err={"message": "Error: party list\n\nexpect(received).toBe(expected)"})
    steps, fail = direct.script_steps(rep, STEP_SPEC, "failed")
    assert [(s["text"], s["status"]) for s in steps] == [
        ("1. Open Sale > Bill", "ok"), ("2. Pick the party QA_Party_7", "bad"),
        ("3. Save (F10)", "skip"), ("4. Check the list", "skip")]
    assert fail == 1 and steps[0]["secs"] == 2.5 and steps[2]["secs"] is None
    # a pass: every reported step ok, with its time
    ok = _report("passed", steps=[{"title": "1. Open Sale > Bill", "duration": 900}])
    assert direct.script_steps(ok, STEP_SPEC, "passed") == ([{"text": "1. Open Sale > Bill", "status": "ok", "secs": 0.9}], -1)


def test_a_failure_outside_the_named_steps_gets_a_step_of_its_own():
    # useCompany (line 8, before step 1) failed: no step has the error, so the red mark is not put on a passed step
    rep = _report("failed", steps=[], err=_lib_error("Error: company not found", 8))
    steps, fail = direct.script_steps(rep, STEP_SPEC, "failed")
    assert fail == 0 and steps[0]["status"] == "bad" and steps[0]["text"].startswith("Before the first step")
    assert [s["status"] for s in steps[1:]] == ["skip"] * 4


def test_comment_steps_for_specs_without_test_step():
    # the failing line (23: the fill under "Search Sales") decides the red step; the header and the helper's comments
    # are not steps, the code before the first comment is the company step
    rep = _report("failed", err=_lib_error("StepFailed: Step 4 failed: fill input", 23, "TC_Y.spec.ts"),
                  spec="tests/acc/TC_Y.spec.ts")
    steps, fail = direct.script_steps(rep, COMMENT_SPEC, "failed")
    assert [(s["text"], s["status"]) for s in steps] == [
        ("Open the company QA GST Pharma Distribution", "ok"), ("Ledger list (Alt+L)", "ok"),
        ("Search Sales", "bad"), ("Remember Sales balance", "skip")]
    assert fail == 2
    passed = direct.script_steps(_report("passed", spec="tests/acc/TC_Y.spec.ts"), COMMENT_SPEC, "passed")
    assert [s["status"] for s in passed[0]] == ["ok"] * 4 and passed[1] == -1
    # a failure whose line is in no step is not guessed: the run keeps its one step
    lost = _report("failed", err={"message": "Error: sign in", "location": {"file": "lib/fixtures.ts", "line": 9}},
                   spec="tests/acc/TC_Y.spec.ts")
    assert direct.script_steps(lost, COMMENT_SPEC, "failed") is None
    # no report at all: nothing to tell
    assert direct.script_steps({}, COMMENT_SPEC, "failed") is None


def test_add_steps_puts_them_on_the_result(tmp_path):
    spec = tmp_path / "TC_Y.spec.ts"
    spec.write_text(COMMENT_SPEC, encoding="utf-8")
    rep = _report("failed", err=_lib_error("x", 23, "TC_Y.spec.ts"), spec="tests/acc/TC_Y.spec.ts")
    res = direct._add_steps({"outcome": "failed", "error": "x", "failed_step": 0}, rep, spec)
    assert res["failed_step"] == 2 and len(res["steps"]) == 4
    # an unreadable report changes nothing
    res = direct._add_steps({"outcome": "failed", "error": "x", "failed_step": 0}, {"suites": "bad"}, spec)
    assert "steps" not in res and res["failed_step"] == 0


# ------------------------------------------------------------------ the failed check in plain words

def test_failed_check_in_plain_words():
    e = ("Error: Bill Amount\n\n\x1b[2mexpect(\x1b[22mreceived).toBe(expected) // Object.is equality\n\n"
         "Expected: 1000\nReceived: 0 (line 21 of test-scripts/tests/acc/TC_X.spec.ts)")
    assert explain.failed_check(e) == "Check failed: Bill Amount — expected 1000, got 0"
    assert explain.failed_check('Error: the voucher is saved\n\nexpect(received).toMatch(expected)\n\n'
                                'Expected pattern: /Saved/i\nReceived string:  ""') == \
        "Check failed: the voucher is saved — expected /Saved/i, got nothing (empty)"
    assert explain.failed_check("Error: expect(received).toBe(expected)\n\nExpected: 24\nReceived: 25") == \
        "Check failed: expected 24, got 25"
    assert explain.failed_check("StepFailed: Step 85 failed: wait_text Saved") == ""    # not a check: explain() says it
    # explain() itself is unchanged
    count = "Error: no new row in the list\n\nexpect(received).toBe(expected)\n\nExpected: 24\nReceived: 25\n"
    assert "expected 24" in explain.explain(count, "", "Fail")["what"]


# ------------------------------------------------------------------ the test case's own text

class _Case:
    def __init__(self, cid, steps=None, pre=None, expected=None, title="A title", verification=None):
        self.id, self.steps, self.preconditions, self.expected = cid, steps or [], pre or [], expected or []
        self.title, self.verification = title, verification or {}


@pytest.fixture()
def cases(tmp_path, monkeypatch):
    """Fake YAML cases, case_details.json and a spec folder (never the real 3,000 cases)."""
    root = tmp_path / "repo"
    (root / "test-scripts" / "tests" / "acc").mkdir(parents=True)
    (root / "test-scripts" / "tests" / "acc" / "TC_Y.spec.ts").write_text(COMMENT_SPEC, encoding="utf-8")
    monkeypatch.setattr(tests, "PW_TESTS", root / "test-scripts" / "tests")
    tests._PW.update(at=0.0, idx={})
    det = tmp_path / "case_details.json"
    det.write_text(json.dumps({"TC_D": {"steps": ["Open Sale > Bill", "Press F10"], "expected": ["Bill saved"]}}),
                   encoding="utf-8")
    monkeypatch.setattr(tests, "CASE_DETAILS", det)
    tests._details_cache.update(sig=None, data={})
    all_cases = [_Case("TC_D", expected=["from the YAML"]),
                 _Case("TC_M", steps=[{"action": "click", "note": "Save"}], expected=["Saved"],
                       pre=["Manual steps: Create bill / Save bill", "KB: x", "Data: QA_Party"]),
                 _Case("TC_Y")]
    monkeypatch.setattr(store, "list_all", lambda: list(all_cases))
    monkeypatch.setattr(store, "get", lambda cid: next((c for c in all_cases if c.id == cid), None))
    return all_cases


def test_spec_header_gives_expected_manual_steps_and_preconditions():
    hd = tests.spec_header(COMMENT_SPEC)
    assert hd == {"steps": ["Save", "Report > Ledger for Sales"], "expected": ["Sales 900.00 Cr, CGST 54.00 Cr"],
                  "preconditions": ["Data: local bill item 1000"]}
    one = tests.spec_header("// FE_1: title\n// Expected: one row, Balance 1,000\n// Source: sheet\nimport x;\n")
    assert one["expected"] == ["one row, Balance 1,000"] and one["steps"] == []


def test_case_text_comes_from_details_then_yaml_then_the_script_header(cases):
    assert tests.run_case_text("TC_D") == {"steps": ["Open Sale > Bill", "Press F10"], "expected": ["Bill saved"],
                                           "preconditions": []}
    m = tests.run_case_text("TC_M")                # the YAML's manual steps before its robot steps
    assert m["steps"] == ["Create bill", "Save bill"] and m["expected"] == ["Saved"] and m["preconditions"] == ["Data: QA_Party"]
    y = tests.run_case_text("TC_Y")                # nothing in the YAML: the spec's header
    assert y["expected"] == ["Sales 900.00 Cr, CGST 54.00 Cr"] and y["steps"] == ["Save", "Report > Ledger for Sales"]
    assert tests.run_case_texts(["TC_D", "TC_Y"])["TC_Y"] == y


# ------------------------------------------------------------------ saved runs, drawer, report, Excel, mail

@pytest.fixture()
def runs(tmp_path, monkeypatch, cases):
    monkeypatch.setattr(state, "DB", tmp_path / "studio.db")
    monkeypatch.setattr(state, "SETTINGS", tmp_path / "studio_settings.json")
    monkeypatch.setattr(executor, "RUNS_DIR", tmp_path / "studio")
    d = tmp_path / "studio" / "run_R-def456"
    d.mkdir(parents=True)
    job = {"id": "R-def456", "dir": str(d), "_owner": {"username": "qa@x.net", "mb_user": "qa.login@x.net"},
           "created": 1_798_000_000, "seconds": 65, "total": 2, "done": 2, "state": "done", "data": []}
    real = [{"text": "Open the company QA GST Pharma Distribution", "status": "ok", "secs": None},
            {"text": "Search Sales", "status": "bad", "secs": None},
            {"text": "Remember Sales balance", "status": "skip", "secs": None}]
    placeholder = [{"text": "Run the Playwright script test-scripts/tests/acc/TC_Y.spec.ts", "status": "doing", "secs": 0}]
    err = ("Error: Sales balance\n\nexpect(received).toBe(expected)\n\nExpected: 900.00 Cr\nReceived: 0.00 Cr"
           " (line 22 of test-scripts/tests/acc/TC_Y.spec.ts)")
    out = {}
    for cid, res in (("TC_Y", {"outcome": "failed", "error": err, "failed_step": 1, "steps": real, "seconds": 40}),
                     ("TC_D", {"outcome": "passed", "error": "", "failed_step": -1, "seconds": 20,
                               "steps": [{"text": "1. Open Sale > Bill", "status": "ok", "secs": 3.2}]})):
        (d / cid).mkdir()
        c = {"id": cid, "display_id": cid, "name": f"Case {cid}", "module": "Accounts", "author": "x",
             "pw_spec": f"test-scripts/tests/acc/{cid}.spec.ts", "company": "QA Chemist", "steps": placeholder}
        out[cid] = executor._save_run(job, c, res, [dict(s) for s in placeholder], 0)
    (d / "TC_Y" / "pw_01_fail.png").write_bytes(b"\x89PNG" + b"x" * 3000)
    (d / "TC_Y" / "pw_02_fail.png").write_bytes(b"\x89PNG" + b"y" * 3000)
    (d / "TC_Y" / "run.webm").write_bytes(b"webm")
    runreport.save_meta(job)
    return job, out


def test_the_saved_run_keeps_the_script_steps_and_the_drawer_agrees(runs):
    job, rec = runs
    y = rec["TC_Y"]
    assert y["total"] == 3 and y["failAt"] == 1 and y["passed"] == 1
    assert y["step"] == "Search Sales" and y["check"] == "Check failed: Sales balance — expected 900.00 Cr, got 0.00 Cr"
    d = tests.run_detail(y["run_id"])
    assert [s["status"] for s in d["steps"]] == ["Pass", "Fail", "Skip"] and d["run"]["failAt"] == 1
    assert d["run"]["check"].startswith("Check failed: Sales balance")
    assert d["case"]["expected"] == ["Sales 900.00 Cr, CGST 54.00 Cr"] and d["files"]["gone"] is False
    fail_at, steps = tests.run_steps(tests._run_row(y["run_id"]))
    assert fail_at == 1 and steps[1]["text"] == "Search Sales"               # the bug pack reads these too
    passed = tests.run_detail(rec["TC_D"]["run_id"])
    assert passed["run"]["check"] == "" and passed["case"]["steps"] == ["Open Sale > Bill", "Press F10"]


def test_final_report_has_case_text_script_steps_and_the_check(runs):
    page = runreport.html("R-def456", "https://studio.example/ta")
    assert "Check failed: Sales balance — expected 900.00 Cr, got 0.00 Cr" in page
    assert "<b>Where it failed:</b> Search Sales" in page
    assert "What it checks (expected result)" in page and "Sales 900.00 Cr, CGST 54.00 Cr" in page
    assert "Test case steps" in page and "Report &gt; Ledger for Sales" in page
    assert "What the script did" in page and "Remember Sales balance" in page
    # the passed test's details are collapsed
    assert "<details class='p'><summary><b>TC_D</b>" in page and "Open Sale &gt; Bill" in page
    assert page.count("data:image/png;base64,") == 2
    wb = openpyxl.load_workbook(io.BytesIO(runreport.xlsx("R-def456")))
    rows = list(wb["Tests"].iter_rows(values_only=True))
    head = rows[0]
    y = dict(zip(head, rows[1]))
    assert head[:5] == ("#", "Test", "Title", "Module", "Result")
    assert y["Failed check"].startswith("Check failed: Sales balance") and y["Where it failed"] == "Search Sales"
    assert y["What it checks (expected result)"] == "Sales 900.00 Cr, CGST 54.00 Cr"
    assert "2. [FAILED] Search Sales" in y["What the script did"]


def test_a_run_whose_files_were_removed_says_so(runs, tmp_path):
    import shutil
    job, rec = runs
    shutil.rmtree(Path(job["dir"]) / "TC_Y")
    d = tests.run_detail(rec["TC_Y"]["run_id"])
    assert d["files"]["gone"] is True and d["files"]["goneText"] == tests.FILES_GONE
    assert d["files"]["video"] is False and d["files"]["screens"] == []
    page = runreport.html("R-def456")
    assert "Files removed (only the last 2 runs of each test are kept)" in page and "data:image/png" not in page
    rows = list(openpyxl.load_workbook(io.BytesIO(runreport.xlsx("R-def456")))["Tests"].iter_rows(values_only=True))
    assert dict(zip(rows[0], rows[1]))["Video"] == "files removed"


def test_mail_text_is_short_and_says_what_where_and_why(runs):
    subject, text = runreport.mail_text("R-def456", "https://s/x")
    assert subject == "Test run R-def456: 1 passed, 1 failed"
    assert text.startswith("Run by qa@x.net on ")
    assert "1. TC_Y · Case TC_Y: Failed" in text
    assert "What it checks: Sales 900.00 Cr, CGST 54.00 Cr" in text
    assert "Where it failed: Search Sales" in text
    assert "Why: Check failed: Sales balance — expected 900.00 Cr, got 0.00 Cr" in text
    assert "attached as an HTML file: open it in any browser, no login needed" in text and "https://s/x" in text
    assert "Run the Playwright script" not in text


def test_the_mail_carries_the_report_as_an_html_file(runs, monkeypatch):
    from ui_studio import accounts, mode
    accounts.set_mail_settings({"host": "smtp.x.net", "sender": "s@x.net", "studio_url": "https://s.x/ta"})
    monkeypatch.setattr(mode, "SERVER", True)
    sent = []
    monkeypatch.setattr(mailer, "send", lambda to, subject, text, cc=None, attachments=None:
                        sent.append(mailer.build_message("s@x.net", to, subject, text, cc, attachments)))
    runreport.send_mail({"id": "R-def456", "_owner": {"username": "qa@x.net"}})
    msg = sent[0]
    att = list(msg.iter_attachments())
    assert [(a.get_filename(), a.get_content_type()) for a in att] == [("Run report R-def456.html", "text/html")]
    page = att[0].get_content()
    assert "Sales 900.00 Cr, CGST 54.00 Cr" in page and "Search Sales" in page and "data:image/png;base64," in page
    assert "https://s.x/ta/api/download?kind=video&amp;id=" in page     # the video link works from the mail
    assert "Where it failed: Search Sales" in msg.get_body(("plain",)).get_content()


def test_a_big_report_keeps_fewer_screenshots(runs, monkeypatch):
    full, shots = runreport.attachment("R-def456")
    assert shots == "all" and full.count(b"data:image/png;base64,") == 2
    one, shots = runreport.attachment("R-def456", limit=len(full) - 1)
    assert shots == "last" and one.count(b"data:image/png;base64,") == 1
    none, shots = runreport.attachment("R-def456", limit=len(one) - 1)
    assert shots == "none" and b"data:image/png" not in none and b"Screenshots left out" in none
    _, text = runreport.mail_text("R-def456", "https://s/x", shots)
    assert "screenshots were left out" in text
    # send_mail follows the limit
    from ui_studio import accounts, mode
    accounts.set_mail_settings({"host": "smtp.x.net", "sender": "s@x.net", "studio_url": "https://s.x/ta"})
    monkeypatch.setattr(mode, "SERVER", True)
    monkeypatch.setattr(runreport, "MAIL_LIMIT", len(one) + 200)
    sent = []
    monkeypatch.setattr(mailer, "send", lambda to, subject, text, cc=None, attachments=None: sent.append((text, attachments)))
    runreport.send_mail({"id": "R-def456", "_owner": {"username": "qa@x.net"}})
    text, att = sent[0]
    assert att[0][1].count(b"data:image/png;base64,") == 1 and "only the last screenshot" in text


def test_build_message_with_an_attachment():
    msg = mailer.build_message("s@x.net", "a@x.net", "Sub", "Body ₹", ["c@x.net"],
                               [("Run report R-1.html", "<b>₹ ü</b>".encode("utf-8"), "text/html")])
    assert msg["Cc"] == "c@x.net" and msg.get_body(("plain",)).get_content().strip() == "Body ₹"
    a = next(msg.iter_attachments())
    assert a.get_filename() == "Run report R-1.html" and a.get_content().rstrip("\n") == "<b>₹ ü</b>"
