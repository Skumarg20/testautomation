"""Studio server operations (2-Jan-2027): which side closed a live screen, App under test only for admins, forgotten
recordings closed on a timer, zombies and screens in /healthz, run-file retention (2 runs per test, bug reports kept,
disk guard), the capacity config, and the run mail's report link (SameSite=Lax cookie, login page with a return path).
No browser, no screen programs, no network: fake screens on local sockets, a temp database and temp folders."""
from __future__ import annotations

import collections
import http.client
import os
import socket
import sqlite3
import struct
import threading
import time
from pathlib import Path

import pytest

from tests.unit.test_remote_record import _Proc, _echo_screen, _frame, _read_frame, _session, _ws
from tests.unit.test_studio_server_mode import _call, _client, isolated, srv  # noqa: F401  (fixtures)
from ui_studio import feedback, mode, recorder, remote_screen, retention, server, state

DAY = 86400


def _login(base, user):
    op = _client()
    code, _, hdr = _call(op, base, "/api/auth/login", {"username": user, "password": "password123"})
    assert code == 200
    return op, hdr.get("Set-Cookie", "")


# ================================================================ C3: App under test is the admin's

def _env():
    return {"name": "e", "app_url": "https://mb.example", "login_url": "https://accounts.mb.example/signin",
            "user": "shared@mb", "password": "s3cret", "company": "QA Chemist", "allow_writes": True}


@pytest.fixture
def saved(monkeypatch):
    from ui_studio import envs
    state.save_settings({"trade_mode": "FMCG", "test_company": True})
    out: list = []
    monkeypatch.setattr(envs, "apply_active", _env)
    monkeypatch.setattr(envs, "upsert", lambda e: out.append(dict(e)))
    real = state.save_settings
    monkeypatch.setattr(state, "save_settings", lambda s: out.append({"settings": dict(s)}) or real(s))
    return out


@pytest.mark.parametrize("change", [{"url": "https://books9.margbooks.com"}, {"company": "Other Co"},
                                    {"trade_mode": "Garment"}, {"allow_writes": False}, {"test_company": False}])
def test_a_qa_cannot_change_app_under_test(srv, saved, change):
    base, _ = srv
    qa, _ = _login(base, "qa1@qa.test")
    code, d, _ = _call(qa, base, "/api/settings", {**change, "ai_mode": "never"})
    assert code == 403 and "App under test" in d["error"]
    assert saved == []                                   # nothing written, not even the AI setting
    assert state.load_settings()["ai_mode"] == "local_first"


def test_a_qa_still_saves_the_bulk_recorder_and_ai_settings(srv, saved, tmp_path):
    base, _ = srv
    qa, _ = _login(base, "qa1@qa.test")
    body = {"bulk": {"party": False, "item": True, "batch": True, "qty": False, "shot": True},
            "codegen_cmd": "npx playwright codegen", "out_dir": str(tmp_path / "rec"), "ai_mode": "never",
            "token_limit": 5000, "fix_attempts": 1}
    code, d, _ = _call(qa, base, "/api/settings", body)
    assert code == 200, d
    env = saved[0]
    assert env["app_url"] == "https://mb.example" and env["company"] == "QA Chemist" and env["allow_writes"] is True
    assert env["login_url"] == "https://accounts.mb.example/signin"      # kept, not reset to URL + /login
    assert env["user"] == "shared@mb" and env["password"] == ""           # empty = the stored password stays
    assert saved[1] == {"settings": body}
    s = state.load_settings()
    assert s["ai_mode"] == "never" and s["trade_mode"] == "FMCG" and s["test_company"] is True


def test_an_older_page_sending_the_unchanged_values_is_accepted(srv, saved):
    base, _ = srv
    qa, _ = _login(base, "qa1@qa.test")
    body = {"url": "https://mb.example/", "login_url": "https://mb.example/login", "user": "shared@mb",
            "company": " QA Chemist ", "trade_mode": "FMCG", "allow_writes": True, "test_company": True,
            "ai_mode": "always", "web_dir": "/etc"}
    code, d, _ = _call(qa, base, "/api/settings", body)
    assert code == 200, d
    assert saved[0]["login_url"] == "https://accounts.mb.example/signin" and saved[0]["company"] == "QA Chemist"
    assert saved[1] == {"settings": {"ai_mode": "always"}}               # App under test and code folders dropped
    assert state.load_settings()["web_dir"] == ""
    assert _call(qa, base, "/api/settings", {**body, "password": "new"})[0] == 403   # the shared login: as before


def test_the_admin_still_changes_app_under_test(srv, saved):
    base, _ = srv
    ad, _ = _login(base, "boss@qa.test")
    body = {"url": "https://books9.margbooks.com/", "company": "Other Co", "trade_mode": "Garment",
            "allow_writes": False, "test_company": False, "ai_mode": "never"}
    code, d, _ = _call(ad, base, "/api/settings", body)
    assert code == 200, d
    env = saved[0]
    assert env["app_url"] == "https://books9.margbooks.com" and env["login_url"] == "https://books9.margbooks.com/login"
    assert env["company"] == "Other Co" and env["allow_writes"] is False
    s = state.load_settings()
    assert s["trade_mode"] == "Garment" and s["test_company"] is False and s["ai_mode"] == "never"


# ================================================================ C1: which side closed a live screen

def _one_shot_screen(reset: bool):
    """A fake VNC server that says hello and then closes (reset=False) or resets (reset=True) the connection."""
    ls = socket.socket()
    ls.bind(("127.0.0.1", 0))
    ls.listen(2)

    def serve():
        try:
            c, _ = ls.accept()
        except OSError:
            return
        c.sendall(b"RFB 003.008\n")
        time.sleep(0.3)
        if reset:
            c.setsockopt(socket.SOL_SOCKET, socket.SO_LINGER, struct.pack("ii", 1, 0))     # close = RST
        c.close()
    threading.Thread(target=serve, daemon=True).start()
    return ls


@pytest.fixture
def ws_log(monkeypatch):
    lines: list[str] = []
    real = server._access_log
    monkeypatch.setattr(server, "_access_log", lambda h, code: lines.append(h.path) if h.command == "WS" else real(h, code))
    return lines


def _wait_line(lines, secs=8.0) -> str:
    end = time.time() + secs
    while time.time() < end:
        if lines:
            return lines[-1]
        time.sleep(0.05)
    raise AssertionError("no WS line in the access log")


@pytest.mark.parametrize("reset,why", [(False, "end=screen-ended "), (True, "end=screen-reset:")])
def test_the_log_says_the_screen_closed_or_reset_the_connection(srv, ws_log, reset, why):
    base, _ = srv
    scr = _one_shot_screen(reset)
    sid = _session("qa1@qa.test", scr.getsockname()[1])
    try:
        _, cookie = _login(base, "qa1@qa.test")
        s, head = _ws(base, sid, cookie)
        assert head.startswith("HTTP/1.1 101")
        try:                                  # the bridge ends the page side too (Linux: at once; Windows: when the
            while s.recv(4096):               # page then closes): the screen's end stays the first cause
                pass
        except OSError:
            pass
        s.close()
        line = _wait_line(ws_log)
        assert line.startswith("/api/record/screen ") and why in line and " secs=" in line and " down=" in line
    finally:
        recorder.SESSIONS.pop(sid, None)
        scr.close()


def test_the_log_says_the_page_closed_and_the_page_count_goes_back(srv, ws_log):
    base, _ = srv
    scr = _echo_screen()
    sid = _session("qa1@qa.test", scr.getsockname()[1])
    screen = recorder.SESSIONS[sid]["screen"]
    try:
        _, cookie = _login(base, "qa1@qa.test")
        s, _ = _ws(base, sid, cookie)
        assert _read_frame(s) == b"RFB 003.008\n"
        assert screen["pages"] == 1 and remote_screen.page_idle(screen) == 0      # a page is watching
        mask = os.urandom(4)
        code = (1000).to_bytes(2, "big")
        s.sendall(bytes([0x88, 0x82]) + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(code)))
        line = _wait_line(ws_log)
        assert "end=page-closed-1000 " in line
        assert screen["pages"] == 0 and screen["seen"] > time.time() - 10
        s.close()
    finally:
        recorder.SESSIONS.pop(sid, None)
        scr.close()


# ================================================================ C4: forgotten recordings, zombies, healthz

def test_forgotten_recordings_are_closed_and_watched_ones_stay(monkeypatch):
    now = 1_000_000.0
    stopped, closed = [], []
    monkeypatch.setattr(remote_screen, "SCREENS", {})
    monkeypatch.setattr(recorder, "stop", lambda sid, *a: stopped.append(sid) or recorder.SESSIONS.pop(sid, None))
    monkeypatch.setattr(remote_screen, "close_screen", lambda scr: closed.append(scr))

    def add(sid, screen):
        recorder.SESSIONS[sid] = {"id": sid, "proc": _Proc(), "file": None, "msg": "", "stopped": False,
                                  "screen": screen, "owner": "qa1@qa.test"}
    cases = {"gone": {"t0": now - 1000, "seen": now - 700, "pages": 0},      # page gone 11+ minutes
             "watched": {"t0": now - 1000, "seen": now - 700, "pages": 1},   # its live screen is open
             "polled": {"t0": now - 1000, "seen": now - 30},                  # Record status polled just now
             "old": {"t0": now - 91 * 60, "pages": 1},                        # open 90 minutes
             "new": {"t0": now - 120},                                        # nobody looked yet, 2 minutes old
             "local": None}                                                   # a recording on the QA's own PC
    try:
        for k, v in cases.items():
            add("s-" + k, v)
        assert sorted(server.sweep_screens_once(now)) == ["s-gone", "s-old"]
        assert sorted(stopped) == ["s-gone", "s-old"] and len(closed) == 2
        assert {"s-watched", "s-polled", "s-new", "s-local"} <= set(recorder.SESSIONS)
    finally:
        for k in cases:
            recorder.SESSIONS.pop("s-" + k, None)


def test_the_record_status_poll_says_the_page_is_still_open(monkeypatch, tmp_path):
    monkeypatch.setattr(mode, "SERVER", False)
    scr = {"t0": time.time() - 3000, "seen": time.time() - 3000}
    recorder.SESSIONS["s-poll"] = {"id": "s-poll", "proc": _Proc(), "file": tmp_path / "rec.spec.ts", "msg": "",
                                   "stopped": False, "screen": scr, "owner": ""}
    try:
        assert server.GET["/api/record/feed"]({"session": ["s-poll"]})["state"] == "recording"
        assert remote_screen.page_idle(scr) < 5
    finally:
        recorder.SESSIONS.pop("s-poll", None)


def test_the_90_minute_check_runs_on_the_timer_for_other_screens_but_never_a_run(monkeypatch):
    now = time.time()
    shut = []
    monkeypatch.setattr(remote_screen, "close_screen", lambda scr: shut.append(scr["display"]))
    monkeypatch.setattr(remote_screen, "SCREENS", {
        91: {"display": 91, "t0": now - 100 * 60, "kind": "record"},
        92: {"display": 92, "t0": now - 100 * 60, "kind": "run"},
        93: {"display": 93, "t0": now - 10 * 60, "kind": "record"}})
    remote_screen.reap(now)
    time.sleep(0.2)                                       # close_screen runs in its own thread
    assert shut == [91] and sorted(remote_screen.SCREENS) == [92, 93]
    assert remote_screen.counts()["run"] == 1 and remote_screen.counts()["recording"] == 1


def test_zombies_are_counted_from_proc_and_none_without_it(tmp_path):
    for pid, st in (("12", "12 (chrome) Z 1 1"), ("13", "13 (node) S 1 1"), ("14", "14 (odd (name) Z) Z 1 1"),
                    ("15", "15 (a) R 1")):
        (tmp_path / pid).mkdir()
        (tmp_path / pid / "stat").write_text(st, encoding="utf-8")
    (tmp_path / "self").mkdir()
    assert remote_screen.count_zombies(tmp_path) == 2
    assert remote_screen.count_zombies(tmp_path / "missing") == 0


def test_run_screens_follow_the_browser_limit_unless_set():
    assert remote_screen._max_run_screens({}) == 3
    assert remote_screen._max_run_screens({"STUDIO_MAX_BROWSERS": "10"}) == 10
    assert remote_screen._max_run_screens({"STUDIO_MAX_BROWSERS": "10", "STUDIO_MAX_RUN_SCREENS": "4"}) == 4


def test_healthz_shows_zombies_screens_and_the_disk_warning(srv, monkeypatch):
    base, _ = srv
    monkeypatch.setattr(remote_screen, "count_zombies", lambda *a: 150)
    monkeypatch.setattr(retention, "disk_status", lambda *a, **k: {"used_pct": 93.0, "free_gb": 9.0,
                                                                   "warning": "The disk is 93% full"})
    code, d, _ = _call(_client(), base, "/healthz")
    assert code == 200 and d["ok"] and d["zombies"] == 150 and d["disk_used_pct"] == 93.0
    assert {"recording", "run", "max_recording", "max_run", "recordings"} <= set(d["screens"])
    assert any("93%" in w for w in d["warnings"]) and any("zombies" in w for w in d["warnings"])


# ================================================================ C5: retention

@pytest.fixture
def arts(tmp_path):
    root = tmp_path / "artifacts" / "studio"
    root.mkdir(parents=True)
    return root


def _age(p: Path, days: float):
    t = time.time() - days * DAY
    os.utime(p, (t, t))


def _run(rid, test, d: Path, ts, result="Pass", files=("run.webm", "trace.zip", "step01.png")):
    d.mkdir(parents=True, exist_ok=True)
    for f in files:
        (d / f).write_bytes(b"x" * 100)
    with state.db() as c:
        c.execute("INSERT INTO runs(id,test_id,dir,ts,result) VALUES(?,?,?,?,?)", (rid, test, str(d), ts, result))


def _bug(run="", text="The total is wrong"):
    feedback.add({"kind": "app_bug", "place": "run", "text": text, "run": run}, "qa1@qa.test", "QA One")


def test_only_the_last_2_runs_of_a_test_keep_their_files_and_a_bug_reports_run_stays(arts):
    for n, res in ((1, "Pass"), (2, "Fail"), (3, "Pass"), (4, "Fail"), (5, "Pass")):
        _run(f"R-000{n}", "T1", arts / f"run_R-j{n}" / "T1", n, res)
    _bug(run="R-0002")
    _age(arts / "run_R-j1", 40)
    before = (arts / "run_R-j1").stat().st_mtime
    r = retention.prune(arts, track=arts.parent / "none", logs=arts.parent / "none")
    assert sorted(r["old_runs"]) == ["R-0001", "R-0003"]
    assert not (arts / "run_R-j1" / "T1").exists() and not (arts / "run_R-j3" / "T1").exists()
    assert (arts / "run_R-j2" / "T1" / "trace.zip").exists()           # the bug report's run: untouched
    assert (arts / "run_R-j4" / "T1" / "trace.zip").exists()           # failed: trace kept
    assert not (arts / "run_R-j5" / "T1" / "trace.zip").exists()       # passed: trace removed ...
    assert (arts / "run_R-j5" / "T1" / "run.webm").exists()            # ... video kept
    assert abs((arts / "run_R-j1").stat().st_mtime - before) < 2       # the run folder keeps its 30-day count
    with state.db() as c:                                               # the one-line results stay
        assert c.execute("SELECT COUNT(*) FROM runs").fetchone()[0] == 5


def test_a_run_named_in_a_bug_report_text_or_by_its_whole_run_is_kept(arts):
    for n in range(1, 5):
        _run(f"R-001{n}", "T2", arts / f"run_R-k{n}" / "T2", n)
    _bug(text="Seen in R-0011, please check")
    _bug(run="R-k2")                                                    # the whole run (the Run screen's job id)
    r = retention.prune(arts, track=arts.parent / "none", logs=arts.parent / "none")
    assert r["old_runs"] == [] and (arts / "run_R-k1" / "T2").exists() and (arts / "run_R-k2" / "T2").exists()


def test_paths_outside_the_artifacts_folder_and_runs_in_use_are_never_touched(arts, tmp_path):
    outside, sibling = tmp_path / "outside" / "T3", tmp_path / "artifacts" / "studio_evil" / "T3"
    escape = arts / "run_R-x" / ".." / ".." / "escape"
    _run("R-0021", "T3", outside, 1)
    _run("R-0022", "T3", sibling, 2)
    _run("R-0023", "T3", escape, 3)
    _run("R-0024", "T3", arts / "run_R-live" / "T3", 4)
    _run("R-0025", "T3", arts / "run_R-m5" / "T3", 5)
    _run("R-0026", "T3", arts / "run_R-m6" / "T3", 6)
    r = retention.prune(arts, track=arts.parent / "none", logs=arts.parent / "none", live=[arts / "run_R-live"])
    assert r["old_runs"] == [] and r["traces"] == ["R-0025", "R-0026"]
    assert (outside / "trace.zip").exists() and (sibling / "run.webm").exists()
    assert (tmp_path / "artifacts" / "escape" / "run.webm").exists()
    assert (arts / "run_R-live" / "T3" / "trace.zip").exists()


def test_other_folders_7_days_recordings_track_and_the_access_log(arts, monkeypatch):
    for name, days in (("prepare_old", 8), ("prepare_new", 2), ("tool_old", 8), ("replay_live", 8),
                       ("script_bug", 8), ("unknown_old", 8)):
        (arts / name).mkdir()
        (arts / name / "f.txt").write_text("x")
    _run("R-0031", "T9", arts / "script_bug", 1)
    _bug(run="R-0031")
    for name, days in (("prepare_old", 8), ("prepare_new", 2), ("tool_old", 8), ("replay_live", 8),
                       ("script_bug", 8), ("unknown_old", 8)):
        _age(arts / name, days)
    rec = arts / "recordings"
    rec.mkdir()
    for name, days in (("rec_old.spec.ts", 8), ("rec_new.spec.ts", 1), ("rec_live.spec.ts", 8)):
        (rec / name).write_text("await page.goto('x')")
        _age(rec / name, days)
    track = arts.parent / "track"
    old_day, new_day = (time.strftime("%Y-%m-%d", time.localtime(time.time() - d * DAY)) for d in (40, 2))
    for name in (old_day, new_day, "notes"):
        (track / name).mkdir(parents=True)
    logs = arts.parent.parent / "logs"
    logs.mkdir()
    (logs / "studio_access.log").write_text("x" * 50)
    monkeypatch.setattr(retention, "LOG_MAX", 10)
    r = retention.prune(arts, track=track, logs=logs, live=[arts / "replay_live", rec / "rec_live.spec.ts"])
    assert sorted(r["other"]) == ["prepare_old", "tool_old"]
    assert all((arts / n).exists() for n in ("prepare_new", "replay_live", "script_bug", "unknown_old"))
    assert r["recordings"] == ["rec_old.spec.ts"] and rec.is_dir() and (rec / "rec_live.spec.ts").exists()
    assert r["track"] == [old_day] and (track / new_day).exists() and (track / "notes").exists()
    assert r["logs"] == ["studio_access.log"] and (logs / "studio_access.log.1").read_text() == "x" * 50


def test_the_access_log_keeps_3_old_files(tmp_path):
    f = tmp_path / "studio_access.log"
    for name, text in (("studio_access.log", "now"), ("studio_access.log.1", "one"), ("studio_access.log.2", "two"),
                       ("studio_access.log.3", "three")):
        (tmp_path / name).write_text(text)
    assert retention.rotate(f, 1, 3)
    assert not f.exists() and [(tmp_path / f"studio_access.log.{n}").read_text() for n in (1, 2, 3)] == ["now", "one", "two"]
    assert not retention.rotate(tmp_path / "studio_access.log.1", 100, 3)        # small enough: stays


def test_the_30_day_limit_keeps_a_bug_reports_run_inside_an_old_run_folder(arts):
    _run("R-0041", "T4", arts / "run_R-old" / "T_bug", 1)
    _run("R-0042", "T5", arts / "run_R-old" / "T_other", 1)
    (arts / "run_R-old" / "run_meta.json").write_text("{}")
    _bug(run="R-0041")
    (arts / "plain_old").mkdir()
    (arts / "run_young").mkdir()
    for name in ("run_R-old", "plain_old"):
        _age(arts / name, 40)
    assert server.cleanup_old_runs_once(arts, 30) == ["plain_old"]
    assert (arts / "run_R-old" / "T_bug" / "run.webm").exists() and (arts / "run_R-old" / "run_meta.json").exists()
    assert not (arts / "run_R-old" / "T_other").exists() and (arts / "run_young").exists()


def test_nothing_is_deleted_when_the_database_cannot_be_read(arts, monkeypatch):
    (arts / "run_R-old").mkdir()
    _age(arts / "run_R-old", 40)

    def broken():
        raise sqlite3.OperationalError("database is locked")
    monkeypatch.setattr(retention, "_runs", broken)
    with pytest.raises(sqlite3.OperationalError):
        retention.expire(arts, 30)
    assert (arts / "run_R-old").exists()


Usage = collections.namedtuple("Usage", "total used free")


def test_the_disk_guard_deletes_the_oldest_passed_videos_first_until_under_90(arts):
    _run("R-0051", "A", arts / "run_R-d1" / "A", 1, "Pass")
    _run("R-0052", "B", arts / "run_R-d2" / "B", 2, "Fail")
    _run("R-0053", "C", arts / "run_R-d3" / "C", 3, "Pass")
    _run("R-0054", "D", arts / "run_R-d4" / "D", 4, "Pass")
    _bug(run="R-0053")
    vids = [arts / f"run_R-d{n}" / x / "run.webm" for n, x in ((1, "A"), (4, "D"))]

    def usage(_path):                                  # 85% + 3% for each of the two passed videos still there
        pct = 85 + 3 * sum(v.exists() for v in vids)
        return Usage(100, pct, 100 - pct)
    assert retention.disk_status(arts, usage)["warning"].startswith("The disk of the run files is 91% full")
    g = retention.disk_guard(arts, usage=usage)
    assert g["videos"] == ["R-0051"] and g["disk"]["used_pct"] == 88.0 and g["disk"]["warning"] == ""
    assert (arts / "run_R-d2" / "B" / "run.webm").exists() and (arts / "run_R-d3" / "C" / "run.webm").exists()
    assert (arts / "run_R-d4" / "D" / "run.webm").exists()
    assert retention.disk_guard(arts, usage=lambda p: Usage(100, 50, 50))["videos"] == []


# ================================================================ C6: capacity config

def test_compose_has_init_and_room_for_10_runs_and_10_recordings():
    import yaml
    from config.settings import ROOT
    s = yaml.safe_load((ROOT / "backend" / "deploy" / "docker" / "docker-compose.yml").read_text())["services"]["studio"]
    assert s["init"] is True and s["shm_size"] == "4gb"
    assert s["mem_limit"] == "${STUDIO_MEM_LIMIT:-32g}" and s["cpus"] == "${STUDIO_CPUS:-16}"


# ================================================================ C7: the run mail's report link

def _get(base, path, headers):
    host, port = base.replace("http://", "").split(":")
    c = http.client.HTTPConnection(host, int(port), timeout=10)
    c.request("GET", path, headers=headers)
    r = c.getresponse()
    body = r.read()
    c.close()
    return r.status, dict(r.getheaders()), body


BROWSER = {"Accept": "text/html,application/xhtml+xml,*/*;q=0.8", "Sec-Fetch-Mode": "navigate"}


def test_the_session_cookie_is_samesite_lax(srv):
    base, _ = srv
    _, cookie = _login(base, "qa1@qa.test")
    assert "SameSite=Lax" in cookie and "HttpOnly" in cookie and "Strict" not in cookie


def test_a_browser_without_a_session_goes_to_the_login_page_and_back_to_the_report(srv, monkeypatch):
    base, _ = srv
    monkeypatch.setattr(mode, "BASE_PATH", "/testautomation")
    code, hdr, _ = _get(base, "/api/download?kind=runreport&id=R-3fa9c1", BROWSER)
    assert code == 302
    assert hdr["Location"] == "/testautomation/?next=%2Ftestautomation%2Fapi%2Fdownload%3Fkind%3Drunreport%26id%3DR-3fa9c1"
    code, hdr, _ = _get(base, "/api/download?kind=video&id=R-0012", {"Accept": "text/html"})   # no Sec-Fetch headers
    assert code == 302 and hdr["Location"].endswith("%3Fkind%3Dvideo%26id%3DR-0012")
    code, hdr, _ = _get(base, "/api/state", BROWSER)                   # not a report: the login page, no return path
    assert code == 302 and hdr["Location"] == "/testautomation/"
    code, hdr, _ = _get(base, "/api/download?kind=runreport&id=R-1&x=https://evil.example", BROWSER)
    assert code == 302 and hdr["Location"] == "/testautomation/"


def test_unsafe_return_paths_are_refused(monkeypatch):
    monkeypatch.setattr(mode, "BASE_PATH", "/testautomation")
    ok = "/testautomation/api/download?kind=runreport&id=R-3fa9c1"
    assert server.safe_next(ok) == ok
    assert server.safe_next("/testautomation/api/download?kind=runreport_xlsx&id=R-3fa9c1")
    for bad in ("//evil.example/api/download?kind=runreport&id=R-1", "https://evil.example" + ok,
                "/other/api/download?kind=runreport&id=R-1", "/testautomation/api/download?kind=trace&id=R-1",
                "/testautomation/api/state", ok + "&next=//evil.example", ok + "\r\nSet-Cookie: x=1",
                "/testautomation/api/download?id=R-1&kind=runreport", ""):
        assert server.safe_next(bad) == "", bad


def test_calls_of_the_studio_page_still_get_the_401_json(srv):
    base, _ = srv
    for h in ({"X-Studio": "1", "Accept": "*/*"}, {"Accept": "application/json"},
              {"Accept": "text/html", "Sec-Fetch-Mode": "cors"}, {"X-Studio": "1", **BROWSER}):
        code, hdr, body = _get(base, "/api/download?kind=runreport&id=R-3fa9c1", h)
        assert code == 401 and b'"login": true' in body and hdr["Content-Type"] == "application/json", h
    _, cookie = _login(base, "qa1@qa.test")                            # signed in: no login page (no such run here)
    code, _, _ = _get(base, "/api/download?kind=runreport&id=R-nope", {**BROWSER, "Cookie": cookie.split(";")[0]})
    assert code not in (302, 401)
