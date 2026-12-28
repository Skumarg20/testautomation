"""A run keeps the company it really ran in (27-Dec-2026 QA pass): Reports > a run in "All tests in my company"
did not say which company it ran in. Also: the Reports drawer offers the whole run's report (web page + Excel)."""
from __future__ import annotations

import sqlite3

import pytest

from ui_studio import executor, runreport, state, tests


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "DB", tmp_path / "studio.db")
    monkeypatch.setattr(state, "SETTINGS", tmp_path / "studio_settings.json")
    monkeypatch.setattr(executor, "RUNS_DIR", tmp_path / "studio")
    yield


def _save(tmp_path, case, meta=True):
    d = tmp_path / "studio" / "run_R-c0ffee"
    (d / case["id"]).mkdir(parents=True, exist_ok=True)
    job = {"id": "R-c0ffee", "dir": str(d), "_owner": {"username": "qa@example.test"}, "state": "done", "total": 1,
           "done": 1}
    case = {"display_id": case["id"], "name": "A case", "module": "Sale", "author": "qa", "steps": [{}], **case}
    rec = executor._save_run(job, case, {"outcome": "passed", "seconds": 3}, [{"text": "step", "status": "ok"}], 1)
    if meta:
        runreport.save_meta(job)
    return rec


def test_own_company_run_keeps_the_company_and_shows_it(tmp_path):
    rec = _save(tmp_path, {"id": "MC_001", "pw_spec": "x.spec.ts", "company": "QA Billing General",
                           "_run_company": "QA Billing General", "_company_map": {"QA Chemist": "QA Billing General"}})
    assert rec["company"] == "QA Billing General"
    d = tests.run_detail(rec["run_id"])
    assert d["run"]["company"] == "QA Billing General" and d["run"]["ownCompany"] is True
    assert "QA Billing General" in tests.report_html(rec["run_id"]) and "own company" in tests.report_html(rec["run_id"])
    assert tests._run_env(tests._run_row(rec["run_id"]))["Company"].startswith("QA Billing General (the QA's own")


def test_second_company_is_kept_too():
    co, own = executor.ran_in({"_run_company": "QA Mine", "_company_map": {"QA Chemist": "QA Mine", "QA Garment": "QA Two"}})
    assert (co, own) == ("QA Mine + QA Two", True)


def test_default_run_keeps_the_qa_company_of_its_steps(tmp_path):
    rec = _save(tmp_path, {"id": "TC_STEP", "steps": [{"action": "use_company", "value": "QA Grocery"}, {}]})
    d = tests.run_detail(rec["run_id"])
    assert d["run"]["company"] == "QA Grocery" and d["run"]["ownCompany"] is False


def test_no_company_picked_stays_empty():
    assert executor.ran_in({"id": "X", "steps": [{}]}) == ("", False)


def test_drawer_gets_the_whole_run_id_only_when_its_report_exists(tmp_path):
    rec = _save(tmp_path, {"id": "TC_A", "steps": [{}]})
    assert tests.run_detail(rec["run_id"])["run"]["job"] == "R-c0ffee"
    assert runreport.xlsx("R-c0ffee")[:2] == b"PK"


def test_drawer_without_run_meta_has_no_whole_run_buttons(tmp_path):
    rec = _save(tmp_path, {"id": "TC_B", "steps": [{}]}, meta=False)
    assert tests.run_detail(rec["run_id"])["run"]["job"] == ""


def test_old_database_gets_the_company_columns(tmp_path):
    con = sqlite3.connect(tmp_path / "studio.db")
    con.execute("CREATE TABLE runs(id TEXT PRIMARY KEY, test_id TEXT, name TEXT, module TEXT, author TEXT, at TEXT, "
                "passed INT, total INT, result TEXT, err TEXT, fail_at INT, steps TEXT, dir TEXT, ai_fixes INT, ts REAL)")
    con.execute("INSERT INTO runs(id, test_id, dir) VALUES('R-0001', 'TC-1', '')")
    con.commit()
    con.close()
    with state.db() as c:
        cols = {r[1] for r in c.execute("PRAGMA table_info(runs)")}
        assert {"company", "own_company"} <= cols
        assert c.execute("SELECT company, own_company FROM runs").fetchone()[:] == ("", 0)
