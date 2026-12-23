"""
Record screen for a manual QA (no code): what the end-to-end run of a real recording (Master > Accounts Master >
'+' of Sale > Sale Type > Save) found and what fixes it without code.
"""
from __future__ import annotations

import json
import os
import threading

import pytest

from framework import live_locator, safety
from ui_studio import executor, livefix, script, state, tests
from ui_studio.explain import explain

MENU = """<html><body><ul>
  <li><a id="menu-1-834512007" title="Ledger" href="javascript:void(0)" class="menulink"><span>Ledger</span></a><a href="javascript:void(0)" class="addLInks">+</a></li>
  <li><a id="menu-2-963973245" title="Sale" href="javascript:void(0)" class="menulink"><span>Sale</span></a><a href="javascript:void(0)" class="addLInks">+</a></li>
  <li><a id="menu-3-112233445" title="Purchase" href="javascript:void(0)" class="menulink"><span>Purchase</span></a><a href="javascript:void(0)" class="addLInks">+</a></li>
</ul><label for="txtSaleType">Sales Type</label><input id="txtSaleType"></body></html>"""


def _steps(line: str) -> list[dict]:
    return script.to_steps("test('t', async ({ page }) => {\n  " + line + "\n});")["steps"]


# ---------------------------------------------------------------- the recorded line is replayed as recorded

def test_nth_first_last_are_kept_when_a_recording_is_replayed():
    assert _steps("await page.getByRole('link', { name: '+' }).nth(1).click();")[0]["target"] == "role=link:+ >> nth=1"
    assert _steps("await page.locator('.x').first().click();")[0]["target"] == ".x >> nth=0"
    assert _steps("await page.getByText('Row').last().click();")[0]["target"] == "text=Row >> nth=-1"


def test_a_recorded_double_click_can_be_replayed():
    st = _steps("await page.getByRole('gridcell', { name: 'GST Sale-Exempt' }).dblclick();")[0]
    assert st["action"] == "dblclick" and st["target"] == "role=gridcell:GST Sale-Exempt"
    from framework.step_runner import WRITE_ACTIONS
    assert "dblclick" in WRITE_ACTIONS                # it may open a row for editing: QA companies only


@pytest.fixture(scope="module")
def page():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context()
        safety.watch_toasts(ctx)
        pg = ctx.new_page()
        yield pg
        b.close()


def test_the_runner_clicks_the_nth_match_not_the_first(page):
    from framework.base_page import BasePage
    page.set_content(MENU)
    loc = BasePage(page)._to_locator("role=link:+ >> nth=1")
    assert loc.evaluate("e => e.previousElementSibling.title") == "Sale"
    assert BasePage(page)._to_locator("role=link:+ >> nth=-1").evaluate("e => e.previousElementSibling.title") == "Purchase"


# ---------------------------------------------------------------- "Fix it for me"

def test_a_plus_found_by_position_gets_the_text_next_to_it(page):
    page.set_content(MENU)
    from framework.base_page import BasePage
    res = live_locator.stable_for(page, BasePage(page)._to_locator("role=link:+ >> nth=1"))
    assert res["ok"] and res["kind"] == "xpath" and "Sale" in res["sel"] and "“+” right after “Sale”" in res["plain"]
    assert page.locator("xpath=" + res["sel"]).count() == 1                     # checked: one match


def test_generated_ids_are_never_used_but_a_real_id_is(page):
    page.set_content(MENU)
    res = live_locator.stable_for(page, page.locator("#menu-2-963973245"))
    assert "963973245" not in res["sel"]                                         # an id with a long number changes
    assert live_locator.stable_for(page, page.locator("#txtSaleType"))["sel"] == "#txtSaleType"


def test_the_new_line_keeps_the_action_the_value_and_the_indentation():
    old = "  await page.getByRole('link', { name: '+' }).nth(1).click();"
    new = livefix.new_line(old, {"kind": "xpath", "sel": '//a[normalize-space()="Sale"]/following-sibling::a'})
    assert new == """  await page.locator('xpath=//a[normalize-space()="Sale"]/following-sibling::a').click();"""
    assert livefix.new_line("await page.locator('input').nth(2).fill('A b');", {"kind": "label", "sel": "Sales Type"}) \
        == "await page.getByLabel('Sales Type', { exact: true }).fill('A b');"


def test_fix_it_for_me_runs_the_steps_before_and_returns_the_checked_line(tmp_path, monkeypatch):
    monkeypatch.setattr(executor, "RUNS_DIR", tmp_path)
    code = ("test('t', async ({ page }) => {\n  await login(page);\n"
            "  await page.getByRole('link', { name: 'Accounts Master' }).click();\n"
            "  await page.getByRole('link', { name: '+' }).nth(1).click();\n});\n")
    seen = {}

    def play(cases, opts, on_step, on_log, stop=None):
        steps = cases[0]["steps"]
        seen["actions"] = [s["action"] for s in steps]
        last = steps[-1]
        assert last["action"] == "inspect_locator" and last["target"] == "role=link:+ >> nth=1"
        with open(last["value"], "w", encoding="utf-8") as fh:
            json.dump({"ok": True, "kind": "xpath", "sel": "//a[.='Sale']/following-sibling::a", "plain": "the + after Sale",
                       "how": "app"}, fh)
        return [{"outcome": "passed", "error": "", "failed_step": -1}]
    monkeypatch.setattr(executor, "_player", lambda job: play)
    jid = livefix.start(code, "  await page.getByRole('link', { name: '+' }).nth(1).click();")
    for _ in range(100):
        if livefix.status(jid)["state"] in ("done", "failed"):
            break
        threading.Event().wait(0.05)
    st = livefix.status(jid)
    assert st["state"] == "done", st
    assert seen["actions"] == ["note", "click", "inspect_locator"]            # the steps BEFORE the line, no click on it
    assert st["result"]["new"] == "  await page.locator('xpath=//a[.=\\'Sale\\']/following-sibling::a').click();"
    with pytest.raises(ValueError):
        livefix.start(code, "await page.locator('#nope').click();")


# ---------------------------------------------------------------- what the app said, and the one-click fixes

def test_the_message_recorder_runs_and_keeps_a_tooltip_shown_later(page):
    page.goto("data:text/html,<html><body><span id=tip style='display:none'>Sales Type already exists !</span></body></html>")
    assert page.evaluate("() => window.__mbToastHook === true")                 # it was never called before
    page.evaluate("() => { const d = document.createElement('div'); d.className = 'toast'; d.innerText = 'Record Saved Successfully'; document.body.appendChild(d); }")
    page.evaluate("() => { document.getElementById('tip').style.display = 'inline'; }")
    page.wait_for_timeout(200)
    from framework.step_runner import _app_messages
    assert _app_messages(page) == ["Record Saved Successfully", "Sales Type already exists !"]


def test_a_failed_check_says_what_the_app_showed_in_plain_words():
    e = ("Step 9 failed: await expect(page.getByText('Record Saved Successfully')).toBeVisible();\n"
         "Expected text not on page: 'Record Saved Successfully' | The app showed: 'Sales Type already exists !'")
    r = explain(e, "", "failed")
    assert r["what"] == "MargBooks did not save: it said “Sales Type already exists !”." and "new every run" in r["next"]
    r = explain("Step 9 failed: x\nExpected text not on page: 'Saved' | The app showed: 'Record Updated Successfully'", "", "failed")
    assert "looks for “Saved”" in r["what"] and "Use the app's message" in r["next"]


def test_the_record_screen_offers_fixes_a_qa_can_press():
    from pathlib import Path
    html = (Path(__file__).resolve().parents[3] / "frontend" / "app.html").read_text(encoding="utf-8")
    qf = html.split("function quickFixes() {", 1)[1].split("\nfunction ", 1)[0]
    assert "already exist|duplicate" in qf and "{now}" in qf and "Use the app's message" in qf
    assert "not a QA test company" in qf and "setCompanyLine" in qf
    assert "data-livefix" in html and "api/verify/livefix" in html and "Fix it for me" in html


# ---------------------------------------------------------------- the company a recorded test runs in

def test_the_company_line_makes_the_test_open_that_qa_company_first():
    code = ("test('t', async ({ page }) => {\n  // studio: company QA GST Billing General\n  await login(page);\n"
            "  await page.locator('#btnSave').click();\n});")
    st = script.to_steps(code)["steps"]
    assert st[0] == {"action": "use_company", "value": "QA GST Billing General", "no_baseline": True,
                     "note": "Open the QA test company QA GST Billing General", "_line": 0}
    login_test = code.replace("test('t'", "// studio: login test\ntest('t'")
    assert all(s["action"] != "use_company" for s in script.to_steps(login_test)["steps"])


# ---------------------------------------------------------------- saving never overwrites a test

def test_a_new_test_never_takes_a_number_whose_file_exists(tmp_path, monkeypatch):
    from ui_studio import store
    saved = tmp_path / "saved"
    saved.mkdir()
    for n in (1, 2, 13, 31):
        (saved / f"TC_{n:03d}.yaml").write_text("- id: x\n")
    specs = tmp_path / "specs" / "masters"
    specs.mkdir(parents=True)
    (specs / "tc-040-something.spec.ts").write_text("//")
    monkeypatch.setattr(store, "SAVED", saved)
    monkeypatch.setattr(state, "next_seq", lambda: 13)              # the database only knew 12 tests
    monkeypatch.setattr(tests, "_spec_dir", lambda: tmp_path / "specs")
    assert tests._free_seq() == 41


def test_a_windows_spec_folder_on_a_linux_server_falls_back_to_tests_ts():
    assert tests._windows_path_elsewhere(r"C:\Users\someone\tests_ts", "posix") is True
    assert tests._windows_path_elsewhere("C:/Users/someone/tests_ts", "posix") is True
    assert tests._windows_path_elsewhere(r"C:\Users\someone\tests_ts", "nt") is False
    assert tests._windows_path_elsewhere("/app/tests_ts", "posix") is False


# ---------------------------------------------------------------- a second try at the login (wrong password first)

def _retry_recording():
    L = ["import { test, expect } from '@playwright/test';", "", "test('test', async ({ page }) => {",
         "  await page.goto('https://books6.margbooks.com/');",
         "  await page.getByRole('textbox', { name: 'Email address or mobile number' }).fill('qa.user@margerp.net');",
         "  await page.getByRole('button', { name: 'SIGN IN' }).click();",
         "  await page.getByRole('textbox').fill('First-Pass-000');",
         "  await page.getByRole('button', { name: 'Continue' }).click();",
         "  await page.locator('body').press('ArrowRight');", "  await page.getByRole('textbox').click();"]
    L += ["  await page.getByRole('textbox').press('ArrowLeft');"] * 8 + ["  await page.getByRole('textbox').fill('Typo-Pass-222');"]
    L += ["  await page.getByRole('textbox').press('ArrowRight');"] * 8 + ["  await page.getByRole('textbox').fill('Right-Pass-333');",
          "  await page.getByRole('button', { name: 'Continue' }).click();",
          "  await page.getByRole('link', { name: 'Sale Sale' }).click();",
          "  await page.getByRole('textbox', { name: '0' }).fill('8');", "});"]
    return "\n".join(L)


def test_a_second_try_at_the_login_is_part_of_the_login():
    """A wrong password, fixed with the arrow keys and typed again: 19 lines stayed that could not be replayed, and
    the mistyped password with them (it is not the saved password, so it was not hidden)."""
    from ui_studio import recorder
    out = recorder.paste(_retry_recording(), [], False, [])["code"]
    assert not [p for p in ("First-Pass-000", "Typo-Pass-222", "Right-Pass-333") if p in out]
    assert script.to_steps(out)["unknown"] == []
    acts = [ln.strip() for ln in out.split("\n") if ln.strip().startswith("await")]
    assert acts[1].startswith("await login(page);") and "Sale Sale" in acts[2]
    assert "getByRole('textbox', { name: '0' }).fill('8')" in out           # a box with a name in the app stays


def test_whatever_is_typed_into_the_box_without_a_name_is_never_shown():
    assert script.mask_bare_box("  await page.getByRole('textbox').fill('Aj@x1');") == "  await page.getByRole('textbox').fill('***');"
    assert script.mask_bare_box("await page.getByRole('textbox').nth(1).fill(\"a'b\");") == "await page.getByRole('textbox').nth(1).fill('***');"
    keep = "await page.getByRole('textbox', { name: '0' }).fill('8');"
    assert script.mask_bare_box(keep) == keep
    unk = script.to_steps("test('t', async ({ page }) => {\n  await page.getByRole('textbox').fill('Secret-9');\n});")["unknown"]
    assert unk and "Secret-9" not in unk[0]["text"]


# ---------------------------------------------------------------- Verify: position and passing states, no AI guess

def test_verify_flags_first_last_and_a_row_found_while_the_mouse_was_over_it(monkeypatch):
    from ui_studio import verify
    code = ("import { test, expect } from '@playwright/test';\nimport { login } from '../helpers/mb';\n\n"
            "test('t', async ({ page }) => {\n  await login(page);\n"
            "  await page.getByRole('link', { name: 'Sale Sale' }).click();\n"
            "  await page.getByRole('link', { name: '+' }).first().click();\n"
            "  await page.locator('.ag-row.ag-row-no-focus.ag-row-odd.ag-row-level-0.ag-row-hover > .ag-cell').click();\n"
            "  await page.getByRole('button', { name: 'Save' }).click();\n});\n")
    monkeypatch.setattr(verify, "_ai_field", lambda *a, **k: pytest.fail("no AI guess for a position line"))
    f = next(x for x in verify.run(code, "record")["findings"] if x["id"].startswith("pos-"))
    assert f["manual"] is True and len(f["old"]) == 2 and f["neu"] == ["(press “Fix it for me” below)"]


def test_fix_it_for_me_looks_for_the_row_without_the_mouse_over_it(page):
    from framework.step_runner import StepRunner
    import inspect
    src = inspect.getsource(StepRunner)
    assert "ag-row-(?:hover|focus|no-focus|selected)" in src


# ---------------------------------------------------------------- quoted selectors, menus, AI fixes

def test_a_selector_with_the_other_quote_inside_is_replayed_with_first_nth_and_dblclick():
    for ln, act, tgt in [
        ("await page.locator('[id^=\"txt-batchName-\"]').first().click();", "click", '[id^="txt-batchName-"] >> nth=0'),
        ("await page.locator('[title=\"Sale\"]').nth(2).dblclick();", "dblclick", '[title="Sale"] >> nth=2'),
        ("await page.locator('xpath=//a[normalize-space()=\"Bill\"]/following-sibling::a[normalize-space()=\"+\"] >> visible=true').click();",
         "click", 'xpath=//a[normalize-space()="Bill"]/following-sibling::a[normalize-space()="+"] >> visible=true'),
    ]:
        st = _steps(ln)
        assert st and st[0]["action"] == act and st[0]["target"] == tgt, ln


MENUS = """<html><body><ul>
 <li><a href="javascript:void(0)">Sale</a><ul><li class="parent"><a href="javascript:void(0)" title="Bill"><span>Bill</span></a><a href="javascript:void(0)" class="addLInks">+</a></li></ul></li>
 <li><a href="javascript:void(0)">Purchase</a><ul style="display:none"><li class="parent"><a href="javascript:void(0)" title="Bill"><span>Bill</span></a><a href="javascript:void(0)" class="addLInks">+</a></li></ul></li>
</ul></body></html>"""


def test_the_same_label_in_two_menus_is_told_apart(page):
    page.set_content(MENUS)
    res = live_locator.stable_for(page, page.get_by_role("link", name="+").first)
    assert res["ok"] and ("in “Sale”" in res["plain"] or "(on screen)" in res["plain"])
    loc = page.locator("xpath=" + res["sel"])
    assert loc.count() == 1 and loc.evaluate("e => e.closest('ul').parentElement.firstElementChild.innerText") == "Sale"


def test_an_ai_fix_must_be_replayable_and_do_the_same_thing():
    from ui_studio.executor import _same_kind_of_step as same
    assert same("  await page.locator('#a').fill('8');", "  await page.locator('[formcontrolname=\"qty\"]').fill('8');")
    assert not same("  await page.locator('#a').fill('8');", "  await page.locator('#b').fill('9');")      # value changed
    assert not same("  await page.locator('#a').click();", "  await page.locator('#b').fill('x');")        # action changed
    assert not same("  await page.locator('#a').click();", "  await page.lokator('#b').klik();")          # not replayable


# ---------------------------------------------------------------- ids with a running number, the replay's company

def test_an_id_with_a_running_number_is_flagged_and_its_stable_part_is_used():
    from ui_studio.verify import POS
    line = "await page.locator('#{}').click();"
    assert POS.search(line.format("txtptmobile58"))                  # 58 / 73 / 98 in three recordings
    for ok in ("txt-itemLinkID-0", "btnSave", "txtGstin1", "btnF10"):
        assert not POS.search(line.format(ok)), ok
    c = live_locator.candidates({"tag": "input", "id": "txtptmobile58", "own": "", "prevText": "", "prevTag": ""})
    assert c[0]["sel"] == 'input[id^="txtptmobile"]' and all("txtptmobile58" not in x["sel"] for x in c)


def test_a_replay_asks_for_the_qa_company_when_the_script_has_none():
    from pathlib import Path
    html = (Path(__file__).resolve().parents[3] / "frontend" / "app.html").read_text(encoding="utf-8")
    assert "withCompany(() => startReplay(false))" in html
    fn = html.split("function withCompany(go) {", 1)[1].split("\nfunction ", 1)[0]
    assert "companyOf(rec.code)" in fn and "login test" in fn and "setCompanyLine" in fn


def test_fix_it_for_me_uses_lines_fixed_before():
    """Three position lines: the second is looked at after the steps before it, with the first already fixed
    (the old '+ .first()' opened another screen, so 'General Ledger' was never there)."""
    from pathlib import Path
    html = (Path(__file__).resolve().parents[3] / "frontend" / "app.html").read_text(encoding="utf-8")
    body = html[html.index("async function liveFix"):html.index("function replayScreen")]
    assert "api('api/verify/livefix', { code: mine.code, lines: old })" in body   # one pass for all lines


def test_click_in_party_list_does_not_close_the_list(monkeypatch):
    """Sale Bill > Select Party: the guard closed the popup before clicking 'General Ledger' in it."""
    from framework import safety
    closed, clicked = [], []

    class Loc:
        page = object()
        def evaluate(self, js, timeout=None):
            return True                          # the row is inside ngb-modal-window
        def click(self, **kw):
            clicked.append(1)

    monkeypatch.setattr(safety, "read_modal", lambda p: {"text": "Select Party Create/F2", "buttons": ["x"]})
    monkeypatch.setattr(safety, "dismiss_modal", lambda p, **k: closed.append(1) or True)
    monkeypatch.setattr(safety, "force_close_modal", lambda p, **k: closed.append(1) or True)
    monkeypatch.setattr(safety, "assert_safe", lambda *a, **k: None)
    monkeypatch.setattr(safety, "audit_click", lambda *a, **k: None)
    safety.guarded_click(Loc(), "role=gridcell:General Ledger")
    assert clicked and not closed


def test_fix_it_for_me_finds_a_box_with_a_running_number():
    from ui_studio import livefix
    assert livefix.look_for("#txtptmobile58") == '[id^="txtptmobile"] >> visible=true'
    assert livefix.look_for("#txt-itemLinkID-0") == "#txt-itemLinkID-0"
    assert livefix.look_for("role=link:+ >> nth=0") == "role=link:+ >> nth=0"


def test_ai_answer_unknown_is_not_added_as_a_check(monkeypatch):
    from ui_studio import verify
    monkeypatch.setattr(state, "ai_json", lambda *a, **k: ({"text": "unknown"}, 5, False))
    code = "test('t', async ({ page }) => {\n  await page.getByRole('button', { name: 'F10 / End Save' }).click();\n});"
    f = verify.r_assert(code, {"ai": True})
    assert f.manual and "unknown" not in "\n".join(f.neu)


def test_recorded_step_takes_the_batch_window_like_a_user():
    from pathlib import Path
    src = (Path(__file__).resolve().parents[3] / "backend" / "framework" / "step_runner.py").read_text(encoding="utf-8")
    assert src.count("self._take_open_batch(target)") == 2
    assert 'keyboard.press("Enter")' in src.split("def _take_open_batch", 1)[1].split("\n    def ", 1)[0]


def test_grid_cell_with_hover_classes_is_flagged_and_replays():
    from ui_studio.verify import POS
    from framework.base_page import BasePage
    line = "await page.locator('.ag-cell.ag-cell-not-inline-editing.ag-cell-with-height.ag-column-hover.ag-cell-focus').click();"
    assert POS.search(line)
    assert BasePage._no_hover(".ag-cell.ag-cell-not-inline-editing.ag-cell-with-height.ag-column-hover.ag-cell-focus") \
        == ".ag-cell.ag-cell-with-height.ag-cell-focus"
    assert BasePage._no_hover("role=gridcell:QASR1") == "role=gridcell:QASR1"


def test_fix_it_for_me_names_a_grid_cell_by_column_and_line():
    cs = live_locator.candidates({"tag": "div", "colId": "qty", "rowIndex": "0", "colHead": "Qty"})
    assert cs[0]["sel"] == '[row-index="0"] [col-id="qty"]' and "line 1" in cs[0]["plain"]


def test_company_box_suggests_a_chemist_company_for_patient_boxes():
    from pathlib import Path
    html = (Path(__file__).resolve().parents[3] / "frontend" / "app.html").read_text(encoding="utf-8")
    fn = html.split("function withCompany(go) {", 1)[1].split("\nfunction ", 1)[0]
    assert "txtptmobile" in fn and "not QA Billing General" in fn


def test_replay_ai_fix_chooses_from_the_screen_and_not_a_changing_id(monkeypatch, tmp_path):
    (tmp_path / "R_SCREEN.json").write_text(json.dumps({"elements": [
        {"tag": "input", "idStart": "txtptmobile", "fcn": "patientMobileNo", "text": ""}]}), encoding="utf-8")
    base = {"code": "test('t', async ({ page }) => {\n  await page.locator('#txtptmobile58').click();\n});",
            "dir": str(tmp_path), "tokens": {"ai": 0}, "fixedLines": [], "case_id": ""}
    for answer, ok in (("  await page.locator('#txtptmobile48').click();", False),
                       ("  await page.locator('[formcontrolname=\"patientMobileNo\"]').click();", True),
                       ("  await page.locator('#made_up').click();", False)):
        monkeypatch.setattr(state, "ai_json", lambda *a, _l=answer, **k: ({"line": _l, "why": "x"}, 1, False))
        job = dict(base, fixedLines=[])
        assert executor.ai_fix(job, 1, "Timeout")[0] is ok, answer


def test_fix_it_for_me_does_all_lines_in_one_pass(monkeypatch, tmp_path):
    """8 position lines: one browser pass; each line is looked at, done, and the test goes on."""
    monkeypatch.setattr(executor, "RUNS_DIR", tmp_path)
    code = ("test('t', async ({ page }) => {\n  await page.locator('#txtptmobile10').click();\n"
            "  await page.locator('#txtAge').fill('9');\n  await page.getByRole('gridcell').nth(1).click();\n});")
    seen = []

    def play(cases, opts, on_step, log, stop):
        steps = cases[0]["steps"]
        seen.extend(s["action"] for s in steps)
        for s in steps:
            if s["action"] == "inspect_locator":
                json.dump({"ok": True, "kind": "css", "sel": "[formcontrolname=\"x\"]", "plain": "its form name"},
                          open(s["value"], "w", encoding="utf-8"))
                assert s["then"]["action"] == "click"
        return [{"outcome": "passed", "error": ""}]
    monkeypatch.setattr(executor, "_slot", lambda job, case: __import__("contextlib").nullcontext())
    started = []

    class NoThread:                                  # no real browser in a unit test: run it here with the stub
        def __init__(self, target, args, daemon):
            started.append(args)
        def start(self):
            pass
    monkeypatch.setattr(livefix.threading, "Thread", NoThread)
    jid = livefix.start_all(code, ["await page.locator('#txtptmobile10').click();",
                                   "await page.getByRole('gridcell').nth(1).click();"])
    job = executor.JOBS[jid]
    livefix._run_all(*started[0], play=play)
    assert seen.count("inspect_locator") == 2 and job["state"] == "done" and len(job["results"]) == 2


def test_new_patient_gets_a_new_mobile_number_every_run():
    from ui_studio import verify
    code = ("test('t', async ({ page }) => {\n  await page.locator('#txtptmobile10').fill('9876543234');\n"
            "  await page.locator('#txtName').fill('Kiuy');\n  await page.getByRole('button', { name: 'F10 Save' }).click();\n});")
    f = verify.r_new_mobile(code, {})
    assert f.sev == "Must fix" and "98{now}" in f.apply(code) and "9876543234" not in f.apply(code)
    assert verify.r_new_mobile(code.replace("#txtName", "#txtOther"), {}) is None   # no new patient: left alone


def test_a_repeated_click_on_the_same_button_is_done_only_if_still_there():
    c = ("test('t', async ({ page }) => {\n  await page.getByRole('button', { name: 'F10 Save' }).click();\n"
         "  await page.getByRole('button', { name: 'F10 Save' }).click();\n});")
    st = script.to_steps(c)["steps"]
    assert not st[0].get("again") and st[1].get("again")


def test_a_grid_cell_with_only_a_position_can_be_replayed():
    c = "test('t', async ({ page }) => {\n  await page.getByRole('gridcell').nth(1).press('Enter');\n});"
    r = script.to_steps(c)
    assert not r["unknown"] and r["steps"][0]["target"] == "role=gridcell >> nth=1"


def test_fix_it_for_me_types_the_real_value_after_looking():
    """'98{now}' was typed as it is by the step done after the look: the patient form got '98' and stopped."""
    from pathlib import Path
    src = (Path(__file__).resolve().parents[3] / "backend" / "framework" / "step_runner.py").read_text(encoding="utf-8")
    assert 'self._dispatch_once(then.get("action"), t2, self.render(then.get("value")), then)' in src


def test_a_cell_of_a_popup_list_is_not_pinned_to_its_line():
    """'the cell in line 22' of Select Item is a position again: the list shows other lines next time."""
    assert not [c for c in live_locator.candidates({"tag": "div", "colId": "x", "rowIndex": "21", "inPopup": True})
                if "row-index" in c["sel"]]


def test_ai_candidates_with_made_up_grid_numbers_are_not_used():
    for sel in ("div[col-id='multiunitdetails'][comp-id='2029']", "div[col-id='x'].ag-cell-focus"):
        assert live_locator._MADE_UP.search(sel)
    assert not live_locator._MADE_UP.search('[formcontrolname="patientMobileNo"]')


def test_someone_elses_script_is_not_my_run():
    """QA agent 2, BUG-1: the Run tab showed another person's running script as 'my run' and blocked Run."""
    from ui_studio import e2e
    e2e.JOBS["x1"] = {"id": "x1", "node": "n", "state": "running", "_owner": {"username": "other@qa.test"}}
    try:
        assert e2e.current({"username": "me@qa.test"}) == {}
        assert e2e.current({"username": "other@qa.test"})["job"] == "x1"
    finally:
        e2e.JOBS.pop("x1", None)


def test_a_refused_save_is_explained_by_what_margbooks_asked():
    """QA agent 1, BUG-09: 'press Use the app's message' was advised for 'Please Enter Patient Name'."""
    from ui_studio.explain import explain
    r = explain("Step 9 failed: Expected text not on page: 'Record saved successfully' | The app showed: "
                "'Please Enter Patient Name'", "expect")
    assert "did not save" in r["what"] and "Patient Name" in r["what"] and "Use the app" not in r["next"]


def test_run_and_record_screen_fixes_are_in_the_page():
    from pathlib import Path
    html = (Path(__file__).resolve().parents[3] / "frontend" / "app.html").read_text(encoding="utf-8")
    assert "if (saveRecorded.busy) return;" in html                       # one click saves once
    assert "ids.length > 10 && !sure" in html                              # a big run is confirmed
    assert "id=\"btnStopReplay\"" in html and "d.state === 'stopped'" in html
    assert "btnReconnect" in html                                          # the recording screen comes back


def test_create_doctor_window_steps_run_only_when_the_window_opens():
    """A known doctor: MargBooks does not open Create Doctor, so its recorded steps must not fail the replay."""
    from framework.step_runner import mark_window_steps
    st = [{"action": "click", "target": "#txtptname4"}, {"action": "fill", "target": "#txtptname4", "value": "A"},
          {"action": "click", "target": "#txtdrmobile4"}, {"action": "fill", "target": "#txtdrmobile4", "value": "9"},
          {"action": "click", "target": "#txtdrname4"},
          {"action": "fill", "target": "#txtRegno", "value": "1"}, {"action": "press", "target": "#txtName", "value": "Enter"},
          {"action": "click", "target": "role=button:F10 Save"},
          {"action": "press", "target": "#txt-itemLinkID-0", "value": "Enter"}]
    mark_window_steps(st)
    assert [bool(s.get("_window")) for s in st] == [False] * 5 + [True] * 3 + [False]
    assert st[5]["_window"] == "Create Doctor"
