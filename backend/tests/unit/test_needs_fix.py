"""Record > Replay failed > "Save as failed – fix later": the test is kept with the tag Needs fix and why it failed,
anyone may fix it, and a save after a passing replay clears it. No browser and no network."""
from __future__ import annotations

import threading
from http.server import ThreadingHTTPServer

import pytest

from ui_studio import accounts, memory, mode, script, server, state, tests as studio_tests

from tests.unit.test_studio_server_mode import _call, _client

LINES = ["Log in", "create sale bill", 'verify "Bill saved"']
FAIL = {"step": "await page.getByRole('gridcell', { name: 'Online Store' }).click();",
        "error": "Timeout 20000ms exceeded", "plain": "“Online Store” was not in the list on the screen.",
        "job": "r123", "by": "QA One", "company": "QA GST Chemist"}


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    from ui_studio import store
    monkeypatch.setattr(state, "DB", tmp_path / "studio.db")
    monkeypatch.setattr(state, "SETTINGS", tmp_path / "studio_settings.json")
    monkeypatch.setattr(memory, "ALIASES_FILE", tmp_path / "aliases.json")
    memory._cache["stamp"] = None
    state.save_settings({"out_dir": str(tmp_path / "specs")})
    monkeypatch.setattr(store, "SAVED", tmp_path / "saved")
    (tmp_path / "saved").mkdir()
    monkeypatch.setattr(store, "list_all", lambda: __import__("framework.case_loader", fromlist=["x"]).load_all(tmp_path / "saved"))
    accounts._fails.clear()
    studio_tests.invalidate_list()
    yield
    memory._cache["stamp"] = None


def _code():
    return script.generate("Chemist bill", "Sale", "QA One", LINES)["code"]


def _listed(tid):
    studio_tests.invalidate_list()
    return next(t for t in studio_tests.list_tests() if t["id"] == tid)


def test_saved_as_failed_keeps_the_failure_and_is_tagged():
    r = studio_tests.save(_code(), "Chemist bill", "Sale", "High", "bill", "QA One", "record", needs_fix=FAIL)
    assert r["needs_fix"]
    assert _listed(r["id"])["needsFix"]
    d = studio_tests.case_detail(r["id"])
    assert d["needs_fix"]["step"] == FAIL["step"] and d["needs_fix"]["company"] == "QA GST Chemist"
    assert d["needs_fix"]["by"] == "QA One" and d["needs_fix"]["at"]
    assert "Chemist bill" in d["fix_code"] and d["description"] == "bill"   # the script comes back to fix it


def test_a_save_after_a_passing_replay_clears_needs_fix():
    a = studio_tests.save(_code(), "Chemist bill", "Sale", "High", "bill", "QA One", "record", needs_fix=FAIL)
    b = studio_tests.save(_code(), "Chemist bill", "Sale", "High", "bill", "Dev", "record", tid=a["id"])
    assert b["id"] == a["id"] and not b["needs_fix"]
    assert studio_tests.needs_fix_of(a["id"]) is None
    assert not _listed(a["id"])["needsFix"]
    assert studio_tests.case_detail(a["id"])["needs_fix"] is None


def test_a_normal_save_is_not_needs_fix():
    r = studio_tests.save(_code(), "Chemist bill", "Sale", "High", "", "QA One", "record")
    assert not r["needs_fix"] and not _listed(r["id"])["needsFix"]
    assert studio_tests.case_detail(r["id"])["fix_code"] is None


def test_a_password_in_the_failure_text_is_hidden():
    bad = dict(FAIL, error="login failed for Secret-Pass-99 at books6")
    r = studio_tests.save(_code(), "Chemist bill", "Sale", "High", "", "QA One", "record", needs_fix=bad,
                          extra_secrets=["Secret-Pass-99"])
    assert "Secret-Pass-99" not in studio_tests.needs_fix_of(r["id"])["error"]


# ---------------------------------------------------------------- team mode: who may fix it

@pytest.fixture
def srv(monkeypatch):
    monkeypatch.setattr(mode, "SERVER", True)
    monkeypatch.setattr(mode, "SECURE_COOKIE", False)
    s = ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    accounts.create_user("qa1@qa.test", "password123", "qa", "QA One")
    accounts.create_user("dev@qa.test", "password123", "qa", "Dev One")
    yield f"http://127.0.0.1:{s.server_address[1]}"
    s.shutdown()


def _login(base, user):
    op = _client()
    assert _call(op, base, "/api/auth/login", {"username": user, "password": "password123"})[0] == 200
    return op


def _save(op, base, **extra):
    body = {"code": _code(), "name": "Chemist bill", "module": "Sale", "priority": "High", "description": "",
            "source": "record", **extra}
    return _call(op, base, "/api/save", body)


def test_another_person_may_fix_a_needs_fix_test_but_not_a_normal_one(srv):
    qa, dev = _login(srv, "qa1@qa.test"), _login(srv, "dev@qa.test")
    code, failed, _ = _save(qa, srv, needs_fix={k: v for k, v in FAIL.items() if k != "by"})
    assert code == 200 and failed["needs_fix"]
    assert studio_tests.needs_fix_of(failed["id"])["by"] == "QA One"          # the logged-in user, not the body
    code, fixed, _ = _save(dev, srv, id=failed["id"])
    assert code == 200 and fixed["id"] == failed["id"] and not fixed["needs_fix"]
    assert fixed["author"] == "QA One"                                        # the test stays the QA's
    code, d, _ = _save(dev, srv, id=failed["id"])                             # fixed now: back to owner-only
    assert code == 403 and "Only QA One" in d["error"]


def test_needs_fix_must_be_an_object(srv):
    qa = _login(srv, "qa1@qa.test")
    code, d, _ = _save(qa, srv, needs_fix="broken")
    assert code == 400 and "needs_fix" in d["error"]
