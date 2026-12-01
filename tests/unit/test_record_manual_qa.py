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
    html = (Path(__file__).resolve().parents[2] / "ui_studio" / "app.html").read_text(encoding="utf-8")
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
    from ui import store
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
