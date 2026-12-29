"""Record's company opening (prepare): the contracts that kept the Record screen stuck on prod, 29-Dec-2026.

1. A failed opening answers its status call with HTTP 200 + state "failed" + the reason in "error" (the page reads it
   as data; frontend/web/tests/api-contract.mjs checks the page side).
2. Opening a company never empties the company-list search with fill(""): Playwright presses the Delete key for an
   empty fill, and the Organisation List opens "Delete Your Organisation?" for its selected row.
3. A stopped worker is ended together with the browser it started (its own process group), so the job cannot hang
   on an output pipe the browser keeps open.
4. A new Record press replaces an older opening of the same login instead of waiting behind it.
"""
import os
import re
import subprocess
import sys
import threading
import time
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[2]


def _fake_job(server, jid, company, state="running", error="", who="qa@x"):
    job = {"id": jid, "kind": "prepare", "_owner": None, "title": f"Open {company}", "_stop": threading.Event(),
           "dir": "", "who": who, "company": company, "state": state, "log": "Signing in...\n", "error": error,
           "t0": time.time() - 30}
    server.PREP_JOBS[jid] = job
    return job


def test_failed_opening_status_is_data_with_state_and_reason():
    from ui_studio import server
    _fake_job(server, "ptest1", "QA Chemist", state="failed",
              error="MargBooks could not open “QA Chemist” for your login: it is not in the company list")
    try:
        d = server.record_prepare_status("ptest1")
    finally:
        server.PREP_JOBS.pop("ptest1", None)
    assert d["state"] == "failed"
    assert "not in the company list" in d["error"]
    assert d["seconds"] >= 29 and d["limit"] == server.PREPARE_LIMIT


def test_company_opener_never_empties_the_search_with_fill():
    src = (BACKEND / "framework" / "qa_company.py").read_text(encoding="utf-8")
    code = "\n".join(ln.split("#", 1)[0] for ln in src.splitlines())     # comments may name the trap
    assert not re.search(r"""\.fill\(\s*(""|'')\s*\)""", code), "fill('') presses Delete on the company list"


def test_company_opener_answers_a_delete_window_with_no():
    from framework import qa_company
    assert hasattr(qa_company, "_no_delete_dialog")
    src = (BACKEND / "framework" / "qa_company.py").read_text(encoding="utf-8")
    assert src.count("_no_delete_dialog(page)") >= 3      # before scrolling, when not found, while waiting to open


@pytest.mark.skipif(os.name != "posix", reason="process groups: Linux (the Studio server)")
def test_end_tree_ends_the_worker_and_its_children():
    from ui_studio import executor
    child = "import subprocess,time; subprocess.Popen(['sleep','60']); print('up', flush=True); time.sleep(60)"
    p = subprocess.Popen([sys.executable, "-c", child], stdout=subprocess.PIPE, text=True, start_new_session=True)
    assert p.stdout.readline().strip() == "up"
    t = time.time()
    executor._end_tree(p)
    assert p.stdout.read() == ""            # EOF: nothing holds the pipe any more
    assert time.time() - t < 5


def test_worker_starts_in_its_own_process_group():
    src = (BACKEND / "ui_studio" / "executor.py").read_text(encoding="utf-8")
    assert '"start_new_session": True' in src and "_end_tree(proc)" in src


def test_new_record_press_replaces_an_older_opening_of_the_same_login(monkeypatch):
    from ui_studio import server, executor
    old = _fake_job(server, "ptest2", "QA Chemist", who="local")
    monkeypatch.setattr(server, "get_state", lambda: {"qa_companies": ["QA Chemist", "QA Grocery"]})
    def fake_play(job):                       # a browser that keeps opening until it is stopped, like a real one
        def play(cases, opts, on_step, log, stop):
            stop.wait(10)
            return [{"outcome": "failed", "error": "stopped"}]
        return play
    monkeypatch.setattr(executor, "_player", fake_play)
    try:
        r = server.record_prepare({"company": "QA Grocery"})
        assert old["_stop"].is_set(), "the older opening of the same login must be stopped"
        assert "replaced" in old.get("_why", "")
        assert r["job"] != "ptest2"
        # the same company again while it is opening: join it, no second job
        again = server.record_prepare({"company": "QA Grocery"})
        assert again["job"] == r["job"]
    finally:
        for k in [k for k, v in server.PREP_JOBS.items() if v.get("who") == "local"]:
            j = server.PREP_JOBS.pop(k)
            j["_stop"].set()
