"""'Prepare login' (23-Dec-2026): the result is kept per MargBooks login + URL beside the Studio database, and the
catalogue of QA companies only holds names that start with 'QA ' (the only ones the scripts ever create)."""
import json

from config.settings import ROOT
from ui_studio import companies


def test_result_is_kept_per_login_and_url(tmp_path, monkeypatch):
    monkeypatch.setenv("STUDIO_DB", str(tmp_path / "studio.db"))
    a = {"mb_user": "QA.One@x.net", "mb_url": "https://books1.margbooks.com/"}
    b = {"mb_user": "qa.one@x.net", "mb_url": "https://books6.margbooks.com"}
    assert companies.prepared(a) == {}
    companies._save_prepared(a, {"have": ["QA Chemist"], "created": ["QA Grocery"], "at": 1})
    companies._save_prepared(b, {"have": [], "created": [], "blocked": "Upgrade Plan", "at": 2})
    assert companies.prepared(a)["created"] == ["QA Grocery"]
    assert companies.prepared({"mb_user": "qa.one@x.net", "mb_url": "https://books1.margbooks.com"})["at"] == 1   # case / slash
    assert companies.prepared(b)["blocked"] == "Upgrade Plan"
    assert (tmp_path / "prepared_logins.json").is_file()


def test_catalogue_names_are_all_qa_companies():
    w = json.loads((ROOT / "test-scripts" / "lib" / "qa_world.json").read_text(encoding="utf-8"))
    assert len(w["companies"]) == 16
    for name, c in w["companies"].items():
        assert name.startswith("QA "), name
        assert c["comptype"] in (2, 3) and c["bustype"] > 0 and len(c["statecode"]) == 2
        assert c["statecode"] in w["pin"]


def _lv(r):
    return [(i["level"], i["title"]) for i in r["issues"]]


def test_readiness_before_the_first_prepare_says_what_happens_first():
    r = companies.readiness({})
    assert r["state"] == "not_checked"
    assert "creates the QA companies" in r["issues"][0]["text"]
    assert companies.readiness({}, preparing=True)["state"] == "preparing"
    assert companies.readiness(None, has_login=False)["state"] == "blocked"


def test_readiness_ready_when_everything_was_there_or_made():
    r = companies.readiness({"at": 1, "companies": ["QA Chemist"], "want": ["QA Chemist"], "have": ["QA Chemist"],
                             "created": [], "failed": {}, "blocked": ""})
    assert r == {"state": "ready", "issues": []}


def test_readiness_plan_limit_blocks_and_names_the_missing_companies():
    r = companies.readiness({"at": 1, "companies": ["X"], "want": ["QA Chemist", "QA Grocery"], "have": ["QA Chemist"],
                             "created": [], "failed": {}, "blocked": "Upgrade Plan Or Add More GSTIN In Add-On"})
    assert r["state"] == "blocked"
    (lv, title), = _lv(r)
    assert lv == "block" and "Plan limit" in title
    assert "QA Grocery" in r["issues"][0]["text"] and "Upgrade" in r["issues"][0]["fix"]


def test_readiness_trial_banner_branches_and_failures():
    r = companies.readiness({"at": 1, "companies": ["X"], "want": ["QA A1", "QA B1"], "have": [], "created": ["QA A1"],
                             "branches": ["QA A1"], "parent": "Bhawana Gas Aganecy", "limit": "Upgrade Plan",
                             "failed": {"QA B1": "Invalid PAN No."}, "trial": "Your 7-day free trial has expired"})
    assert r["state"] == "attention"
    kinds = _lv(r)
    assert ("warn", "MargBooks plan / trial") in kinds and ("info", "QA companies made as branches") in kinds
    assert ("warn", "QA B1 could not be created") in kinds
    assert "Bhawana Gas Aganecy" in next(i["text"] for i in r["issues"] if i["level"] == "info")


def test_readiness_sign_in_failure_blocks():
    r = companies.readiness({"at": 1, "error": "Login failed: wrong password", "companies": []})
    assert r["state"] == "blocked" and r["issues"][0]["title"] == "Could not sign in to MargBooks"


def test_readiness_says_when_prepare_stopped_by_itself():
    r = companies.readiness({"companies": ["X"], "have": [], "created": [], "failed": {"QA Chemist": "no answer", "QA Grocery": "no answer"},
                             "stopped": "stopped after 2 companies in a row could not be created (last: no answer); not tried: QA Garment",
                             "at": 1, "ok": False, "error": ""})
    assert r["state"] == "attention"
    assert ("warn", "Creating the QA companies stopped by itself") in _lv(r)
