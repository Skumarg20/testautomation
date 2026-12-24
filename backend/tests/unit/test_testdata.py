"""Test data first (24-Dec-2026): the QA records a run's scripts use are found from the spec files, checked once per
MargBooks login + URL + company, and a test that fails on one that could not be made says so."""
import json
import time

from config.settings import ROOT
from ui_studio import testdata


def _case(tmp_path, monkeypatch, body: str, cid: str = "TC_X_001") -> dict:
    d = tmp_path / "test-scripts" / "tests" / "x"
    d.mkdir(parents=True, exist_ok=True)
    (d / f"{cid}.spec.ts").write_text(body, encoding="utf-8")
    monkeypatch.setattr(testdata, "PW", tmp_path / "test-scripts")
    return {"id": cid, "pw_spec": f"test-scripts/tests/x/{cid}.spec.ts", "company": ""}


def test_catalogue_is_qa_data_only():
    c = json.loads((ROOT / "test-scripts" / "lib" / "qa_data.json").read_text(encoding="utf-8"))
    for n in [*c["items"], *c["ledgers"], *c["agencies"]]:
        assert n.startswith("QA_"), n
    for n, s in c["items"].items():
        assert s["tax"].startswith("GST Sale"), n
        assert s["stock"] >= 0
    for n, s in c["ledgers"].items():
        assert s["group"], n
        if s.get("type") == "Registered":
            assert s["state"] in c["states"], n


def test_needs_reads_the_spec_company_and_whole_names(tmp_path, monkeypatch):
    a = _case(tmp_path, monkeypatch, "await app.useCompany('QA GST Billing General');\n"
              "pickParty('QA_Party_Debtor'); item('QA_Item_GST12'); item('QA_Item_GST12_x'); 'QA_Party_Debtor_77'", "TC_A")
    b = _case(tmp_path, monkeypatch, "await app.useCompany(\"QA Chemist\"); x('QA_Supplier_Reg')", "TC_B")
    c = _case(tmp_path, monkeypatch, "await app.useCompany('Head Office'); x('QA_Item_GST5')", "TC_C")
    got = testdata.needs([a, b, c])
    assert got == {"QA GST Billing General": ["QA_Item_GST12", "QA_Party_Debtor"], "QA Chemist": ["QA_Supplier_Reg"]}


def test_todo_skips_what_was_confirmed_for_this_login_only(tmp_path, monkeypatch):
    monkeypatch.setenv("STUDIO_DB", str(tmp_path / "studio.db"))
    a = _case(tmp_path, monkeypatch, "useCompany('QA GST Billing General'); 'QA_Party_Debtor' 'QA_Item_GST12'")
    me = {"mb_user": "qa@x.net", "mb_url": "https://books1.margbooks.com/"}
    other = {"mb_user": "qa2@x.net", "mb_url": "https://books1.margbooks.com/"}
    assert testdata.todo(me, [a]) == {"QA GST Billing General": ["QA_Item_GST12", "QA_Party_Debtor"]}
    testdata.confirm(me, "QA GST Billing General", ["QA_Party_Debtor"])
    assert testdata.todo(me, [a]) == {"QA GST Billing General": ["QA_Item_GST12"]}
    assert testdata.todo(other, [a]) == {"QA GST Billing General": ["QA_Item_GST12", "QA_Party_Debtor"]}
    s = testdata.summary(me, [a])
    assert s["records"] == 1 and s["minutes"] == testdata.MINUTES_PER_RECORD
    # an old confirmation is checked again
    d = json.loads(testdata.state_file().read_text(encoding="utf-8"))
    for v in d.values():
        v["QA GST Billing General"]["QA_Party_Debtor"] = time.time() - (testdata.CONFIRM_DAYS + 1) * 86400
    testdata._write(d)
    assert testdata.todo(me, [a])["QA GST Billing General"] == ["QA_Item_GST12", "QA_Party_Debtor"]
    # switched off
    monkeypatch.setenv("STUDIO_DATA_PREP", "0")
    assert testdata.summary(me, [a])["records"] == 0


def test_failed_test_on_a_record_says_so_and_rechecks_it(tmp_path, monkeypatch):
    monkeypatch.setenv("STUDIO_DB", str(tmp_path / "studio.db"))
    a = _case(tmp_path, monkeypatch, "useCompany('QA GST Billing General'); 'QA_Party_Debtor' 'QA_Bank_1'")
    me = {"mb_user": "qa@x.net", "mb_url": "https://books1.margbooks.com/"}
    testdata.confirm(me, "QA GST Billing General", ["QA_Party_Debtor"])
    job = {"_owner": me, "data": [{"company": "QA GST Billing General", "failed": {"QA_Bank_1": "Account No is mandatory"}}]}
    err = "Step 8 failed: Pick QA_Bank_1"
    assert testdata.explain_failure(job, a, err).startswith("Test data missing: QA_Bank_1 could not be created")
    assert testdata.explain_failure(job, a, "Step 3 failed: something else") == "Step 3 failed: something else"
    testdata.after_failure(job, a, "Step 12 failed: wait_text QA_Party_Debtor")
    assert "QA_Party_Debtor" not in testdata.confirmed(me, "QA GST Billing General")


def test_prepare_for_run_with_nothing_to_do_starts_no_tool(tmp_path, monkeypatch):
    monkeypatch.setenv("STUDIO_DB", str(tmp_path / "studio.db"))
    a = _case(tmp_path, monkeypatch, "useCompany('QA GST Billing General'); nothing here")
    logs = []
    job = {"_owner": None, "dir": str(tmp_path)}
    assert testdata.prepare_for_run(job, [a], logs.append) == []
    assert logs == []


def test_company_of_reads_constants_and_notes(tmp_path, monkeypatch):
    lib = tmp_path / "test-scripts" / "lib"
    lib.mkdir(parents=True)
    (lib / "outstandingSteps.ts").write_text("export const COMPANY = 'QA GST Billing General';", encoding="utf-8")
    (lib / "barcodeSteps.ts").write_text("export const CHEMIST = 'QA Chemist';", encoding="utf-8")
    monkeypatch.setattr(testdata, "PW", tmp_path / "test-scripts")
    monkeypatch.setattr(testdata, "_LIBS", {})
    co = testdata.company_of
    assert co("import * as os from '../../lib/outstandingSteps';\nawait app.useCompany(os.COMPANY);") == "QA GST Billing General"
    assert co("const COMPANY = 'QA Grocery';\nawait app.useCompany(COMPANY);") == "QA Grocery"
    assert co("import * as os from '../../lib/outstandingSteps';\nconst COMPANY = os.COMPANY;\napp.useCompany(COMPANY)") == "QA GST Billing General"
    assert co("import { CHEMIST } from '../../lib/barcodeSteps';\napp.useCompany(CHEMIST)") == "QA Chemist"
    assert co("// Company: QA Garment (sheet)\napp.useCompany(company)") == "QA Garment"
    assert co("for (const company of ['QA Chemist', 'QA Pharma Distribution']) app.useCompany(company)") == "QA Chemist"
    assert co("app.useCompany(x); 'QA BILL'", "QA Automobile") == "QA Automobile"
    # names in comments do not count
    assert testdata.used_in(testdata._code_only("// uses QA_Bank_1\nx('QA_Party_Debtor') /* QA_Item_GST5 */")) == ["QA_Party_Debtor"]
    # '//' inside quotes (an xpath) is not a comment
    code = "await app.click('xpath=//ngb-modal-window//div[normalize-space()=\"QA_Party_Debtor\"]'); // QA_Bank_1\nx(`//a ${'QA_Item_GST5'}`)"
    assert testdata.used_in(testdata._code_only(code)) == ["QA_Item_GST5", "QA_Party_Debtor"]
