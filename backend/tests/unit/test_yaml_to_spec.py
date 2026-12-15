"""tools/yaml_to_spec.py: YAML case -> @playwright/test spec."""
import re

from framework.case_loader import TestCase
from tools import yaml_to_spec as Y


def case(steps, **kw):
    base = dict(id="TC_X_001", module="sales", title="Sale bill saves", steps=steps, priority="p1",
                tags=["t1"], preconditions=[], expected=["Bill is saved"], source_file="library/sales.yaml")
    base.update(kw)
    return TestCase(**base)


def body(c, **kw):
    text, em = Y.render_spec(c, optional_env_supported=kw.get("env", False))
    return text, em


# ---------------------------------------------------------------- escaping

def test_ts_str_escapes_quotes_backslashes_newlines():
    assert Y.ts_str("it's") == r"'it\'s'"
    assert Y.ts_str("a\\b") == r"'a\\b'"
    assert Y.ts_str("l1\nl2\r\t") == r"'l1\nl2\r\t'"
    assert Y.ts_str("Close \u00d7") == "'Close \u00d7'"           # UTF-8 kept as is
    assert Y.ts_str("\u2028") == "'\\u2028'"
    assert Y.ts_str("\x01") == r"'\x01'"
    assert Y.ts_str(None) == "''"
    assert Y.ts_str(10.5) == "'10.5'" and Y.ts_str(True) == "'True'"


def test_raw_templates_and_xpath_quotes_are_passed_unrendered():
    c = case([{"action": "fill", "target": "xpath=//input[@name='mob']", "value": "{{mobile}}"},
              {"action": "fill", "target": "#no", "value": "{ctx.billNo+1}"},
              {"action": "fill", "target": "#d", "value": "{today-3}"}])
    text, _ = body(c)
    assert "await app.fill('xpath=//input[@name=\\'mob\\']', '{{mobile}}');" in text
    assert "'{ctx.billNo+1}'" in text and "'{today-3}'" in text


def test_numbers_become_strings_and_sleep_a_number():
    c = case([{"action": "fill", "target": "#q", "value": 2}, {"action": "sleep", "value": "1.5"},
              {"action": "sleep", "value": 3}])
    text, _ = body(c)
    assert "await app.fill('#q', '2');" in text
    assert "await app.sleep(1.5);" in text and "await app.sleep(3);" in text


# ---------------------------------------------------------------- flags -> options

def test_flags_become_options():
    c = case([{"action": "click", "target": "#b", "optional": True, "inside_modal": True},
              {"action": "press", "value": "Enter", "if_text": "Select Party", "unless_text": "x"},
              {"action": "wait_text", "value": "Saved", "timeout_ms": 30000},
              {"action": "click_text", "value": "Yes", "exact": False, "nth": 1},
              {"action": "fill", "target": "#d", "value": "01-11-2026", "fixed_date": True, "save_as": "d"},
              {"action": "click", "target": "#s", "again": True},
              {"action": "press", "target": "#t", "value": "Enter"},
              {"action": "read_value", "target": "#no", "save_as": "billNo"},
              {"action": "use_company", "value": "QA Co", "no_baseline": True}])
    text, _ = body(c)
    assert "await app.click('#b', { optional: true, insideModal: true });" in text
    assert "await app.press('Enter', { ifText: 'Select Party', unlessText: 'x' });" in text
    assert "await app.waitText('Saved', { timeoutMs: 30000 });" in text
    assert "await app.clickText('Yes', { exact: false, nth: 1 });" in text
    assert "await app.fill('#d', '01-11-2026', { saveAs: 'd', fixedDate: true });" in text
    assert "await app.click('#s', { again: true });" in text
    assert "await app.press('Enter', { target: '#t' });" in text
    assert "await app.readValue('#no', 'billNo');" in text
    assert "await app.useCompany('QA Co', { noBaseline: true });" in text


def test_note_is_a_comment_and_passed_when_the_runner_reads_it():
    c = case([{"action": "press", "value": "Enter", "note": "Date -> opens Select Party"},
              {"action": "click", "target": "#x", "note": "Just a click\nsecond line"}])
    text, _ = body(c)
    assert "  // Date -> opens Select Party\n  await app.press('Enter', { note: 'Date -> opens Select Party' });" in text
    assert "  // Just a click\n  // second line\n  await app.click('#x');" in text


def test_assert_same_split_and_window_marking():
    c = case([{"action": "assert_same", "value": "{ctx.a} = {ctx.b}"},
              {"action": "click", "target": "#txtptname1"},
              {"action": "fill", "target": "#newPatientMobile", "value": "9"},
              {"action": "click", "target": "role=button:F10 Save"}])
    text, _ = body(c)
    assert "await app.assertSame('{ctx.a}', '{ctx.b}');" in text
    assert "await app.fill('#newPatientMobile', '9', { window: 'Create Patient' });" in text
    assert "await app.click('role=button:F10 Save', { window: 'Create Patient' });" in text


def test_unknown_key_is_a_todo():
    c = case([{"action": "fill", "target": "#a", "value": "b", "unique per run": None}])
    text, em = body(c)
    assert "// TODO(key:unique per run)" in text
    assert em.todos[0]["kind"] == "key:unique per run"


# ---------------------------------------------------------------- cleanup blocks

def test_consecutive_always_steps_share_one_cleanup_block():
    c = case([{"action": "use_company", "value": "QA Co"},
              {"action": "press", "value": "F10"},
              {"action": "press", "value": "Escape", "always": True, "note": "leave"},
              {"action": "close_form", "always": True, "optional": True},
              {"action": "wait_text", "value": "x"},
              {"action": "set_setting", "value": "A = B", "always": True}])
    text, _ = body(c)
    assert ("  await app.cleanup(async () => {\n    // leave\n    await app.press('Escape');\n"
            "    await app.closeForm({ optional: true });\n  });\n  await app.waitText('x');\n"
            "  await app.cleanup(async () => {\n    await app.setSetting('A = B');\n  });\n") in text
    assert text.count("app.cleanup(") == 2


# ---------------------------------------------------------------- name, header, meta

def test_step_format_name_and_tags():
    c = case([{"action": "use_company", "value": "QA GST Billing General"},
              {"action": "open_screen", "target": "sale_bill"},
              {"action": "fill", "target": "#item", "value": "QA_Item_GST12"},
              {"action": "save_form"}])
    text, _ = body(c)
    m = re.search(r"^test\('(.*?)', \{ tag: \['@TC_X_001', '@p1', '@sales'\] \}, async \(\{ app \}\) => \{$", text, re.M)
    assert m, text
    assert m.group(1) == ("Sale bill saves → in QA GST Billing General → open Sale Bill → "
                          "pick QA_Item_GST12 → save → Bill is saved")


def test_arrow_title_kept_and_name_capped():
    c = case([{"action": "save_form"}], title="Rate G → Open Item → Validate")
    assert Y.step_name(c, c.steps) == "Rate G → Open Item → Validate"
    long = case([{"action": "use_company", "value": "Q" * 40}] + [{"action": "open_screen", "target": f"s{i}" * 10}
                                                                   for i in range(10)], title="T" * 150,
                expected=["E" * 150])
    assert len(Y.step_name(long, long.steps)) <= Y.MAX_NAME


def test_header_and_meta():
    c = case([{"action": "press", "value": "F10"}], verification={"date": "2026-11-20"},
             preconditions=["Data: QA_Item"], expected=["Saved", "Listed"])
    text, _ = body(c)
    assert text.startswith("// TC_X_001: Sale bill saves\n// Source YAML: test-cases/library/sales.yaml")
    assert "// Preconditions:\n//   - Data: QA_Item\n" in text
    assert "// Expected:\n//   - Saved\n//   - Listed\n" in text
    assert "import { test, expect } from '../../lib/fixtures';" in text
    assert "app.meta({ id: 'TC_X_001', verifiedOn: '2026-11-20', createsData: true });" in text


# ---------------------------------------------------------------- prepare_steps applied (no date rebasing)

def test_prepare_steps_applied_but_dates_not_rebased():
    c = case([{"action": "use_company", "value": "QA Co"},
              {"action": "assert_setting", "value": "Ask Party = Ask"},
              {"action": "open_screen", "target": "sale_bill"},
              {"action": "assert_setting", "value": "Later = Yes"},
              {"action": "fill", "target": "#d", "value": "19-11-2026"}],
             preconditions=["Setting: Calculation Type in Sale = Exclusive"],
             verification={"date": "2026-11-18"})
    text, em = body(c)
    assert "await app.useCompany('QA Co', { preconds: ['Calculation Type in Sale = Exclusive'] });" in text
    assert "// Precondition: Calculation Type in Sale = Exclusive" in text
    assert "await app.ensureSetting('Calculation Type in Sale = Exclusive');" in text
    assert "await app.ensureSetting('Ask Party = Ask');" in text          # before the first opening step
    assert "await app.assertSetting('Later = Yes');" in text             # after it: stays a check
    assert "'19-11-2026'" in text                                         # the library rebases at run time
    assert any(t["kind"] == "flag:optional_env" for t in em.todos)
    text2, em2 = body(c, env=True)
    assert "await app.ensureSetting('Calculation Type in Sale = Exclusive', { optionalEnv: true });" in text2
    assert not em2.todos


# ---------------------------------------------------------------- edit protection

def test_regenerate_overwrites_untouched_but_not_edited(tmp_path):
    c = case([{"action": "press", "value": "F10"}])
    rep = Y.convert([c], tmp_path, optional_env_supported=False)
    f = tmp_path / "sales" / "TC_X_001.spec.ts"
    assert rep["generated"] and f.exists() and not Y.edited(f)
    rep = Y.convert([c], tmp_path, optional_env_supported=False)
    assert rep["unchanged"] and not rep["generated"]
    c2 = case([{"action": "press", "value": "F9"}])
    rep = Y.convert([c2], tmp_path, optional_env_supported=False)          # YAML changed, spec untouched
    assert rep["generated"] and "press('F9')" in f.read_text(encoding="utf-8")
    f.write_text(f.read_text(encoding="utf-8").replace("press('F9')", "press('F8')"), encoding="utf-8")
    assert Y.edited(f)
    rep = Y.convert([c], tmp_path, optional_env_supported=False)
    assert rep["skipped_edited"] and "press('F8')" in f.read_text(encoding="utf-8")
    f.write_text("// hand written\n", encoding="utf-8")                   # no hash at all: also left alone
    assert Y.convert([c], tmp_path, optional_env_supported=False)["skipped_edited"]


def test_crlf_checkout_is_not_an_edit(tmp_path):
    c = case([{"action": "press", "value": "F10"}])
    Y.convert([c], tmp_path, optional_env_supported=False)
    f = tmp_path / "sales" / "TC_X_001.spec.ts"
    f.write_bytes(f.read_bytes().replace(b"\n", b"\r\n"))
    assert not Y.edited(f)


def test_drafts_get_no_spec(tmp_path):
    c = case([], draft=True)
    rep = Y.convert([c], tmp_path)
    assert rep["drafts"] == [{"id": "TC_X_001", "source": "test-cases/library/sales.yaml", "draft": True}]
    assert not list(tmp_path.rglob("*.spec.ts"))
