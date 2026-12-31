"""Recorded scripts replay AS RECORDED (ui_studio/direct.py), the QA's own MargBooks URL, AI fix only on request."""
from ui_studio import accounts, direct, executor

REC = """import { test, expect } from '@playwright/test';
import { login } from '../helpers/mb';

test('test', async ({ page }) => {
  // studio: company QA Chemist
  await page.goto('https://books6.margbooks.com/login');
  await login(page);   // reads MB_USER / MB_PASS
  await page.goto('https://books6.margbooks.com/dashboard');
  await page.locator('#ledgerName').fill('QA_Party_Debtor');
  await page.getByRole('gridcell', { name: 'QA_Party_Debtor' }).click();
  await page.locator('#txtName').fill('Item {now}');
  await expect(page.getByText('Item {now}')).toBeVisible();
});"""


def test_recorded_script_runs_as_recorded():
    assert direct.can_direct(REC)
    assert not direct.can_direct("// studio: login test\n" + REC)
    spec, steps = direct.build(REC, "https://books9.margbooks.com")
    out = spec.split("\n")
    assert len(out) == len(REC.split("\n"))                    # line numbers stay the QA's own
    assert "studioDirect" in out[0] and "@playwright/test" not in spec and "helpers/mb" not in spec
    assert "/login'" not in spec                                # the runner signs in itself
    assert "await page.goto('https://books9.margbooks.com/dashboard');" in spec   # the QA's own server
    # the script's own party, typed and picked exactly as recorded: nothing added, nothing merged
    assert "await __step(page, 9); await page.locator('#ledgerName').fill('QA_Party_Debtor');" in out[8]
    assert "getByRole('gridcell', { name: 'QA_Party_Debtor' }).click();" in out[9]
    assert "fill(__v('Item {now}'))" in out[10]
    assert [s["line"] for s in steps] == [7, 8, 9, 10, 11, 12]
    assert sum(1 for ln in out if "__step(" in ln) == len(steps)


def test_direct_replay_never_fixes_by_itself(monkeypatch):
    monkeypatch.setattr(executor, "_replay_thread", lambda jid, play=None: None)
    jid = executor.start_replay(REC, "t", "General", "qa", direct_mode=True)
    assert executor.JOBS[jid]["direct"] and executor.JOBS[jid]["max"] == 0      # no AI fix by itself
    executor.JOBS.pop(jid, None)


def test_ai_fix_for_a_recorded_line_keeps_what_it_does():
    old = "await page.locator('#ledgerName').fill('QA_Party_Debtor');"
    ok = "await page.getByRole('textbox', { name: 'Party Name' }).fill('QA_Party_Debtor');"
    assert executor._check_direct("replace", ok, old, {}, False) == ""
    other = "await page.getByRole('textbox', { name: 'Party Name' }).fill('Other Party');"
    assert executor._check_direct("replace", other, old, {}, False)            # another party: refused
    assert executor._check_direct("replace", "await page.locator('#x').first().fill('QA_Party_Debtor');", old, {}, False)
    chk = "await expect(page.getByText('Saved Successfully')).toBeVisible();"
    assert executor._check_direct("replace", "await expect(page.getByText('Saved')).toBeVisible();", chk, {}, False)
    assert executor._check_direct("insert_before", "await closePopup(page);", old, {}, False) == ""
    assert executor._check_direct("insert_before", "await page.locator('#a').click();", old, {}, False)
    assert executor._check_direct("insert_before", "await page.locator('#a').click();", old, {}, True) == ""


def test_company_of_a_script():
    assert executor.direct_company(REC) == "QA Chemist"
    assert executor.direct_company("test('t', async ({ page }) => {});") == ""


def test_own_margbooks_url_is_checked():
    assert accounts.clean_mb_url("books9.margbooks.com/login") == "https://books9.margbooks.com"
    assert accounts.clean_mb_url("") == ""
    # 31-Dec-2026: any http(s) server is accepted (pre-production, UAT, an IP address, a local server)
    assert accounts.clean_mb_url("https://premargbooks.com/") == "https://premargbooks.com"
    assert accounts.clean_mb_url("accounts.premargbooks.com/login") == "https://accounts.premargbooks.com"
    assert accounts.clean_mb_url("http://10.10.10.47:8080/dashboard") == "http://10.10.10.47:8080"
    assert accounts.clean_mb_url("HTTPS://UAT.Example.com") == "https://uat.example.com"
    for bad in ("ftp://premargbooks.com", "javascript:alert(1)", "https://", "https://host:abc", "pre margbooks.com"):
        try:
            accounts.clean_mb_url(bad)
        except accounts.AuthError:
            continue
        raise AssertionError(bad)


def test_run_plays_recorded_tests_as_recorded_and_others_in_the_studio_runner(monkeypatch):
    calls = []

    def fake_direct(job):
        def play(cases, opts, on_step, on_log, stop=None, on_case=None):
            calls.append(("direct", [c["id"] for c in cases], opts.get("case_dirs")))
            for k in range(len(cases)):
                on_case(k, {"outcome": "passed"})
            return [{"outcome": "passed"} for _ in cases]
        return play
    monkeypatch.setattr(executor, "_direct_player", fake_direct)

    def base(cases, opts, on_step, on_log, stop=None, on_case=None):
        calls.append(("studio", [c["id"] for c in cases], opts.get("case_dirs")))
        for k in range(len(cases)):
            on_case(k, {"outcome": "passed"})
        return [{"outcome": "passed"} for _ in cases]
    play = executor._mixed_player({}, base)
    cases = [{"id": "A", "direct_code": "x"}, {"id": "B"}, {"id": "C"}, {"id": "D", "direct_code": "y"}]
    got = []
    out = play(cases, {"dir": "d0", "case_dirs": ["d0", "d1", "d2", "d3"]}, lambda *a: None, lambda m: None,
               None, on_case=lambda ci, r: got.append(ci))
    assert [c[0] for c in calls] == ["direct", "studio", "direct"]
    assert calls[1][1] == ["B", "C"] and calls[1][2] == ["d1", "d2"]
    assert len(out) == 4 and got == [0, 1, 2, 3]


def test_a_reviewed_case_whose_script_passed_runs_that_script():
    from types import SimpleNamespace
    from ui_studio import tests
    ok = {"status": "verified", "reviewed_by": "qa", "playwright": {"spec": "pw/tests/accounting/TC_ACC_024.spec.ts",
                                                                   "result": "passed"}}
    # stored before the folder was renamed (pw/tests/...): the path now
    assert tests.passed_spec(SimpleNamespace(id="TC_ACC_024", verification=ok)) == "test-scripts/tests/accounting/TC_ACC_024.spec.ts"
    for bad in ({**ok, "reviewed_by": ""}, {**ok, "status": "app_defect"},
                {**ok, "playwright": {"spec": ok["playwright"]["spec"], "result": "failed"}},
                {**ok, "playwright": {"spec": "pw/tests/../../x.spec.ts", "result": "passed"}},
                {**ok, "playwright": {"spec": "test-scripts/tests/../../x.spec.ts", "result": "passed"}}):
        assert tests.passed_spec(SimpleNamespace(id="TC_ACC_024", verification=bad)) == ""
    now = {**ok, "playwright": {"spec": "test-scripts/tests/accounting/TC_ACC_024.spec.ts", "result": "passed"}}
    assert tests.passed_spec(SimpleNamespace(id="TC_ACC_024", verification=now)) == "test-scripts/tests/accounting/TC_ACC_024.spec.ts"
    assert executor._mixed_player.__code__.co_consts is not None


def test_recording_starts_signed_in_on_the_dashboard_and_drops_login_box_lines(tmp_path, monkeypatch):
    from framework import session_store
    from ui_studio import mode, recorder, server
    st = tmp_path / "state.json"
    st.write_text("{}")
    monkeypatch.setattr(mode, "SERVER", True)
    monkeypatch.setattr(server, "_owner", lambda: {"mb_user": "qa@x.in", "mb_url": "https://books9.margbooks.com"})
    monkeypatch.setattr(session_store, "load", lambda u, h: str(st) if (u, h) == ("qa@x.in", "https://books9.margbooks.com") else None)
    assert server._signed_in_start({"url": "https://books9.margbooks.com/login"}) == ("https://books9.margbooks.com/dashboard", str(st))
    assert server._signed_in_start({"url": "https://books9.margbooks.com/login", "login_test": True}) == ("https://books9.margbooks.com/login", None)
    argv = recorder.build_command("https://books9.margbooks.com/dashboard", tmp_path / "o.spec.ts", False, str(st))
    assert f"--load-storage={st}" in argv
    code = ("import { test, expect } from '@playwright/test';\nimport { login } from '../helpers/mb';\n\n"
            "test('t', async ({ page }) => {\n  await login(page);   // reads MB_USER / MB_PASS\n"
            "  await page.locator('#password').press('Enter');\n"
            "  await page.getByRole('link', { name: 'Receipt' }).click();\n});")
    out = recorder.redact(code)
    assert "#password" not in out and "getByRole('link', { name: 'Receipt' })" in out


def test_verify_fixes_what_breaks_a_recorded_script_on_replay():
    from ui_studio import verify
    code = ("import { test, expect } from '@playwright/test';\n\ntest('Receipt save', async ({ page }) => {\n"
            "  await page.locator('#txtRemark68').fill('\\n');\n"
            "  await page.getByRole('dialog').click();\n"
            "  await page.locator('#close-83').click();\n"
            "  await page.locator('#txt-crAmount-0').fill('5');\n"
            "  await page.locator('#mat-input-12').fill('y');\n});")
    found = {f["id"]: f for f in verify.run(code)["findings"]}
    assert {"dynid", "enterfill", "stray"} <= set(found)
    out = verify.apply(code, ["dynid", "enterfill", "stray"])
    assert "await page.locator('[id^=\"txtRemark\"]').press('Enter');" in out
    assert "getByRole('dialog').click()" not in out
    assert "locator('[id^=\"close-\"]')" in out
    assert "#txt-crAmount-0" in out and "#mat-input-12" in out           # a row index / a library id stay
