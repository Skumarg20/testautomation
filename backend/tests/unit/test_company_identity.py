"""Which company a run or a recording opens, and who waits for whom (2-Jan-2027, Studio issues report sections 2, 3, 8, 9).

- The "one run per company" lock is keyed by (MargBooks server, company ID): QAs on different accounts run at once, two runs
  in the same company wait. ID not known: (server, branch code), else (server, login, name).
- Two companies may share a name; only the branch code is unique. Opening by branch code, never guessing between same names.
- A run (or a company opening) waits while a recording window of the same MargBooks login is open.
- Record's company opening always opens the company and saves the sign-in with it, for the recording browser.
"""
from __future__ import annotations

import json
import threading
import time

import pytest

from config.settings import settings
from framework import qa_company, session_store
from ui_studio import executor, mode, qa_ids, recorder, server


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setenv("STUDIO_DB", str(tmp_path / "studio.db"))
    monkeypatch.delenv("STUDIO_REUSE_SESSION", raising=False)
    monkeypatch.setattr(qa_ids, "CACHE", tmp_path / "qa_company_ids.json")
    monkeypatch.setattr(mode, "MAX_BROWSERS", 5)
    saved = dict(recorder.SESSIONS)
    recorder.SESSIONS.clear()
    yield
    recorder.SESSIONS.clear()
    recorder.SESSIONS.update(saved)
    executor._busy.update(n=0, mb={}, co=set())
    executor._holders.update(mb={}, co={})
    executor._waiting.clear()


PROD, PRE = "https://books5.margbooks.com", "https://pre.margbooks.com"


def _case(name, code=""):
    st = {"action": "use_company", "value": name}
    if code:
        st["branch_code"] = code
    return {"steps": [st]}


# ------------------------------------------------------------------ the lock key and its fallbacks

def test_lock_key_is_server_and_company_id_when_the_id_is_known():
    qa_ids.learn(PROD, "qa1@x", [{"name": "QA GST Chemist", "branch_code": "QAGC", "id": "7145375269391"}])
    qa_ids.learn(PROD, "qa2@x", [{"name": "QA GST Chemist", "branch_code": "QAGC", "id": "8000000000001"}])
    k1, shown = executor.company_lock({"mb_user": "qa1@x", "mb_url": PROD}, _case("QA GST Chemist"))
    k2, _ = executor.company_lock({"mb_user": "qa2@x", "mb_url": PROD}, _case("QA GST Chemist"))
    assert k1 == "books5.margbooks.com|id:7145375269391" and shown == "QA GST Chemist"
    assert k1 != k2                                   # two accounts, two companies of the same name: no waiting
    # the same company (the same ID) seen from another login of the same account: the same key
    qa_ids.learn(PROD, "qa3@x", [{"name": "QA GST Chemist", "branch_code": "QAGC", "id": "7145375269391"}])
    assert executor.company_lock({"mb_user": "qa3@x", "mb_url": PROD}, _case("QA GST Chemist"))[0] == k1


def test_pre_copy_of_prod_with_the_same_ids_is_another_company():
    for url in (PROD, PRE):
        qa_ids.learn(url, "qa1@x", [{"name": "QA Chemist", "branch_code": "", "id": "111"}])
    a = executor.company_lock({"mb_user": "qa1@x", "mb_url": PROD}, _case("QA Chemist"))[0]
    b = executor.company_lock({"mb_user": "qa1@x", "mb_url": PRE}, _case("QA Chemist"))[0]
    assert a != b and a.endswith("|id:111") and b.endswith("|id:111")


def test_lock_key_falls_back_to_branch_code_then_login_and_name():
    o = {"mb_user": "QA1@X", "mb_url": PROD}
    assert executor.company_lock(o, _case("QA Chemist", "QACH02")) == ("books5.margbooks.com|code:qach02",
                                                                     "QA Chemist (branch code QACH02)")
    assert executor.company_lock(o, _case("QA Chemist"))[0] == "books5.margbooks.com|login:qa1@x|name:qa chemist"
    assert executor.company_lock(o, _case("chemist"))[0].endswith("|name:qa chemist")      # a trade word: its company
    assert executor.company_lock(o, {"steps": [{"action": "click"}]}) == ("", "")


def test_settings_login_ids_count_only_for_the_settings_login(monkeypatch):
    qa_ids.CACHE.write_text(json.dumps({"books5.margbooks.com": {"ids": {"QA Chemist": "555"}}}), encoding="utf-8")
    monkeypatch.setattr(settings, "USER", "shared@x", raising=False)
    assert qa_ids.company_id(PROD, "shared@x", "QA Chemist") == "555"
    assert qa_ids.company_id(PROD, "own@x", "QA Chemist") == ""           # another account: another ID


def test_a_name_twice_gives_no_id_without_its_branch_code():
    qa_ids.learn(PROD, "qa1@x", [{"name": "QA Chemist", "branch_code": "QACH01", "id": "1"},
                                 {"name": "QA Chemist", "branch_code": "QACH02", "id": "2"},
                                 {"name": "QA Grocery Primary", "branch_code": "QAGR", "id": "3"}])
    assert qa_ids.company_id(PROD, "qa1@x", "QA Chemist", "qach02") == "2"
    assert qa_ids.company_id(PROD, "qa1@x", "QA Chemist") == ""
    assert qa_ids.company_id(PROD, "qa1@x", "QA Grocery") == "3"          # the list adds "Primary" after the name
    qa_ids.learn_one(PROD, "qa1@x", "QA Garment", "QAGA", "4")            # a run opened it and read its ID
    assert qa_ids.company_id(PROD, "qa1@x", "QA Garment") == "4"
    assert qa_ids.company_id(PROD, "qa1@x", "QA Chemist", "QACH01") == "1"


def test_recorded_script_case_carries_its_branch_code():
    code = "test('t', async ({ page }) => {\n  // studio: company QA Chemist\n  // studio: branch QACH02\n  await x;\n});"
    assert executor.direct_company(code) == "QA Chemist" and executor.direct_branch(code) == "QACH02"
    assert executor.direct_branch("// studio: company QA Chemist") == ""
    case = {"direct_code": code, "company": "QA Chemist", "steps": []}
    assert executor._case_company_parts(case) == ("QA Chemist", "QACH02")
    assert executor._case_company(case) == "qa chemist #qach02"
    # a run in the QA's own company (company_mode): that company by its name, not the recorded branch code
    assert executor._case_company_parts({**case, "company": "My Shop", "_run_company": "My Shop"}) == ("My Shop", "")


# ------------------------------------------------------------------ the queue: accounts apart, one company one run

def _hold(job, case, secs, order, tag):
    with executor._slot(job, case):
        order.append(("in", tag))
        time.sleep(secs)
        order.append(("out", tag))


def test_two_accounts_in_a_same_named_company_run_at_once_the_same_company_waits():
    qa_ids.learn(PROD, "u1", [{"name": "QA GST Chemist", "id": "10"}])
    qa_ids.learn(PROD, "u2", [{"name": "QA GST Chemist", "id": "20"}])
    qa_ids.learn(PROD, "u3", [{"name": "QA GST Chemist", "id": "10"}])     # u3: another login of u1's account
    a = {"_owner": {"mb_user": "u1", "mb_url": PROD, "username": "qa1"}}
    b = {"_owner": {"mb_user": "u2", "mb_url": PROD, "username": "qa2"}}
    c = {"_owner": {"mb_user": "u3", "mb_url": PROD, "username": "qa3"}}
    order: list = []
    co = _case("QA GST Chemist")
    t1 = threading.Thread(target=_hold, args=(a, co, 1.5, order, "a"))
    t1.start()
    time.sleep(0.2)
    t2 = threading.Thread(target=_hold, args=(b, co, 0.1, order, "b"))
    t3 = threading.Thread(target=_hold, args=(c, co, 0.1, order, "c"))
    t2.start()
    t3.start()
    time.sleep(0.4)
    assert ("in", "b") in order                       # another account: runs now
    assert ("in", "c") not in order                   # the same company (the same ID): waits
    assert "QA GST Chemist" in c.get("waiting", "") and c["blocker"]["id"] == a.get("id", "")
    for t in (t1, t2, t3):
        t.join(10)
    assert order.index(("out", "a")) < order.index(("in", "c"))
    assert executor._busy["n"] == 0 and not executor._busy["co"] and not executor._holders["co"]


def test_without_a_known_id_different_logins_are_different_accounts():
    a = {"_owner": {"mb_user": "u1", "mb_url": PROD}}
    b = {"_owner": {"mb_user": "u2", "mb_url": PROD}}
    order: list = []
    t1 = threading.Thread(target=_hold, args=(a, _case("QA Grocery"), 0.8, order, "a"))
    t1.start()
    time.sleep(0.2)
    t2 = threading.Thread(target=_hold, args=(b, _case("QA Grocery"), 0.1, order, "b"))
    t2.start()
    time.sleep(0.3)
    assert ("in", "b") in order and ("out", "a") not in order
    for t in (t1, t2):
        t.join(10)


# ------------------------------------------------------------------ a run waits for the same login's recording window

class _Proc:
    def __init__(self):
        self.code = None

    def poll(self):
        return self.code


def test_a_run_waits_while_the_same_logins_recording_window_is_open(monkeypatch):
    proc = _Proc()
    recorder.SESSIONS["r1"] = {"id": "r1", "proc": proc, "stopped": False, "owner": "qa1", "mb_user": "U1",
                               "t0": time.time() - 30, "screen": None}
    run = {"id": "R-1", "kind": "run", "_owner": {"mb_user": "u1", "mb_url": PROD, "username": "qa1"}}
    other_login = {"id": "R-2", "kind": "run", "_owner": {"mb_user": "u9", "mb_url": PROD, "username": "qa9"}}
    monkeypatch.setitem(executor.JOBS, "R-1", run)
    order: list = []
    t1 = threading.Thread(target=_hold, args=(run, _case("QA Chemist"), 0.05, order, "run"))
    t2 = threading.Thread(target=_hold, args=(other_login, _case("QA Chemist"), 0.05, order, "other"))
    t1.start()
    t2.start()
    time.sleep(0.4)
    assert ("in", "other") in order and ("in", "run") not in order
    assert run["waiting"].startswith("your recording window is open with this MargBooks login")
    assert "press Stop on Record" in run["waiting"]
    b = run["blocker"]
    assert b["id"] == "rec:r1" and b["kind"] == "recording" and b["mine"] is True and "recording window" in b["what"]
    # Stop it from the Run screen: the recording window closes and the run starts
    stopped = []

    def fake_stop(sid, *a, **k):
        stopped.append(sid)
        recorder.SESSIONS.pop(sid, None)
        return {"code": "x"}
    monkeypatch.setattr(recorder, "stop", fake_stop)
    r = executor.stop_blocker("R-1", "qa1")
    assert stopped == ["r1"] and r["stopped"] == b["what"]
    t1.join(10)
    t2.join(10)
    assert ("in", "run") in order


def test_a_closed_recording_window_or_another_login_does_not_hold_the_run():
    proc = _Proc()
    recorder.SESSIONS["r2"] = {"id": "r2", "proc": proc, "stopped": False, "owner": "qa1", "mb_user": "u1"}
    assert executor.recording_of("u1")["id"] == "r2"
    assert executor.recording_of("u2") is None
    proc.code = 0                                     # codegen ended (the window was closed)
    assert executor.recording_of("u1") is None
    recorder.SESSIONS["r3"] = {"id": "r3", "proc": _Proc(), "stopped": True, "owner": "qa1", "mb_user": "u1"}
    assert executor.recording_of("u1") is None


def test_a_recording_session_without_its_login_is_mapped_through_the_studio_user(monkeypatch):
    recorder.SESSIONS["r4"] = {"id": "r4", "proc": _Proc(), "stopped": False, "owner": "qa5"}
    monkeypatch.setattr(executor, "_margbooks_login_of", lambda u: "mb5@x" if u == "qa5" else "")
    assert executor.recording_of("MB5@x")["owner"] == "qa5"


def test_the_recording_start_keeps_the_margbooks_login_in_its_session(monkeypatch):
    monkeypatch.setattr(mode, "SERVER", True)
    monkeypatch.setattr(server, "_owner", lambda: {"mb_user": "qa7@mb", "username": "qa7"})
    recorder.SESSIONS["s7"] = {"id": "s7", "proc": _Proc(), "stopped": False, "owner": "qa7"}
    server._keep_recording_login({"session": "s7"})
    assert recorder.SESSIONS["s7"]["mb_user"] == "qa7@mb"
    assert executor.recording_of("qa7@mb")["id"] == "s7"


# ------------------------------------------------------------------ Record: always open, then save the sign-in

class _Ctx:
    def __init__(self, state):
        self.state = state

    def storage_state(self, path):
        open(path, "w", encoding="utf-8").write(json.dumps(self.state))


def test_the_sign_in_is_saved_after_the_company_opened_where_the_recording_loads_it(monkeypatch):
    monkeypatch.setattr(settings, "USER", "qa@x.in", raising=False)
    monkeypatch.setattr(settings, "BASE_URL", "https://books9.margbooks.com", raising=False)
    state = {"cookies": [], "origins": [{"origin": "https://books9.margbooks.com", "localStorage": [
        {"name": "LoggedInUserInfo", "value": json.dumps({"SelectedCompany": {"compname": "QA Chemist"}})},
        {"name": "app-tab-lock", "value": "123"}]}]}
    logs: list = []
    ok = executor._save_session_after(_Ctx(state), [{"outcome": "passed"}], {"save_session_after": True}, None, logs.append)
    assert ok and "recording starts in it" in logs[-1]
    saved = session_store.path_for("qa@x.in", "https://books9.margbooks.com")
    names = [kv["name"] for kv in json.loads(saved.read_text(encoding="utf-8"))["origins"][0]["localStorage"]]
    assert names == ["LoggedInUserInfo"]              # the company is in it; the open tab's lock is not
    # the recording browser (server mode) loads exactly this file: the same login and server
    monkeypatch.setattr(mode, "SERVER", True)
    monkeypatch.setattr(server, "_owner", lambda: {"mb_user": "qa@x.in", "mb_url": "https://books9.margbooks.com/"})
    assert server._signed_in_start({"url": "https://books9.margbooks.com/login"}) == (
        "https://books9.margbooks.com/dashboard", str(saved))


def test_the_sign_in_is_not_saved_when_the_company_did_not_open():
    stop = threading.Event()
    assert not executor._save_session_after(_Ctx({}), [{"outcome": "failed"}], {"save_session_after": True}, None, print)
    assert not executor._save_session_after(_Ctx({}), [{"outcome": "passed"}], {}, None, print)
    stop.set()
    assert not executor._save_session_after(_Ctx({}), [{"outcome": "passed"}], {"save_session_after": True}, stop, print)


def _wait_done(jid, secs=5):
    t = time.time()
    while server.PREP_JOBS[jid]["state"] == "running" and time.time() - t < secs:
        time.sleep(0.05)
    return server.PREP_JOBS[jid]


def _end_prepares(who):
    """Stop this test's company openings and wait until their threads gave their browser slot back."""
    for k in [k for k, v in server.PREP_JOBS.items() if v.get("who") == who]:
        server.PREP_JOBS[k]["_stop"].set()
        _wait_done(k, 10)
        server.PREP_JOBS.pop(k, None)


def test_record_always_opens_the_company_with_its_branch_code_and_asks_for_the_save(monkeypatch):
    monkeypatch.setattr(server, "get_state", lambda: {"qa_companies": ["QA Chemist"]})
    monkeypatch.setattr(mode, "SERVER", True)
    owner = {"mb_user": "qa1@margerp.net", "username": "qa1", "mb_password": "x", "mb_url": PROD}
    monkeypatch.setattr(server, "_owner", lambda: dict(owner))
    seen: list = []

    def fake_player(job):
        def play(cases, opts, on_step, log, stop):
            seen.append((cases[0]["steps"][0], opts))
            return [{"outcome": "passed"}]
        return play
    monkeypatch.setattr(executor, "_player", fake_player)
    # a replay just left this login in the company: it is opened anyway (the memory is stale after a switch by hand)
    executor.note_company({"_owner": owner}, _case("QA Chemist"), {"outcome": "passed"})
    r = server.record_prepare({"company": "QA Chemist", "branch_code": "QACH02"})
    try:
        assert r["job"] and not r.get("skipped") and r["branch_code"] == "QACH02"
        job = _wait_done(r["job"])
        assert job["state"] == "done", job["error"]
        step, opts = seen[0]
        assert step["value"] == "QA Chemist" and step["branch_code"] == "QACH02"
        assert opts["save_session_after"] is True
        st = server.record_prepare_status(r["job"])
        assert st["branch_code"] == "QACH02" and "branch code QACH02" in st["log"]
    finally:
        _end_prepares(owner["mb_user"])
        executor.LAST_CO.clear()


def test_another_branch_of_the_same_name_replaces_the_opening(monkeypatch):
    monkeypatch.setattr(server, "get_state", lambda: {"qa_companies": ["QA Chemist"]})
    release = threading.Event()

    def fake_player(job):
        def play(cases, opts, on_step, log, stop):
            stop.wait(5)
            release.wait(0.1)
            return [{"outcome": "failed", "error": "stopped"}]
        return play
    monkeypatch.setattr(executor, "_player", fake_player)
    try:
        a = server.record_prepare({"company": "QA Chemist", "branch_code": "QACH01"})
        assert server.record_prepare({"company": "QA Chemist", "branch_code": "QACH01"})["job"] == a["job"]   # joined
        b = server.record_prepare({"company": "QA Chemist", "branch_code": "QACH02"})
        assert b["job"] != a["job"] and server.PREP_JOBS[a["job"]]["_stop"].is_set()
    finally:
        _end_prepares("local")


def test_only_a_record_press_closes_this_persons_old_recording_window(monkeypatch):
    monkeypatch.setattr(server, "get_state", lambda: {"qa_companies": ["QA Chemist"]})
    monkeypatch.setattr(mode, "SERVER", True)
    monkeypatch.setattr(server, "on_server_pc", lambda: False)
    monkeypatch.setattr(server.remote_screen, "available", lambda: True)
    monkeypatch.setattr(server, "me", lambda: {"username": "qa1"})
    monkeypatch.setattr(server, "_owner", lambda: {"mb_user": "qa1@mb", "username": "qa1", "mb_url": PROD})
    monkeypatch.setattr(executor, "_player", lambda job: lambda cases, opts, on_step, log, stop: [{"outcome": "passed"}])
    monkeypatch.setattr(recorder, "stop", lambda sid, *a, **k: recorder.SESSIONS.pop(sid, None))
    recorder.SESSIONS["old"] = {"id": "old", "proc": _Proc(), "stopped": False, "owner": "qa1", "screen": "s"}
    recorder.SESSIONS["his"] = {"id": "his", "proc": _Proc(), "stopped": False, "owner": "qa2", "screen": "t"}
    try:
        server.record_prepare({"company": "QA Chemist"})             # a company picked: a recording may go on
        assert "old" in recorder.SESSIONS
        _end_prepares("qa1@mb")
        server.record_prepare({"company": "QA Chemist", "new_recording": True})   # Record pressed
        assert "old" not in recorder.SESSIONS and "his" in recorder.SESSIONS
    finally:
        _end_prepares("qa1@mb")


# ------------------------------------------------------------------ opening by branch code (the company list)

class _Loc:
    def __init__(self, page):
        self.page = page
        self.first = self

    def evaluate(self, js):                           # the grid scrolls: no more rows below
        return False


class _Page:
    """The Organisation List as list_rows reads it (one dict per grid row)."""

    def __init__(self, rows, selected=None):
        self.rows, self.selected = rows, selected or {}
        self.mouse = self

    def evaluate(self, js):
        return self.selected if "SelectedCompany" in js else [dict(r) for r in self.rows]

    def locator(self, sel):
        return _Loc(self)

    def wait_for_timeout(self, ms):
        pass

    def wheel(self, x, y):
        pass


def _row(i, name, code):
    return {"key": str(i), "attr": "row-index", "index": i, "name": name, "code": code, "level": 0, "group": False}


TWO = [_row(0, "QA Chemist", "QACH01"), _row(1, "QA Chemist", "QACH02"), _row(2, "QA Grocery", "QAGR")]


def test_the_row_with_the_branch_code_is_picked_among_same_names():
    row, by_code = qa_company._target_by_code(_Page(TWO), "QA Chemist", "qach02")
    assert by_code and row["key"] == "1"
    assert qa_company._row_cell(row) == '[role=row][row-index="1"] [col-id="compname"]'


def test_a_code_not_in_this_login_opens_the_only_company_of_that_name():
    row, by_code = qa_company._target_by_code(_Page([_row(0, "QA Chemist", "ZZ01")]), "QA Chemist", "QACH02")
    assert not by_code and row["name"] == "QA Chemist"          # recorded in another account: its own copy


def test_same_names_and_no_matching_code_stop_with_the_codes_never_a_guess():
    with pytest.raises(qa_company.CompanyNotOpened) as e:
        qa_company._target_by_code(_Page(TWO), "QA Chemist", "QACH09")
    msg = str(e.value)
    assert "QACH01, QACH02" in msg and "does not guess" in msg and "Record screen" in msg
    no_col = [dict(r, code=None) for r in TWO]
    with pytest.raises(qa_company.CompanyNotOpened) as e:
        qa_company._target_by_code(_Page(no_col), "QA Chemist", "QACH01")
    assert "no Branch Code column" in str(e.value)
    with pytest.raises(qa_company.CompanyNotOpened) as e:
        qa_company._target_by_code(_Page(TWO), "QA Pharma", "QAPH")
    assert "not in the company list" in str(e.value)


def test_a_name_twice_without_a_code_asks_which_branch_code():
    msg = qa_company.same_name_message(2, "QA Chemist", qa_company._codes_of(TWO, "QA Chemist"))
    assert "2 companies in the list are named exactly “QA Chemist” (branch codes QACH01, QACH02)" in msg
    assert "does not guess" in msg and "branch code on the Record screen" in msg


def test_switch_trusts_an_open_company_only_with_the_same_branch_code(monkeypatch):
    opened: list = []
    monkeypatch.setattr(qa_company, "current", lambda page: "QA Chemist")
    monkeypatch.setattr(qa_company, "_open_from_list", lambda page, name, code="": opened.append((name, code)))
    qa_company.switch(_Page(TWO, {"branch_code": "QACH02"}), "QA Chemist", branch_code="QACH02")
    assert opened == []                               # the right branch is open: nothing to do
    qa_company.switch(_Page(TWO, {"branch_code": "QACH01"}), "QA Chemist", branch_code="QACH02")
    assert opened == [("QA Chemist", "QACH02")]       # the same name, another branch: opened from the list
    qa_company.switch(_Page(TWO, {}), "QA Chemist")
    assert len(opened) == 1                           # no code: the open name is enough, as before


def test_list_rows_keeps_same_names_apart():
    rows = qa_company.list_rows(_Page(TWO))
    assert [r["code"] for r in rows if r["name"] == "QA Chemist"] == ["QACH01", "QACH02"]
    assert qa_company.same_code(" qach01 ", "QACH01") and not qa_company.same_code("", "")


# ------------------------------------------------------------------ the company list keeps rows; runs get the code

def test_company_rows_are_cleaned_and_cached_for_the_record_screen():
    from ui_studio import companies
    rows = companies.clean_rows([{"name": " QA  Chemist ", "branch_code": "QACH01", "id": "1", "x": "<b>"},
                                 {"name": "QA Chemist", "branch_code": "QACH02", "parent": "Head Office", "branch": True},
                                 {"name": ""}, "junk"])
    assert rows == [{"name": "QA Chemist", "branch_code": "QACH01", "id": "1"},
                    {"name": "QA Chemist", "branch_code": "QACH02", "parent": "Head Office", "branch": True}]
    owner = {"mb_user": "qa1@x", "mb_url": PROD}
    companies.CACHE[companies._key(owner)] = {"companies": ["QA Chemist"], "rows": rows, "at": time.time()}
    try:
        got = companies.cached(owner)
        assert got["companies"] == ["QA Chemist"] and len(got["rows"]) == 2
    finally:
        companies.CACHE.pop(companies._key(owner), None)


def test_a_recorded_test_runs_in_its_branch(monkeypatch, tmp_path):
    from ui_studio import direct
    monkeypatch.setattr(direct, "RUNS", tmp_path / "runs")
    envs: list = []
    monkeypatch.setattr(direct, "_run_pw", lambda rel, env, out, on_log, stop, on_event=None: envs.append(env) or
                        {"code": 0, "report": {}, "stopped": False, "log": []})
    code = ("import { test, expect } from '@playwright/test';\n\ntest('t', async ({ page }) => {\n"
            "  // studio: company QA Chemist\n  // studio: branch QACH02\n  await page.getByText('Sale').click();\n});")
    case = {"id": "T1", "direct_code": code, "company": "QA Chemist", "steps": []}
    direct.play([case], {"dir": str(tmp_path / "o")}, lambda *a: None, lambda m: None, None, None, None, PROD)
    assert envs[-1]["STUDIO_COMPANY"] == "QA Chemist" and envs[-1]["STUDIO_BRANCH_CODE"] == "QACH02"
    # an old test with only a name: by name, as before
    direct.play([{**case, "direct_code": code.replace("  // studio: branch QACH02\n", "")}], {"dir": str(tmp_path / "p")},
                lambda *a: None, lambda m: None, None, None, None, PROD)
    assert envs[-1]["STUDIO_BRANCH_CODE"] == ""
