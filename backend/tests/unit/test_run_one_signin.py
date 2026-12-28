"""A run of several tests in the same company signs in once (one player call); each test is still saved on its own,
as it ends. Players that cannot report per test still run one test at a time."""
from __future__ import annotations

import threading
import time

import pytest

from ui_studio import executor, state, tests as studio_tests


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setattr(state, "DB", tmp_path / "studio.db")
    monkeypatch.setattr(state, "SETTINGS", tmp_path / "studio_settings.json")
    yield


def _cases(monkeypatch, companies):
    cases = [{"id": f"TC_{i}", "display_id": f"TC_{i}", "name": f"case {i}", "module": "Sale", "author": "a",
              "steps": [{"action": "use_company", "value": co}, {"action": "note", "value": "x"}],
              "destructive": False} for i, co in enumerate(companies)]
    monkeypatch.setattr(studio_tests, "load_cases", lambda ids: cases)
    return cases


def _job(rid, tmp_path):
    executor.JOBS[rid] = {"id": rid, "kind": "run", "state": "queued", "title": "Queued", "total": 0, "done": 0,
                          "steps": [], "current": None, "results": [], "seconds": 0, "who": "qa", "ids": ["a"],
                          "opts": {}, "dir": str(tmp_path), "log": "", "_owner": None, "created": time.time(),
                          "_stop": threading.Event()}


def test_groups_follow_the_company_and_the_size_limit(monkeypatch):
    monkeypatch.setattr(executor, "GROUP_MAX", 2)
    cases = [{"steps": [{"action": "use_company", "value": co}]} for co in ["A", "A", "A", "B", "A"]]
    assert executor._groups(cases) == [[0, 1], [2], [3], [4]]


def test_same_company_tests_share_one_player_call_and_are_saved_one_by_one(monkeypatch, tmp_path):
    _cases(monkeypatch, ["QA Chemist", "QA Chemist", "QA Garment"])
    calls, done_seen = [], []

    def play(cases, opts, on_step, on_log, stop=None, on_case=None):
        calls.append([c["id"] for c in cases])
        assert len(opts["case_dirs"]) == len(cases)
        out = []
        for ci, c in enumerate(cases):
            on_step(ci, 0, "ok", 0.1, None)
            on_step(ci, 1, "ok", 0.1, None)
            r = {"id": c["id"], "outcome": "passed", "error": None, "failed_step": -1, "seconds": 1, "shots": []}
            out.append(r)
            on_case(ci, r)
            done_seen.append(executor.JOBS["R-g1"]["done"])     # saved at once, not at the end
        return out
    _job("R-g1", tmp_path)
    executor._run_thread("R-g1", play)
    job = executor.JOBS.pop("R-g1")
    assert calls == [["TC_0", "TC_1"], ["TC_2"]]
    assert done_seen == [1, 2, 3]
    assert [r["test"] for r in job["results"]] == ["TC_0", "TC_1", "TC_2"]
    assert all(r["result"] == "Pass" and r["passed"] == 2 for r in job["results"])


def test_a_player_without_per_test_results_runs_one_test_at_a_time(monkeypatch, tmp_path):
    _cases(monkeypatch, ["QA Chemist", "QA Chemist"])
    calls = []

    def play(cases, opts, on_step, on_log, stop=None):
        calls.append([c["id"] for c in cases])
        assert "case_dirs" not in opts
        return [{"outcome": "failed", "error": "x", "failed_step": 1, "shots": []}]
    _job("R-g2", tmp_path)
    executor._run_thread("R-g2", play)
    job = executor.JOBS.pop("R-g2")
    assert calls == [["TC_0"], ["TC_1"]]
    assert [r["result"] for r in job["results"]] == ["Fail", "Fail"]


def test_stop_on_first_failure_ends_the_group(monkeypatch, tmp_path):
    _cases(monkeypatch, ["QA Chemist", "QA Chemist", "QA Chemist"])

    def play(cases, opts, on_step, on_log, stop=None, on_case=None):
        r = {"outcome": "failed", "error": "x", "failed_step": 0, "shots": [], "seconds": 1}
        on_case(0, r)
        return [r]                                     # the player stopped after the first failure
    _job("R-g3", tmp_path)
    executor.JOBS["R-g3"]["opts"] = {"stop_first": True}
    executor._run_thread("R-g3", play)
    job = executor.JOBS.pop("R-g3")
    assert [r["test"] for r in job["results"]] == ["TC_0"]
    # 27-Dec-2026 QA pass: the tests that never started are named, not silently left out
    assert [x["id"] for x in job["not_run"]] == ["TC_1", "TC_2"]
    assert "stopped at the first failure" in job["title"] and "2 tests not run" in job["title"]
    assert "Not run (Stop at first failure" in job["log"]


def test_a_stopped_run_names_the_tests_not_run(monkeypatch, tmp_path):
    _cases(monkeypatch, ["QA Chemist", "QA Garment", "QA Grocery"])

    def play(cases, opts, on_step, on_log, stop=None, on_case=None):
        r = {"outcome": "passed", "error": None, "failed_step": -1, "shots": [], "seconds": 1}
        on_case(0, r)
        executor.JOBS["R-g4"]["_stop"].set()            # the QA pressed Stop while the first test ended
        return [r]
    _job("R-g4", tmp_path)
    executor._run_thread("R-g4", play)
    job = executor.JOBS.pop("R-g4")
    assert job["state"] == "stopped" and "2 tests not run" in job["title"]
    assert [x["id"] for x in job["not_run"]] == ["TC_1", "TC_2"]
    assert "Not run (you stopped the run): TC_1, TC_2" in job["log"]


def test_worker_case_events_reach_the_run(monkeypatch):
    import io
    lines = [executor_line({"ev": "case", "ci": 0, "res": {"outcome": "passed"}}),
             executor_line({"ev": "result", "results": [{"outcome": "passed"}]})]

    class P:
        stdout = io.StringIO("".join(lines))
        returncode = 0

        def wait(self, timeout=None):
            return 0
    got = []
    res = executor._read_worker(P(), "@@STUDIO@@ ", lambda *a: None, lambda m: None, [], lambda ci, r: got.append((ci, r)))
    assert got == [(0, {"outcome": "passed"})] and res == [{"outcome": "passed"}]


def executor_line(ev):
    import json
    return "@@STUDIO@@ " + json.dumps(ev) + "\n"
