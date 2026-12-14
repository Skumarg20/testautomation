"""Record > prepare skips its sign-in when the Studio's own browser just left this MargBooks login in the chosen
company (a replay passed in it); anything unsure (a failed run, another company, a recording, too old) signs in."""
from __future__ import annotations

import time

import pytest

from ui_studio import executor, server

JOB = {"_owner": {"mb_user": "qa1@margerp.net", "username": "qa1"}}
CASE = {"steps": [{"action": "use_company", "value": "QA GST Garment"}, {"action": "click", "target": "x"}]}


@pytest.fixture(autouse=True)
def clean():
    executor.LAST_CO.clear()
    yield
    executor.LAST_CO.clear()


def test_a_passed_replay_remembers_the_company():
    executor.note_company(JOB, CASE, {"outcome": "passed"})
    assert executor.login_is_in("qa1@margerp.net", "QA GST Garment")
    assert not executor.login_is_in("qa1@margerp.net", "QA GST Chemist")
    assert not executor.login_is_in("other@margerp.net", "QA GST Garment")


def test_a_failed_run_forgets_it():
    executor.note_company(JOB, CASE, {"outcome": "passed"})
    executor.note_company(JOB, CASE, {"outcome": "failed"})
    assert not executor.login_is_in("qa1@margerp.net", "QA GST Garment")


def test_a_run_without_a_company_forgets_it():
    executor.note_company(JOB, CASE, {"outcome": "passed"})
    executor.note_company(JOB, {"steps": [{"action": "click"}]}, {"outcome": "passed"})
    assert not executor.login_is_in("qa1@margerp.net", "QA GST Garment")


def test_it_is_trusted_only_for_a_while():
    executor.LAST_CO["qa1@margerp.net"] = ("QA GST Garment", time.time() - executor.LAST_CO_TTL - 1)
    assert not executor.login_is_in("qa1@margerp.net", "QA GST Garment")


def test_local_mode_has_no_login_to_remember():
    executor.note_company({}, CASE, {"outcome": "passed"})
    assert executor.LAST_CO == {}


def test_prepare_is_skipped_when_the_login_is_already_there(monkeypatch):
    monkeypatch.setattr(server, "get_state", lambda: {"qa_companies": ["QA GST Garment"]})
    monkeypatch.setattr(server.mode, "SERVER", True)
    monkeypatch.setattr(server, "_owner", lambda: dict(JOB["_owner"], mb_password="x"))
    monkeypatch.setattr(executor, "_player", lambda job: pytest.fail("signed in although the login was there"))
    executor.note_company(JOB, CASE, {"outcome": "passed"})
    r = server.record_prepare({"company": "QA GST Garment"})
    assert r["ok"] and r["skipped"]
