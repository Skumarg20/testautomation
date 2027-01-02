"""
Test Studio server (port 8778). Standard library only.

    python -m ui_studio.server        (or studio.bat)                 one tester, this PC (local mode)
    STUDIO_MODE=server python -m ui_studio.server  (studio-server.bat) the QA team, in the browser (see DEPLOY.md)

In server mode every page and call needs a Studio login (ui_studio.accounts), each QA's runs use their own
MargBooks login in a separate process, and settings that change the Studio for everybody are for admins only.

All logic is in the other ui_studio modules; this file only routes HTTP <-> JSON.
"""
from __future__ import annotations

import json
import subprocess
import sys
import threading
import traceback
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, urlparse

from config.settings import ROOT, settings
from ui_studio import accounts, companies, e2e, executor, fb_ai, feedback, fixer, team, grammar, learn, livefix, memory, mode, naming, recorder, remote_screen, script, state, tests, tracker, verify

PORT = mode.PORT
TRADE_NAMES = {"auto": "Detect automatically"}
COOKIE = "ts_session"
MAX_BODY = 20 * 1024 * 1024
_req = threading.local()            # the Studio user of the request this thread is serving (server mode)


class Bad(Exception):
    """A request the tester can fix. Sent back as 400 with plain words."""


class Denied(Exception):
    """Logged in, but not allowed (403)."""


def me() -> dict | None:
    return getattr(_req, "user", None)


def _track_user() -> str:
    return (me() or {}).get("username") or "local"


def track_read(q) -> dict:
    """My tracker of a day; an admin may read another person's (?user=)."""
    who = _q(q, "user") if q.get("user") else _track_user()
    if who != _track_user() and mode.SERVER and (me() or {}).get("role") != "admin":
        raise Denied("Only a Studio admin can read another person's tracker.")
    out = tracker.read(who, _q(q, "day") if q.get("day") else "", only_problems=_q(q, "problems") == "1"
                       if q.get("problems") else False)
    if (me() or {}).get("role") == "admin" or not mode.SERVER:
        out["people"] = tracker.users(out["day"])
    return out


def _author(b: dict, key: str = "author") -> str:
    """Who did it: in server mode always the logged-in user (the browser cannot claim to be someone else)."""
    u = me()
    if mode.SERVER and u:
        return u["name"]
    return b.get(key, "") or ""


def _owner() -> dict | None:
    """Server mode: the logged-in QA and their own MargBooks login, for the run process."""
    if not mode.SERVER:
        return None
    u = me()
    creds = accounts.margbooks_login(u["username"]) if u else None
    if not creds:
        raise Bad("Add your own MargBooks login first: Settings > My MargBooks login. Runs use it, so two QAs "
                  "never log each other out.")
    return {"username": u["username"], "mb_user": creds[0], "mb_password": creds[1],
            "mb_url": accounts.margbooks_url(u["username"])}


def _admin(fn):
    """Server mode: only for admins (changes the Studio or the app for everybody)."""
    def wrapped(arg):
        if mode.SERVER and (me() or {}).get("role") != "admin":
            raise Denied("Only a Studio admin can do this.")
        return fn(arg)
    return wrapped


def _mine(job_id: str):
    if mode.SERVER and not executor.can_see(job_id, me()):
        raise KeyError("run not found")
    return job_id


def _my_fix(run_id: str) -> str:
    """A Script Fixer run of one of this user's replays."""
    r = fixer.RUNS.get(run_id)
    if not r:
        raise KeyError("fixer run not found")
    _mine(r["job"])
    return run_id


def on_server_pc() -> bool:
    """The request comes from a browser on the Studio's own machine (its windows are on this person's screen)."""
    return bool(getattr(_req, "local", False))


PREPARE_LIMIT = 120          # seconds: opening the company for a recording stops after this, with the reason
PREP_JOBS: dict[str, dict] = {}


def record_prepare(b: dict) -> dict:
    """Before a recording: open the chosen QA company in MargBooks with this QA's own login. MargBooks opens the
    company a login used last, so the recording browser then starts in it. Without this the recording was made in
    whatever company the login had open before (QA GST Chemist) while the replay ran in the chosen one (QA Chemist),
    and the screens and data did not match.

    It runs in the background and answers at once with a job id: /api/record/prepare/status shows its log lines live
    (signing in step by step, a MargBooks server that does not answer, the company) and its result. It stops after
    PREPARE_LIMIT seconds with the reason, so the Record button never waits without an end."""
    import threading as _th
    import time as _t
    co = str(b.get("company") or "").strip()
    # 2-Jan-2027: the branch code of the row picked on the Record screen; two companies may share a name
    code = " ".join(_str(b, "branch_code").split())[:60]
    if not co:
        return {"ok": True, "skipped": True}
    if co not in (get_state().get("qa_companies") or []):
        raise Bad(f"“{co}” is not a QA test company.")
    owner = _owner() if mode.SERVER else None
    # 2-Jan-2027: always opened. It was skipped when a replay had just left this login in the company (LAST_CO), but
    # that memory is stale once the QA switches company by hand, and the recording then started in the old company.
    # With a reused sign-in the opening is quick; and only it saves the sign-in with the chosen company for the
    # recording browser (save_session_after below).
    label = co + (f" · branch code {code}" if code else "")
    if b.get("new_recording") and mode.SERVER and not on_server_pc() and remote_screen.available():
        # 2-Jan-2027: a run or company opening waits while a recording window of the same MargBooks login is open.
        # A Record press (not a company merely picked) starts a new recording, which closes this person's old one
        # anyway (one recording per person, _no_record_on_server): it is closed now, so the opening does not wait
        _close_my_old_recordings((me() or {}).get("username", ""))
        with executor._slot_cv:
            executor._slot_cv.notify_all()
    who = str((owner or {}).get("mb_user") or "local")
    for j0 in list(PREP_JOBS.values()):
        if j0["who"] != who or j0["state"] != "running":
            continue
        if j0["company"] == co and j0.get("branch_code", "") == code and not j0["_stop"].is_set():
            return {"ok": True, "company": co, "branch_code": code, "job": j0["id"]}   # the same is opening: join it
        # an older opening of this login (another company, or one being stopped) would hold the login and this one
        # would wait behind it (prod 29-Dec-2026: 13 s and more per press): the newest Record press wins
        j0["_why"] = j0.get("_why") or f"replaced: Record was pressed for {label}"
        j0["_stop"].set()
    with executor._slot_cv:
        executor._slot_cv.notify_all()
    jid = executor._new_id("p")
    job = {"id": jid, "kind": "prepare", "_owner": owner, "title": f"Open {label}", "_stop": _th.Event(),
           "dir": str(executor.RUNS_DIR / f"prepare_{jid}"), "who": who, "company": co, "branch_code": code,
           "state": "running", "log": "", "error": "", "t0": _t.time()}
    PREP_JOBS[jid] = job

    def log(m):
        job["log"] = (job["log"] + str(m).rstrip() + chr(10))[-6000:]

    def work():
        step = {"action": "use_company", "value": co, "no_baseline": True, "note": f"Open {label}"}
        if code:
            step["branch_code"] = code
        case = {"id": "PREPARE", "name": f"Open {label}", "destructive": False, "steps": [step]}
        try:
            log(f"Opening {label} with your MargBooks login (waiting for a free browser if all are busy)")
            play = executor._player(job)
            with executor._slot(job, case):
                if job.get("waited", 0) >= 2:     # the screen timer counts from the Record press: say where it went
                    log(f"A browser was free after {job['waited']:.0f} s of waiting")
                # save_session_after: once the company is open, the sign-in file the recording browser starts with
                # (_signed_in_start) is saved again, with this company in it
                res = play([case], {"dir": job["dir"], "label": "prepare " + jid, "video": False, "shots": False,
                                    "trace": False, "stop_grace": 3,      # opening a company changes nothing:
                                    "save_session_after": True},          # Stop closes it in seconds, not 30 s
                           lambda *a: None, log, job["_stop"])[0]
            executor.note_company(job, case, res)
            if job["_stop"].is_set() and res.get("outcome") != "passed":
                raise RuntimeError(job.get("_why") or "stopped")
            if res.get("outcome") != "passed":
                raise RuntimeError(res.get("error") or "the company did not open")
            log(f"{label} is open: the recording starts in it")
            job["state"] = "done"
        except Exception as e:  # noqa: BLE001
            msg = job.get("_why") or str(e)
            plain = executor.diagnose(msg, "")["plain"] if not job.get("_why") else msg
            job["error"] = f"MargBooks could not open “{label}” for your login: {plain}"
            log("Failed: " + job["error"])
            job["state"] = "failed"

    def watchdog():
        said = ""
        while job["state"] == "running":
            _t.sleep(1)
            why = job.get("waiting") or ""
            if why and why != said:            # waiting before the browser starts: the log says why, not only the timer
                log(f"Waiting ({_t.time() - job['t0']:.0f} s): {why}")
            said = why
            if _t.time() - job["t0"] > PREPARE_LIMIT and job["state"] == "running":
                last = [ln for ln in job["log"].splitlines() if ln.strip()][-1:]
                job["_why"] = (f"no result after {PREPARE_LIMIT // 60} minutes, so it was stopped. "
                               f"Last thing it did: {last[0] if last else 'nothing yet'}")
                job["_stop"].set()
                return

    _th.Thread(target=work, daemon=True, name=f"prepare-{jid}").start()
    _th.Thread(target=watchdog, daemon=True, name=f"prepare-wd-{jid}").start()
    for k in [k for k, v in PREP_JOBS.items() if v["state"] != "running" and _t.time() - v["t0"] > 3600]:
        PREP_JOBS.pop(k, None)                                 # old finished ones
    return {"ok": True, "company": co, "branch_code": code, "job": jid}


def record_prepare_status(jid: str) -> dict:
    import time as _t
    job = PREP_JOBS.get(jid)
    if not job:
        raise Bad("This company opening is not known any more (the Studio restarted). Press Record again.")
    owner = _owner() if mode.SERVER else None
    if owner and job.get("who") != str(owner.get("mb_user") or "local"):
        raise Bad("Not your recording.")
    return {"state": job["state"], "log": executor.clean_log(job["log"]), "error": job["error"], "company": job["company"],
            "branch_code": job.get("branch_code", ""), "seconds": round(_t.time() - job["t0"], 1),
            "limit": PREPARE_LIMIT}


def record_prepare_stop(b: dict) -> dict:
    job = PREP_JOBS.get(str(b.get("job") or ""))
    if job and job["state"] == "running":
        job["_why"] = "stopped by you"
        job["_stop"].set()
        with executor._slot_cv:                 # one still waiting for a browser stops now, not at its next 5 s look
            executor._slot_cv.notify_all()
    return {"ok": True}


def my_browsers(q=None) -> dict:
    """Home screen: the browsers signed in now with this QA's MargBooks login (runs, replays, Record's company
    opening, a recording window), with why each runs and what closing it would do."""
    import time as _time
    if not mode.SERVER:
        return {"browsers": []}
    u = me() or {}
    who = u.get("username", "")
    creds = accounts.margbooks_login(who) if who else None
    out = executor.login_browsers(creds[0], who) if creds else []
    for sid, s in list(recorder.SESSIONS.items()):          # a recording window is signed in with the same login
        if who and s.get("owner") == who and not s.get("stopped") and s["proc"].poll() is None:
            out.append({"id": "rec:" + sid, "kind": "recording", "mine": True, "by": who, "stopping": False,
                        "since": round(_time.time() - float(s.get("t0") or s.get("started") or _time.time())),
                        "what": "Your recording window (Record screen).",
                        "why": "A recording you started is still open. It keeps your MargBooks login signed in, so "
                               "your runs wait until it is closed.",
                        "if_closed": "The recording window closes. Steps recorded so far that were not saved as a test "
                                     "are lost: to keep them, go to Record and press Stop there instead."})
    return {"browsers": out}


def my_browsers_close(b: dict) -> dict:
    jid = _str(b, "id")
    u = me() or {}
    who = u.get("username", "")
    if jid.startswith("rec:"):
        sid = jid[4:]
        s = recorder.SESSIONS.get(sid)
        if not s:
            return {"ok": True, "closed": "", "note": "That recording window has already closed."}
        if s.get("owner") != who and u.get("role") != "admin":
            raise Denied("That recording belongs to another Studio user.")
        try:
            recorder.stop(sid)
        except Exception:  # noqa: BLE001  (nothing recorded: the window still closes)
            recorder.SESSIONS.pop(sid, None)
        if s.get("screen"):
            remote_screen.close_screen(s.get("screen"))
        return {"ok": True, "closed": "Your recording window.", "note": "The recording window is closed."}
    creds = accounts.margbooks_login(who) if who else None
    if not creds:
        raise Bad("Add your own MargBooks login first: Settings > My MargBooks login.")
    try:
        return executor.close_login_browser(jid, creds[0], who, admin=u.get("role") == "admin")
    except PermissionError as e:
        raise Denied(str(e))


def _signed_in_start(b: dict) -> tuple[str, str | None]:
    """(start URL, signed-in state file) of a recording. The company opening just before (record_prepare) signed in
    with this QA's login and saved that sign-in (framework.session_store): the recording browser opens with it on
    the dashboard, in the chosen company, so no login screen shows and no login steps are recorded. A login test,
    or no saved sign-in yet: the start URL as given (the login page)."""
    url = str(b.get("url") or "")
    if b.get("login_test"):
        return url, None
    from framework import session_store
    from config.settings import settings as cfg
    try:
        if mode.SERVER:
            owner = _owner() or {}
            user, base = owner.get("mb_user") or "", owner.get("mb_url") or str(_env().get("app_url") or "")
        else:
            _env()
            user, base = cfg.USER, cfg.BASE_URL
        base = str(base or "").rstrip("/")
        st = session_store.load(user, base) if user and base else None
    except Exception:  # noqa: BLE001  (no MargBooks login set yet...: the recording starts as before, at the login)
        return url, None
    return (base + "/dashboard", st) if st else (url, None)


def _keep_recording_login(r: dict) -> dict:
    """The recording window is signed in with this QA's MargBooks login: kept in its session, so a run or a company
    opening with the same login waits until the recording is stopped (executor.recording_of, 2-Jan-2027). MargBooks
    allows one session per login: without the wait one of them was signed out."""
    if not mode.SERVER:
        return r
    try:
        mb = str((_owner() or {}).get("mb_user") or "")
    except Bad:
        mb = ""
    s = recorder.SESSIONS.get(str((r or {}).get("session") or ""))
    if isinstance(s, dict) and mb:
        s["mb_user"] = mb
        if not s.get("owner"):
            s["owner"] = (me() or {}).get("username", "")
    with executor._slot_cv:
        executor._slot_cv.notify_all()
    return r


def _close_my_old_recordings(who: str) -> None:
    """One recording per person: an old one this person left open (tab closed without Stop) is closed first,
    else 3 forgotten ones blocked every recording for 90 minutes."""
    for sid, s in list(recorder.SESSIONS.items()):
        if who and s.get("owner") == who and s.get("screen"):
            try:
                recorder.stop(sid)
            except Exception:  # noqa: BLE001  (nothing recorded in it: "Nothing was recorded" is fine here)
                recorder.SESSIONS.pop(sid, None)
                remote_screen.close_screen(s.get("screen"))


def _no_record_on_server(b: dict):
    try:                                   # the QA may open another company while recording: forget where it was
        executor.LAST_CO.pop(str((_owner() or {}).get("mb_user") or ""), None)
    except Bad:
        pass
    if mode.SERVER and not on_server_pc() and remote_screen.available():
        # the recording window runs on a screen of its own on the server; the QA uses it inside the Studio page
        who = (me() or {}).get("username", "")
        _close_my_old_recordings(who)
        scr = remote_screen.open_screen(who)
        url, st = _signed_in_start(b)
        try:
            r = recorder.start(url, bool(b.get("reuse_login")), bool(b.get("login_test")),
                               screen=scr, owner=who, signed_in=st)
        except Exception:
            remote_screen.close_screen(scr)
            raise
        _keep_recording_login(r)
        return {**r, "screen": True, "command": ""}
    if mode.SERVER and not on_server_pc():
        raise Bad("Recording opens a browser window on the machine that runs the Studio, which you cannot see from "
                  "here. Record on your own PC (record.bat, or: python -m playwright codegen --target=playwright-test "
                  "<MargBooks URL>), copy ALL the code from the Playwright Inspector, paste it in “Recorded code” on "
                  "this screen and click “Use this code”.")
    url, st = _signed_in_start(b)
    return _keep_recording_login(recorder.start(url, bool(b.get("reuse_login")), bool(b.get("login_test")), signed_in=st))


def _with_own_url(fn):
    """Verify checks the script against the MargBooks server this QA tests on (their own URL, if they set one)."""
    with verify.own_url(_my_url()):
        return fn()


def _as_recorded(b: dict) -> bool:
    """A recorded script (Record screen) replays AS RECORDED in Playwright (direct.py): no steps added, its own data.
    Written tests (plain words) and login tests keep the Studio's own runner."""
    from ui_studio import direct
    return str(b.get("src") or "") == "record" and direct.can_direct(_str(b, "code"))


def record_companies(b: dict) -> dict:
    """Record screen: read the companies of the QA's own login ({"kind": "list"}), or create one in MargBooks
    ({"kind": "create", "name", "bustype"}) in a window the QA sees. A background job: follow it with
    /api/record/companies/status."""
    kind = _str(b, "kind", "list")
    owner = _owner() if mode.SERVER else None
    live = _replay_live()
    if kind == "create" and mode.SERVER and not on_server_pc() and not remote_screen.available():
        raise Bad("Creating a company opens MargBooks in a window you fill in, and this Studio server has no live "
                  "screen to show it. Create the company in MargBooks yourself, then press “Load my companies”.")
    try:
        jid = companies.start(kind, owner, live, _str(b, "name"), _str(b, "bustype"))
    except ValueError as e:
        raise Bad(str(e))
    return {"ok": True, "job": jid}


def _replay_live() -> str:
    """How the QA sees a replay running: on the server a live screen in the page, on the Studio's own PC a window."""
    if mode.SERVER and not on_server_pc() and remote_screen.available():
        return "screen"
    if mode.SERVER and on_server_pc():
        return "window"
    return ""


def _my_recording(sid: str) -> str:
    """Team mode: a recording (and its live screen) belongs to the QA who started it; an admin may see any."""
    owner = recorder.owner_of(sid)
    u = me()
    if mode.SERVER and owner and u and u.get("username") != owner and u.get("role") != "admin":
        raise KeyError("recording session not found")
    return sid


def _my_secrets() -> list[str]:
    """Server mode: the logged-in QA's own MargBooks password, so it is cleaned out of code they paste or save."""
    u = me()
    if not (mode.SERVER and u):
        return []
    try:
        creds = accounts.margbooks_login(u["username"])
    except Exception:  # noqa: BLE001
        creds = None
    return [creds[1]] if creds else []


def _my_users() -> list[str]:
    """Server mode: the logged-in QA's own MargBooks user id (a login test reads it from MB_USER)."""
    u = me()
    if not (mode.SERVER and u):
        return []
    try:
        creds = accounts.margbooks_login(u["username"])
    except Exception:  # noqa: BLE001
        creds = None
    return [creds[0]] if creds and creds[0] else []


def _str(b: dict, key: str, default: str = "") -> str:
    v = b.get(key, default)
    if v is None:
        return default
    if not isinstance(v, str):
        raise Bad(f"“{key}” must be text.")
    return v


# JSON body fields every POST endpoint reads as text, or as a list of text. A direct API caller that sends
# another type gets a plain 400 here, before any endpoint code calls .strip() on a number or a dict.
TEXT_FIELDS = frozenset({
    "id", "code", "src", "bustype", "name", "module", "priority", "description", "source", "author", "who",
    "node", "text", "hash", "case", "session", "line", "screen", "term", "field", "web", "api", "job", "url",
    "user", "password", "old", "new", "username", "role", "login_url", "company",
    "kind", "place", "test", "run", "step", "error", "status", "reply", "q", "token", "new_email"})
TEXT_LIST_FIELDS = frozenset({"lines", "ids"})


def check_body_types(b: dict) -> dict:
    for k, v in b.items():
        if v is None:
            continue
        if k in TEXT_FIELDS and not isinstance(v, str):
            raise Bad(f"“{k}” must be text.")
        if k in TEXT_LIST_FIELDS and (not isinstance(v, list) or not all(isinstance(x, str) for x in v)):
            raise Bad(f"“{k}” must be a list of text.")
    return b


def _may_change_test(tid) -> None:
    """Server mode: a saved test is changed only by the QA who wrote it, or an admin (others save a copy)."""
    if not (mode.SERVER and tid):
        return
    owner = tests.owner_of(tid)
    u = me() or {}
    if owner is None or u.get("role") == "admin" or not owner or owner in (u.get("name"), u.get("username")):
        return
    if tests.needs_fix_of(tid):          # saved as failed: whoever fixes it (a developer, another QA) may save it
        return
    raise Denied(f"{tid} was written by {owner}. Only {owner} or a Studio admin can change it. "
                 f"Click “+ New case” to write your own copy.")


def _is_admin() -> bool:
    return not mode.SERVER or (me() or {}).get("role") == "admin"


def feedback_add(b: dict) -> dict:
    """Any QA: send feedback. Who sent it is the logged-in user in team mode (the local Studio: the chosen name)."""
    u = me() if mode.SERVER else None
    return feedback.add(b, by_user=(u or {}).get("username", ""), by_name=_author(b, "who"),
                        extra_secrets=_my_secrets())


def feedback_list(q: dict) -> dict:
    """An admin (and the local Studio) sees all feedback; a QA in team mode sees their own."""
    mine = not _is_admin() or _q(q, "mine") == "1"
    viewer = ((me() or {}).get("username", "") if mode.SERVER else None) if mine else None
    if mine and not mode.SERVER:
        viewer = None
    out = feedback.list_feedback(viewer, _q(q, "status"), _q(q, "kind"), _q(q, "q"))
    out["admin"] = _is_admin()
    ai = fb_ai.all_results()
    for it in out["items"]:
        r = ai.get(it["id"])
        if r and out["admin"]:
            it["ai"] = r
        elif r:                                  # the QA sees the verdict and the reason, not the change
            it["ai"] = {k: r[k] for k in ("verdict", "verdictName", "categoryName", "reason", "status", "at")}
    if out["admin"]:
        out["aiReport"] = fb_ai.report()
    return out


def feedback_analyze(b: dict) -> dict:
    """Admin: ask AI whether a feedback is valid and what change would fix it (nothing is changed)."""
    return fb_ai.analyze(b.get("id"))


def feedback_apply(b: dict) -> dict:
    """Admin approved the AI's change: write it (checked, backed up, logged) and mark the feedback fixed."""
    return fb_ai.apply(b.get("id"), _author(b, "who"))


def feedback_reject(b: dict) -> dict:
    return fb_ai.reject(b.get("id"), _author(b, "who"), _str(b, "note"))


def _who_key(b: dict) -> str:
    """Who did it, as the Team view keys people: the Studio username (team mode) or the chosen name (local)."""
    u = me()
    return (u or {}).get("username", "") if mode.SERVER and u else _author(b, "who")


def explain_ai(b: dict) -> dict:
    """AI explanation of a failure. With a run id it is stored with that run (asked once, the same for everyone)."""
    from ui_studio.explain import explain_ai as ask
    rid = _str(b, "run")
    if rid:
        r = tests.run_detail(rid)                       # KeyError (404) for an unknown run
        if (r.get("explain") or {}).get("ai"):
            return r["explain"]
        out = ask(r["run"]["err"] or _str(b, "error"), _str(b, "step"), f"{r['run']['test']} {r['run']['name']}")
        tests.store_ai_explain(rid, out)
        return out
    return ask(_str(b, "error"), _str(b, "step"), _str(b, "name"))


def feedback_update(b: dict) -> dict:
    # the row goes back under "item": its own "error" (the failed run's message the QA reported) at the top of the
    # reply made the page treat the save as failed (27-Dec-2026 QA pass: Save showed the run's error and the list,
    # the badge and the open count did not change)
    return {"ok": True, "item": feedback.update(b.get("id"), b.get("status") or "", b.get("reply"), _author(b, "who"))}


def save_test(b: dict) -> dict:
    tid = b.get("id") or None
    if tid is not None and not isinstance(tid, str):
        raise Bad("“id” must be text.")
    _may_change_test(tid)
    lines = b.get("lines")
    if lines is not None and (not isinstance(lines, list) or not all(isinstance(x, str) for x in lines)):
        raise Bad("“lines” must be a list of text lines.")
    nf = b.get("needs_fix")
    if nf is not None:
        if not isinstance(nf, dict) or not all(isinstance(v, (str, int, float, type(None))) for v in nf.values()):
            raise Bad("“needs_fix” must be an object of text values.")
        nf = {k: "" if v is None else str(v) for k, v in nf.items()}
        nf["by"] = (me() or {}).get("name") or (me() or {}).get("username") or nf.get("by", "")
    desc = _str(b, "description")
    variant = None
    if not tid:
        # a new test that repeats a saved one: the QA chooses (open it, replace it, or save as new with a reason)
        if not b.get("dup_ok"):
            sims = tests.find_similar(_str(b, "code"), _str(b, "name"))
            if sims:
                return {"ok": False, "duplicate": sims}
        else:
            variant = _str(b, "variant_of") or None
            why = _str(b, "dup_reason")
            if variant and not why:
                raise Bad("Say in a few words how this test differs from " + variant + ".")
            if variant:
                desc = (desc + "\n" if desc else "") + f"Differs from {variant}: {why}"
    return tests.save(_str(b, "code"), _str(b, "name"), _str(b, "module"), _str(b, "priority"),
                      desc, _author(b), _str(b, "source", "written"), lines, tid=tid,
                      extra_secrets=_my_secrets(), needs_fix=nf or None, variant_of=variant)


def save_draft(b: dict) -> dict:
    tid = b.get("id") or None
    if tid is not None and not isinstance(tid, str):
        raise Bad("“id” must be text.")
    _may_change_test(tid)
    return tests.save_draft(tid, _str(b, "name"), _str(b, "module"), _author(b), b.get("lines") or [])


def stop_run(b: dict) -> dict:
    rid = _str(b, "id")
    _mine(rid)
    return executor.stop_run(rid, (me() or {}).get("username", ""))


def stop_blocker(b: dict) -> dict:
    """Run screen, a run waiting for the QA's own MargBooks login: stop the job it waits for (their own other run, or
    the Prepare login that started by itself). Another user's job only by an admin."""
    rid = _str(b, "id")
    _mine(rid)
    u = me() or {}
    try:
        return executor.stop_blocker(rid, u.get("username", ""), admin=u.get("role") == "admin")
    except PermissionError as e:
        raise Denied(str(e))


def admin_test_login(b=None) -> dict:
    """Settings > Test login with the shared environment login: waits, like a run, while a run uses the same
    MargBooks user (a second login of one user logs the first one out)."""
    env = _env()
    job = {"_owner": {"mb_user": env.get("user", ""), "username": (me() or {}).get("username", "")}, "title": ""}
    with executor._slot(job, {"steps": []}):
        return test_login()


# ------------------------------------------------------------------ accounts API

def auth_state(q=None) -> dict:
    return {"server": mode.SERVER, "user": me(), "needs_login": mode.SERVER and not me(),
            "local": on_server_pc(),            # Record opens its window on this screen: the direct Record button
            "remote_record": mode.SERVER and remote_screen.available()}    # ... or on a server screen shown in the page


def my_margbooks(b: dict) -> dict:
    u = me()
    if not u:
        raise Denied("Log in first.")
    try:
        accounts.set_margbooks_login(u["username"], b.get("user", ""), b.get("password") or None,
                                     b.get("url") if "url" in b else None)
    except accounts.AuthError as e:
        raise Bad(str(e))
    # a new or changed login / URL is made ready for the scripts by itself (its missing QA companies are created)
    job = ""
    if mode.SERVER:
        try:
            job = companies.start("prepare", _owner())
        except Bad:
            job = ""                                    # no password saved yet: nothing to prepare with
    return {"ok": True, "user": accounts.get_user(u["username"]), "prepare_job": job}


def my_margbooks_prepare(b=None) -> dict:
    """Settings > My MargBooks login > Prepare again: create the QA companies this login + URL does not have."""
    return {"ok": True, "job": companies.start("prepare", _owner() if mode.SERVER else None)}


def my_margbooks_prepared(q=None) -> dict:
    """The last 'Prepare login' result of the QA's own login + URL, and a prepare job that is going ('' if none)."""
    o = _owner() if mode.SERVER else None
    who = str((o or {}).get("mb_user") or "local")
    going = next((j["id"] for j in executor.JOBS.values() if j.get("kind") == "tool" and j.get("tool") == "prepare"
                  and j.get("who") == who and j.get("state") in ("queued", "running")), "")
    return {"result": companies.prepared(o), "job": going}


def my_margbooks_readiness(q=None) -> dict:
    """Before a run: what the Studio does first on the QA's own MargBooks login + URL and what would stop the tests
    (no login, sign-in failed, plan / trial over, company limit). The Run screen shows it before the tests start."""
    if not mode.SERVER:
        return {"state": "ready", "issues": [], "job": ""}
    try:
        o = _owner()
    except Bad:
        return {**companies.readiness(None, has_login=False), "job": ""}
    who = str(o.get("mb_user") or "")
    going = next((j["id"] for j in executor.JOBS.values() if j.get("kind") == "tool" and j.get("tool") == "prepare"
                  and j.get("who") == who and j.get("state") in ("queued", "running")), "")
    res = companies.prepared(o)
    return {**companies.readiness(res, preparing=bool(going)), "job": going, "at": res.get("at")}


def run_data_plan(b: dict) -> dict:
    """Before a run: the QA test data these tests use that is checked, and created when missing, before the first test
    starts (testdata.py), per company, and about how long it takes. The Run screen tells the tester first."""
    from ui_studio import testdata, tests
    try:
        o = _owner()
    except Bad:
        o = None
    ids = [str(x) for x in (b.get("ids") or [])][:2000]
    try:
        cases = tests.load_cases(ids)
    except Exception:  # noqa: BLE001
        cases = []
    from ui_studio import company_mode
    c = company_mode.opts_of(_company_choice(b))
    if c["mode"] == "mine":                  # the data is made in the QA's own company, for the tests that run there
        cases = [x for x in cases if company_mode.apply(x, c)[0]]
    return testdata.summary(o, cases)



def _company_choice(b: dict) -> dict:
    """Run screen > "Where do the tests run?": the QA test companies (default) or the QA's own company."""
    if str(b.get("company_mode") or "qa") != "mine":
        return {"company_mode": "qa"}
    return {"company_mode": "mine", "company": _str(b, "company")[:120], "company_trade": _str(b, "company_trade")[:20],
            "company_gst": bool(b.get("company_gst")), "company2": _str(b, "company2")[:120],
            "run_all": bool(b.get("run_all"))}


def _cached_companies() -> dict:
    """Record screen: the company list read earlier. A QA without a MargBooks login yet has none (not an error: the
    screen opens for them and says to add the login in Settings)."""
    if not mode.SERVER:
        return companies.cached(None)
    try:
        return companies.cached(_owner())
    except Bad:
        return {}


def run_company_plan(b: dict) -> dict:
    """Before a run in the QA's own company: which tests run there and which are skipped (and why), and what running
    in one's own company does (company_mode.py). Also the trades to choose from and a guess for the company."""
    from ui_studio import company_mode, tests
    ids = [str(x) for x in (b.get("ids") or [])][:2000]
    try:
        cases = tests.load_cases(ids)
    except Exception:  # noqa: BLE001
        cases = []
    ch = _company_choice(b)
    out = company_mode.plan(cases, ch)
    out["trades"] = [{"key": k, "label": v} for k, v in company_mode.TRADE_LABEL.items()]
    out["guess"] = company_mode.guess_trade(_str(b, "company"))
    return out


def my_margbooks_reveal(b=None) -> dict:
    """The logged-in person's OWN saved MargBooks password, when they press Show on Settings > My MargBooks login.
    Never anyone else's (no user is named: it is always the session's own), and every look is in the activity log."""
    u = me()
    if not u:
        raise Denied("Log in first.")
    creds = accounts.margbooks_login(u["username"])
    if not creds or not creds[1]:
        raise Bad("No MargBooks password is saved for you yet.")
    team.log(u["username"], "mb_password_shown", u.get("mb_user") or creds[0], "Settings > My MargBooks login > Show")
    return {"password": creds[1]}


def my_password(b: dict) -> dict:
    u = me()
    if not u:
        raise Denied("Log in first.")
    try:
        accounts.change_own_password(u["username"], b.get("old", ""), b.get("new", ""))
    except accounts.AuthError as e:
        raise Bad(str(e))
    return {"ok": True, "relogin": True}


def test_my_login(b=None) -> dict:
    """Server mode: sign in to MargBooks with the QA's own saved login (in a separate process)."""
    import os
    o = _owner()
    job = {"_owner": o, "title": "", "_max_wait": 20}
    # a login while a run with the same MargBooks login is going would log that run out: wait a little, then say why
    try:
        with executor._slot(job, {"steps": []}):
            return test_login(dict(os.environ, STUDIO_RUN_CREDS="1", MARGBOOKS_USER=o["mb_user"],
                                   MARGBOOKS_PASS=o["mb_password"], USE_SAVED_SESSION="false", HEADLESS="true",
                                   PYTHONIOENCODING="utf-8", STUDIO_RUN_URL=o.get("mb_url") or ""))
    except executor.Stopped as e:
        why = str(e).replace("Busy: ", "")
        return {"ok": False, "message": f"Not tested yet: {why}. Signing in now would log that run out of MargBooks. "
                                        "Try again when it has finished (see Run > queue)."}


def _invite_link(username: str) -> dict:
    token = accounts.create_invite(username)
    base = getattr(_req, "base", "") or f"http://127.0.0.1:{PORT}"
    return {"login_url": base + "/", "invite_url": f"{base}/#setpw={token}", "expires_hours": accounts.INVITE_HOURS}


def forgot_password(b: dict) -> dict:
    """"Forgot password?" on the login page. The reply is the same whether the e-mail has an account or not. With a
    mail server set, the person gets a link by mail (its address comes from the Mail settings, never from the
    request, so a forged Host header cannot steal the link); otherwise the admin sees the request on Users."""
    who = accounts.ask_reset(b.get("email"), getattr(_req, "ip", ""))
    if who:
        team.log(who, "password_reset_asked", who, "Forgot password? on the login page")
        mail = accounts.mail_settings()
        if mail["ready"]:
            def go():
                try:
                    from ui_studio import mailer
                    tok = accounts.create_invite(who, accounts.RESET_HOURS)
                    mailer.reset_mail(who, f"{mail['studio_url']}/#setpw={tok}", accounts.RESET_HOURS)
                except Exception as e:  # noqa: BLE001  (the admin still sees the request on Users)
                    accounts.ask_reset_failed(who, str(e))
            threading.Thread(target=go, daemon=True).start()     # the reply time does not tell either
    return {"ok": True, "message": "If this e-mail has a Studio account, a link to set a new password is on its way "
            "(look in spam too). No mail in a few minutes? Your Studio admin sees your request on the Users page "
            "and can send you the link."}


def mail_save(b: dict) -> dict:
    try:
        return {"mail": accounts.set_mail_settings(b)}
    except accounts.AuthError as e:
        raise Bad(str(e))


def mail_test(b: dict) -> dict:
    from ui_studio import mailer
    to = _str(b, "to") or (me() or {}).get("username", "")
    if not accounts.EMAIL.match(to.lower()):
        raise Bad("Write the e-mail address to send the test mail to.")
    try:
        mailer.send(to, "Test mail from MargBooks Test Studio",
                    "The Studio can send mail. \"Forgot password?\" links will reach your team.\n")
    except mailer.MailError as e:
        raise Bad(str(e))
    return {"ok": True, "to": to}


def set_password_from_link(b: dict) -> dict:
    try:
        u = accounts.use_invite(_str(b, "token"), b.get("password") if isinstance(b.get("password"), str) else "")
    except accounts.AuthError as e:
        raise Bad(str(e))
    return {"ok": True, "email": u["username"]}


def users_save(b: dict) -> dict:
    """Admin: add a person (with a one-time "set your password" link to send them), give a new link, change role,
    name, e-mail, password or access."""
    try:
        if b.get("create"):
            u = accounts.create_user(b.get("username", ""), b.get("password", ""), b.get("role", "qa"),
                                     b.get("name", ""))
            return {"user": u, **_invite_link(u["username"]), "password_set": bool(b.get("password"))}
        if b.get("invite"):                                # a new "set your password" link (forgot / new device)
            return {"user": accounts.get_user(_str(b, "username")) or {}, **_invite_link(_str(b, "username"))}
        if b.get("new_email") is not None:                # admin gives an account a new login e-mail
            if not isinstance(b["new_email"], str):
                raise Bad("“new_email” must be text.")
            return {"user": accounts.change_email(b.get("username", ""), b["new_email"])}
        return {"user": accounts.update_user(b.get("username", ""), role=b.get("role"), name=b.get("name"),
                                             disabled=b.get("disabled"), password=b.get("password") or None)}
    except accounts.AuthError as e:
        raise Bad(str(e))


def _env() -> dict:
    from ui_studio import envs
    return envs.apply_active() or {}


def users() -> list[str]:
    names = set()
    with state.db() as c:
        for t in ("tests", "runs"):
            names |= {r[0] for r in c.execute(f"SELECT DISTINCT author FROM {t} WHERE author<>''")}
    try:
        for t in tests.list_tests():
            if t["author"] and t["author"] != "unknown":
                names.add(t["author"])
    except Exception:  # noqa: BLE001
        pass
    return sorted(names)


def add_company(name: str) -> dict:
    """A QA typed a company on the Record screen: it joins the test companies of everyone (tests may save in it)."""
    from framework import qa_company
    who = (_owner() or {}).get("username", "") if mode.SERVER else "local"
    try:
        kept, new = qa_company.add_extra_company(name, who)
    except ValueError as e:
        raise Bad(str(e))
    if new:
        team.log(who, "company_added", kept, "added on the Record screen; tests may save data in it")
    return {"name": kept, "added": new, "qa_companies": sorted(qa_company.all_test_companies())}


def get_state() -> dict:
    from framework import ai as ai_mod
    env, s = _env(), state.load_settings()
    ts, rn = tests.list_tests(), tests.list_runs()
    passed = rn["kpis"]["passed"]
    av = ai_mod.available()
    own_url = _my_url()
    return {"env": {"name": env.get("name", ""), "app_url": own_url or env.get("app_url", ""),
                    "login_url": (own_url + "/login") if own_url else env.get("login_url", ""), "company": env.get("company", ""),
                    "user": env.get("user", ""), "own_url": bool(own_url)},
            "trade": memory.build()["trade"], "modules": state.MODULES + sorted(
                {t["module"] for t in ts} - set(state.MODULES)), "users": users(),
            "ai": {"provider": av.get("active") or "", "active": bool(av.get("active")), "mode": s["ai_mode"],
                   "limit": s["token_limit"], "used": state.tokens_used()},
            "memory": memory.stats(),
            "kpis": {"tests": len(ts), "testers": len({t["author"] for t in ts if t["author"] != "unknown"}),
                     "runs": rn["kpis"]["runs"],
                     "pass_rate": round(passed / rn["kpis"]["runs"] * 100) if rn["kpis"]["runs"] else None},
            "allow_writes": bool(env.get("allow_writes")),
            "qa_companies": sorted(__import__("framework.qa_company", fromlist=["x"]).all_test_companies()),
            "server": mode.SERVER, "me": me() if mode.SERVER else None,
            "feedback_open": feedback.open_count() if _is_admin() else 0}


def _my_url() -> str:
    """Server mode: the MargBooks server the logged-in QA set for themselves ('' = the shared environment's)."""
    u = me()
    if not (mode.SERVER and u):
        return ""
    try:
        return accounts.margbooks_url(u["username"])
    except Exception:  # noqa: BLE001
        return ""


def get_settings() -> dict:
    env, s = _env(), state.load_settings()
    trade = memory.build()["trade"]
    return {"url": env.get("app_url", ""), "login_url": env.get("login_url", ""), "user": env.get("user", ""),
            "has_password": bool(env.get("password")), "company": env.get("company", ""),
            "trade_mode": s["trade_mode"],
            "trade_options": [{"value": "auto", "label": "Detect automatically" + (f" (now: {trade})" if trade else "")}]
            + [{"value": t, "label": t} for t in state.TRADES],
            "bulk": s["bulk"], "codegen_cmd": s["codegen_cmd"], "out_dir": s["out_dir"], "ai_mode": s["ai_mode"],
            "token_limit": s["token_limit"], "fix_attempts": s["fix_attempts"],
            "allow_writes": bool(env.get("allow_writes")), "test_company": s["test_company"],
            "web_dir": s["web_dir"], "api_dir": s["api_dir"]}


# App under test is the admin's (2-Jan-2027): the shared MargBooks URL, company, business type and the two switches.
# The Settings card is hidden from QAs, and the server refuses a QA's change too: hiding the card alone would not stop
# a QA (or an old page) from changing the app the whole team tests.
APP_FIELDS = {"url": "the URL", "company": "the company", "trade_mode": "the business type",
              "allow_writes": "“Allow tests that create or change data”", "test_company": "“This is a test company”"}


def _app_changes(b: dict, env: dict) -> list[str]:
    """The App under test fields a request would change, compared with the stored values. An older page sends them all,
    unchanged: that is not a change."""
    s = state.load_settings()
    stored = {"url": str(env.get("app_url") or "").strip().rstrip("/"), "company": str(env.get("company") or "").strip(),
              "trade_mode": str(s.get("trade_mode") or "").strip(), "allow_writes": bool(env.get("allow_writes")),
              "test_company": bool(s.get("test_company"))}
    out = []
    for k, was in stored.items():
        v = b.get(k)
        if v is None:
            continue
        if isinstance(was, bool):
            now = bool(v)
        elif k == "url":
            now = str(v).strip().rstrip("/") or was      # an empty URL keeps the stored one (as it always did)
        else:
            now = str(v).strip()
        if now != was:
            out.append(APP_FIELDS[k])
    return out


def post_settings(b: dict) -> dict:
    from ui_studio import envs
    env = envs.apply_active() or {}
    if not env.get("name"):
        raise Bad("No environment is set up yet.")
    if mode.SERVER and (me() or {}).get("role") != "admin":
        # a QA may change the shared Studio settings (bulk data rules, recorder, AI usage), but not the shared
        # MargBooks login (its user ID and password): that login is the admin's, and the QA runs with their own
        # login (My MargBooks login)
        if b.get("password") or (b.get("user") is not None and str(b.get("user")).strip() != str(env.get("user", ""))):
            raise Denied("Only a Studio admin can change the shared MargBooks user ID or password. "
                         "Your own login is under My MargBooks login.")
        changed = _app_changes(b, env)
        if changed:
            raise Denied("Only a Studio admin can change App under test (" + ", ".join(changed) + "). Your own "
                         "MargBooks URL and login are under My MargBooks login.")
        # the App under test fields are dropped, so the stored ones stay, the stored login URL too (it was reset to
        # URL + /login); Learn app's code folders are set only by code reading, which is the admin's
        b = {k: v for k, v in b.items() if k not in APP_FIELDS and k not in ("login_url", "web_dir", "api_dir")}
        b.update(user=env.get("user", ""), password="", login_url=env.get("login_url") or "")
    url = (b.get("url") or env.get("app_url") or "").strip().rstrip("/")
    if not url:
        raise Bad("URL is required.")
    try:
        envs.upsert({"name": env["name"], "app_url": url, "login_url": (b.get("login_url") or url + "/login"),
                     "user": b.get("user", env.get("user", "")), "password": b.get("password") or "",
                     "company": b.get("company", env.get("company", "")),
                     "allow_writes": bool(b.get("allow_writes", env.get("allow_writes")))})
        envs.apply_active()
        state.save_settings({k: b[k] for k in state.DEFAULTS if k in b})
    except ValueError as e:
        raise Bad(str(e))
    return {"ok": True}


def test_login(env: dict | None = None) -> dict:
    try:
        boot = "import sys,runpy;sys.path.insert(0,sys.argv[1]);runpy.run_module('framework.auth',run_name='__main__')"
        p = subprocess.run([sys.executable, "-c", boot, str(ROOT / "backend")], cwd=str(ROOT), capture_output=True, text=True,
                           timeout=150, encoding="utf-8", errors="replace", env=env)
    except subprocess.TimeoutExpired:
        return {"ok": False, "message": "Login took longer than 150 seconds."}
    text = p.stdout + p.stderr
    if "LOGIN + COMPANY SELECT SUCCESS" in text and p.returncode == 0:
        landed = next((l.strip() for l in reversed(text.splitlines()) if l.strip().startswith("http")), "")
        return {"ok": True, "message": "Login worked." + (f" Landed on {landed}" if landed else "")}
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    if "*** FAIL ***" in text:
        i = max(k for k, l in enumerate(lines) if "FAIL" in l)
        msg = " ".join(lines[i + 1:i + 3])
    else:
        msg = lines[-1] if lines else "Login did not finish."
    if "anjaan screen" in msg.lower() and "accounts.margbooks.com" in msg:
        msg = ("MargBooks stayed on the Sign In page after the User ID was typed. Usually MargBooks does not "
               "recognise the User ID (check the email or mobile number in Settings). Screenshot: " + msg.split("artifacts/")[-1])
    return {"ok": False, "message": msg[:400]}


def ai_suggest(line: str, screen: str) -> dict:
    """AI for ONE red line: only the line and the field names of the current screen are sent."""
    M = grammar.Memory()
    names = [f["name"] for f in (M.screens.get(screen) or {}).get("fields", [])]
    s = state.load_settings()
    if s["ai_mode"] == "never":
        return {"ok": False, "msg": "AI is switched off in Settings."}
    # The AI gets the grammar, the screens app memory knows and the fields of the current screen, and may
    # split one free-text line ("Deposit cash in bank: Cr cash, Dr bank, same amount; saves") into steps.
    try:
        ans, tok, cached = state.ai_json(
            "write.lines",
            "Turn one free-text test step into 1-6 steps of this grammar, one step per string:\n"
            "Log in | Open <screen> | Select party \"x\" | Select item \"x\" with qty \"n\", rate \"n\" | "
            "Enter \"value\" in <field> | Set <field> to <value> | Click <button> | Save bill | "
            "Verify \"text on screen\" | Wait <n> seconds.\n"
            "Use only screen names from the screens list and field names from the fields list. "
            "If the step needs a screen or field that is not in those lists, put its name in \"missing\".\n"
            "Reply JSON {\"lines\": [\"...\"], \"missing\": \"\"}. Use {\"lines\": []} when unsure.",
            f"screens: {sorted(M.screens)}\ncurrent screen: {screen or 'none yet'}\nfields: {names}\nstep: {line}", 400)
    except state.AIBlocked as e:
        return {"ok": False, "msg": str(e)}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "msg": "AI could not be reached: " + str(e)[:120]}
    ans = ans or {}
    lines = [str(x).strip() for x in (ans.get("lines") or ([ans["line"]] if ans.get("line") else [])) if str(x).strip()][:6]
    missing = str(ans.get("missing") or "").strip()
    if missing:
        return {"ok": False, "tokens": tok, "msg": f"The agent has not learned “{missing}” yet, so this step cannot be "
                f"automated. Open Learn app and learn that screen, then check this line again."}
    if not lines:
        return {"ok": False, "tokens": tok, "msg": "AI could not map this line confidently. Split it into short steps, "
                "e.g. “Open Payment” / “Set Amount to 500” / “Click Save”."}
    start = [f"Open {screen}"] if screen else []
    results, _ = grammar.parse_all(start + lines, M)
    bad = [ln for ln, r in zip(lines, results[len(start):]) if r["status"] != "ok"]
    if bad:
        return {"ok": False, "tokens": tok, "msg": f"AI suggested “{' / '.join(lines)}”, but “{bad[0]}” does not match "
                f"app memory, so it was not used."}
    return {"ok": True, "rewrite": "\n".join(lines), "tokens": tok, "cached": cached}


def download(kind: str, ident: str) -> tuple[bytes, str, str]:
    """(bytes, filename, content type)"""
    if kind == "bugpack":
        return tests.bug_pack(ident), f"{ident}-bugpack.zip", "application/zip"
    if kind == "report":
        return tests.report_html(ident).encode("utf-8"), f"{ident}-report.html", "text/html; charset=utf-8"
    if kind in ("runreport", "runreport_xlsx"):        # the final report of a whole run (runreport.py)
        from ui_studio import accounts, runreport
        u = me() or {}
        if mode.SERVER and not runreport.can_read(ident, u):
            raise KeyError("That report belongs to another user's run.")
        if kind == "runreport_xlsx":
            return (runreport.xlsx(ident), f"{ident}-report.xlsx",
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
        base = accounts.mail_settings().get("studio_url") or getattr(_req, "base", "")
        return runreport.html(ident, base).encode("utf-8"), f"{ident}-report.html", "text/html; charset=utf-8"
    if kind == "trace":                     # scrubbed: a trace never carries a MargBooks password
        return tests.trace_bytes(ident), f"{ident}-trace.zip", "application/zip"
    if kind == "video":
        return tests.run_file(ident, "run.webm").read_bytes(), f"{ident}-run.webm", "video/webm"
    if kind == "spec":
        return tests.spec_text(ident).encode("utf-8"), f"{ident}.spec.ts", "text/plain; charset=utf-8"
    if kind == "recorder":
        return tests.recorder_for_test(ident).encode("utf-8"), f"{ident}-recorder.json", "application/json"
    raise Bad("Unknown download kind.")


def _q(q, k, d=""):
    return (q.get(k) or [d])[0]


GET = {
    "/api/state": lambda q: get_state(),
    "/api/settings": lambda q: get_settings(),       # a QA sees them too: the shared password is never sent
    "/api/memory": lambda q: memory.rows(_q(q, "screen"), _q(q, "q")),
    "/api/learn/status": lambda q: learn.status(_q(q, "job"), int(_q(q, "since", "0") or 0)),
    "/api/record/feed": lambda q: recorder.feed(_my_recording(_q(q, "session")), int(_q(q, "since", "0") or 0)),
    "/api/replay/status": lambda q: executor.replay_status(_mine(_q(q, "job"))),
    "/api/verify/livefix/status": lambda q: livefix.status(_mine(_q(q, "job"))),
    "/api/fixer/status": lambda q: fixer.status(_my_fix(_q(q, "run"))),
    "/api/fixer/patterns": lambda q: {"patterns": fixer.patterns(include_retired=True)},
    "/api/tests": lambda q: {"tests": tests.list_tests()},
    "/api/tests/open": lambda q: tests.open_test(_q(q, "id")),
    "/api/tests/case": lambda q: tests.case_detail(_q(q, "id")),
    "/api/scripts": lambda q: {"scripts": e2e.list_scripts(tests.module_yaml(_q(q, "module"))),
                               "problem": e2e.setup_problem()},
    "/api/scripts/detail": lambda q: e2e.script_detail(_q(q, "node")),
    "/api/scripts/status": lambda q: e2e.status(_q(q, "job")),
    "/api/scripts/current": lambda q: e2e.current(me() if mode.SERVER else None),
    "/api/track": track_read,
    "/api/scripts/new/status": lambda q: e2e.new_script_status(_q(q, "job")),
    "/api/scripts/source": lambda q: e2e.source(_q(q, "node")),
    "/api/run": lambda q: executor.run_status(_mine(_q(q, "id"))),
    "/api/record/prepare/status": lambda q: record_prepare_status(_q(q, "job")),
    "/api/record/companies/status": lambda q: companies.status(_mine(_q(q, "job"))),
    "/api/record/companies/cached": lambda q: _cached_companies(),
    "/api/me/margbooks/prepared": my_margbooks_prepared,
    "/api/me/margbooks/readiness": my_margbooks_readiness,
    "/api/run/mine": lambda q: {"runs": executor.live_runs(me() if mode.SERVER else None)},
    "/api/runs": lambda q: tests.list_runs(),
    "/api/runs/detail": lambda q: tests.run_detail(_q(q, "id")),
    "/api/tokens": lambda q: state.tokens_report(),
    "/api/auth/state": auth_state,
    "/api/queue": lambda q: executor.queue(),
    "/api/me/browsers": my_browsers,
    "/api/users": _admin(lambda q: {"users": [u | {"invite_open": u["username"] in pend,
                                                   "reset_asked": asks.get(u["username"], {})}
                                              for pend in [accounts.pending_invites()]
                                              for asks in [accounts.reset_ask_details()] for u in accounts.list_users()],
                                    "mail": accounts.mail_settings()}),
    "/api/feedback": feedback_list,
    "/api/feedback/known": lambda q: {"known": feedback.known_issues()},
    "/api/team": _admin(lambda q: team.overview(_q(q, "days", "7"))),
    "/api/team/daily": _admin(lambda q: team.daily(_q(q, "from", ""), _q(q, "to", ""))),
}
PUBLIC = {"/", "/index.html", "/favicon.ico", "/favicon.svg", "/old", "/healthz", "/api/auth/state", "/api/auth/login",
          "/api/auth/invite", "/api/auth/setpw", "/api/auth/forgot"}            # the "set your password" link works before a login


POST = {
    "/api/settings": post_settings,
    "/api/settings/test-login": admin_test_login,
    "/api/learn/start": lambda b: learn.start(),
    "/api/learn/restore": lambda b: learn.restore(),
    "/api/code/read": lambda b: learn.read_code(b.get("web", ""), b.get("api", "")),
    "/api/write/check": lambda b: grammar.check(b.get("lines") or []),
    "/api/write/ai": lambda b: ai_suggest(b.get("line", ""), b.get("screen", "")),
    "/api/write/teach": lambda b: (memory.teach(b.get("term", ""), b.get("screen", ""), b.get("field", "")), {"ok": True})[1],
    "/api/write/untaught": lambda b: {"ok": memory.untaught(b.get("term", ""), b.get("screen", ""))},
    "/api/write/generate": lambda b: script.generate(b.get("name", ""), b.get("module", ""), _author(b),
                                                      b.get("lines") or []),
    "/api/record/start": _no_record_on_server,
    "/api/record/prepare": record_prepare,
    "/api/record/prepare/stop": record_prepare_stop,
    "/api/me/browsers/close": my_browsers_close,
    # the name of a recorded test, step by step like the team's cases (AI; a plain name without AI)
    "/api/record/name": lambda b: naming.suggest(_str(b, "code"), b.get("modules") if isinstance(b.get("modules"), list) else None,
                                                _str(b, "company")),
    "/api/record/stop": lambda b: recorder.stop(_my_recording(b.get("session", "")), _my_secrets(), _my_users()),
    "/api/record/paste": lambda b: recorder.paste(b.get("code", ""), _my_secrets(), b.get("login_test") is True,
                                                  _my_users()),
    "/api/verify": lambda b: _with_own_url(lambda: verify.run(b.get("code", ""), b.get("src", "record"))),
    "/api/verify/apply": lambda b: _with_own_url(lambda: {"code": verify.apply(b.get("code", ""), b.get("ids") or [])}),
    "/api/verify/livefix": lambda b: {"job": livefix.start_all(b.get("code", ""), b["lines"], owner=_owner())
                                      if isinstance(b.get("lines"), list) else
                                      livefix.start(b.get("code", ""), b.get("line", ""), owner=_owner())},
    "/api/replay": lambda b: {"job": executor.start_replay(b.get("code", ""), b.get("name", ""), b.get("module", ""),
                                                           _author(b), owner=_owner(), live=_replay_live(),
                                                           direct_mode=_as_recorded(b))},
    "/api/record/companies": lambda b: record_companies(b),
    "/api/record/companies/stop": lambda b: companies.stop(_mine(_str(b, "job"))),
    "/api/replay/retry": lambda b: {"job": executor.retry(_mine(b.get("job", "")), _str(b, "code"))},
    "/api/companies/add": lambda b: add_company(b.get("name", "")),
    "/api/fixer/start": lambda b: {"run": fixer.start(_mine(b.get("job", "")), b.get("code", ""), b.get("hint", ""))},
    "/api/fixer/stop": lambda b: fixer.stop(_my_fix(b.get("run", ""))) or {"ok": True},
    "/api/fixer/feedback": lambda b: fixer.feedback(_my_fix(b.get("run", "")), bool(b.get("accepted"))),
    "/api/replay/hint": lambda b: executor.fix_with_hint(_mine(b.get("job", "")), b.get("code", ""), b.get("hint", "")),
    "/api/replay/stop": lambda b: executor.stop_replay(_mine(b.get("job", ""))),
    "/api/save": save_test,
    "/api/tests/save-draft": save_draft,
    "/api/scripts/run": lambda b: e2e.start(b.get("node", ""), bool(b.get("headed")), owner=_owner(),
                                            who=_author(b, "who")),
    "/api/scripts/save": lambda b: e2e.save(b.get("node", ""), b.get("text", ""), b.get("hash", "")),
    "/api/scripts/new": lambda b: e2e.new_script_start(b.get("case", ""), _who_key(b)),
    "/api/run": lambda b: {"run_id": executor.start_run(b.get("ids") or [], {
        "video": b.get("video", True), "shots": b.get("shots", True), "bugpack": b.get("bugpack", True),
        "stop_first": b.get("stop_first", False), **_company_choice(b)}, _author(b, "who"), owner=_owner())},
    "/api/run/company-plan": run_company_plan,
    "/api/run/stop": stop_run,
    "/api/run/data-plan": run_data_plan,
    "/api/run/stop-blocker": stop_blocker,
    # accounts
    "/api/me/margbooks": my_margbooks,
    "/api/auth/invite": lambda b: {"email": accounts.invite_user(_str(b, "token")) or ""},
    "/api/auth/setpw": set_password_from_link,
    "/api/auth/forgot": forgot_password,
    "/api/mail": _admin(mail_save),
    "/api/mail/test": _admin(mail_test),
    "/api/me/password": my_password,
    "/api/me/margbooks/test": test_my_login,
    "/api/me/margbooks/prepare": my_margbooks_prepare,
    "/api/me/margbooks/reveal": my_margbooks_reveal,
    "/api/users": _admin(users_save),
    "/api/feedback": feedback_add,
    "/api/track": lambda b: tracker.add(_track_user(), b.get("events")),
    "/api/feedback/update": _admin(feedback_update),
    "/api/feedback/analyze": _admin(feedback_analyze),
    "/api/feedback/apply": _admin(feedback_apply),
    "/api/feedback/reject": _admin(feedback_reject),
    "/api/explain/ai": explain_ai,
}
# Changes the Studio, the shared environment or the app for everybody: admins only (server mode).
for _k in ("/api/settings/test-login", "/api/learn/start", "/api/learn/restore", "/api/code/read",
           "/api/scripts/save", "/api/scripts/new", "/api/scripts/run", "/api/write/untaught", "/api/write/teach"):
    POST[_k] = _admin(POST[_k])


def _page_seen(fn):
    """The Record screen's status poll (api/record/feed) says its page is still open, so the recording is not closed
    as forgotten (sweep_screens_once, 2-Jan-2027). Only after the poll was allowed (the QA's own recording)."""
    def wrapped(q):
        out = fn(q)
        remote_screen.touch((recorder.SESSIONS.get(_q(q, "session")) or {}).get("screen"))
        return out
    return wrapped


GET["/api/record/feed"] = _page_seen(GET["/api/record/feed"])


def safe_next(p: str) -> str:
    """Where the login page may send the browser afterwards (?next=, 2-Jan-2027): only a run report or a test video of
    this Studio, as the run mail and the report link them (<base>/api/download?kind=runreport&id=R-...). Anything else
    is '' (no open redirect: never another site, never another Studio address)."""
    import re
    p, base = str(p or ""), mode.BASE_PATH
    if not p.startswith(base + "/"):
        return ""
    ok = re.fullmatch(r"/api/download\?kind=(?:runreport|runreport_xlsx|video)&id=[A-Za-z0-9_.-]{1,64}", p[len(base):])
    return p if ok else ""



class _HeaderWatch:
    """One watchdog thread for all connections: a handler still reading its request line and headers after its
    deadline gets its socket shut down (which ends the blocked read)."""

    def __init__(self):
        self._lock = threading.Lock()
        self._due: dict = {}          # handler -> deadline (monotonic)
        self._expired: set = set()    # id() of handlers whose deadline passed
        self._thread = None

    def start(self, h, seconds: float) -> None:
        import time
        with self._lock:
            self._expired.discard(id(h))
            self._due[h] = time.monotonic() + seconds
            if self._thread is None or not self._thread.is_alive():
                self._thread = threading.Thread(target=self._loop, name="header-watch", daemon=True)
                self._thread.start()

    def done(self, h) -> bool:
        """Stop watching h. True when its deadline had already passed (its socket was shut down)."""
        with self._lock:
            self._due.pop(h, None)
            if id(h) in self._expired:
                self._expired.discard(id(h))
                return True
            return False

    def _loop(self) -> None:
        import time
        while True:
            time.sleep(0.5)
            now = time.monotonic()
            with self._lock:
                late = [h for h, t in self._due.items() if t <= now]
                for h in late:
                    del self._due[h]
                    self._expired.add(id(h))
            for h in late:
                try:
                    h._header_timeout()
                except Exception:  # noqa: BLE001
                    pass


_header_watch = _HeaderWatch()


class Handler(BaseHTTPRequestHandler):
    server_version = "TestStudio"
    sys_version = ""
    # A client that stops sending (half a request line or headers, or a body shorter than its Content-Length) is
    # dropped: without a socket timeout each such connection held a handler thread (and its body buffer) for ever,
    # and anyone on the network could open many of them without logging in.
    timeout = 60
    BODY_SECONDS = 120   # the whole request body must arrive within this time (a trickle of bytes is dropped too)
    # The request line and all headers must arrive within this time from their first byte. `timeout` is per
    # recv, so without it a client sending one header byte every 30 s held a handler thread for days (slowloris).
    HEADER_SECONDS = 30

    def log_message(self, *a):
        pass

    def handle_one_request(self):
        try:
            first = self.rfile.peek(1)          # waiting for a request on a kept-alive connection: `timeout` applies
        except (TimeoutError, OSError):
            self.close_connection = True
            return
        if not first:
            self.close_connection = True
            return
        _header_watch.start(self, self.HEADER_SECONDS)
        try:
            super().handle_one_request()
        except OSError:
            if not _header_watch.done(self):
                raise
            self.close_connection = True    # cut off at the header deadline (Windows: the read raises, not b"")
        finally:
            _header_watch.done(self)

    def parse_request(self):
        self._t0 = __import__("time").monotonic()     # the access log says how long each request took
        ok = super().parse_request()
        if _header_watch.done(self):                  # the headers were cut off at the deadline: no reply
            self.close_connection = True
            return False
        return ok

    def _header_timeout(self):
        """Called by the header watchdog: the client did not finish its request line and headers in time."""
        import socket
        try:
            self.connection.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass

    def _send(self, code: int, body, ctype="application/json", extra: dict | None = None):
        data = body if isinstance(body, bytes) else str(body).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "same-origin")
        if mode.SECURE_COOKIE:
            self.send_header("Strict-Transport-Security", "max-age=31536000")
        extra = dict(extra or {})
        slide = getattr(self, "_slide", None)
        if slide and "Set-Cookie" not in extra:     # the session moved on: so does the cookie (12 h of inactivity)
            extra.update(self._cookie(slide, accounts.SESSION_HOURS * 3600))
        self._slide = None
        for k, v in extra.items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)
        _access_log(self, code)

    def send_error(self, code, message=None, explain=None):
        """Errors the standard library sends itself (bad request line, unknown method): JSON with the same
        security headers, and in the access log."""
        try:
            self.close_connection = True
            self._json({"error": message or self.responses.get(code, ("Error",))[0]}, code)
        except Exception:  # noqa: BLE001
            pass

    def _no_method(self):
        self._json({"error": "Method not allowed."}, 405)

    do_PUT = do_DELETE = do_PATCH = do_OPTIONS = do_TRACE = do_CONNECT = _no_method

    def do_HEAD(self):
        """Monitoring tools that check with HEAD: /healthz answers; everything else is 405."""
        if urlparse(self.path).path == "/healthz":
            return self._json(self._health())
        return self._no_method()

    @staticmethod
    def _health() -> dict:
        """Public, so only counts: no usernames, no test names. Also what shows a leak early (2-Jan-2027): finished
        processes nobody collected (zombies: about 0 with init: true in docker-compose.yml), the live screens open,
        the recordings going, and how full the disk of the run files is (a warning over 90%, when the disk guard
        deletes old videos of passed tests)."""
        from ui_studio import retention
        q = executor.queue()
        jobs = q.get("jobs") or []
        disk = retention.disk_status(executor.RUNS_DIR)
        zombies = remote_screen.count_zombies()
        warnings = [disk["warning"]] if disk["warning"] else []
        if zombies >= ZOMBIE_WARN:
            warnings.append(f"{zombies} finished processes were not collected (zombies). Is init: true set for the "
                            "Studio in docker-compose.yml?")
        return {"ok": True, "mode": "server" if mode.SERVER else "local", "max_browsers": q.get("max_browsers"),
                "busy": q.get("busy"), "running": sum(1 for j in jobs if not j.get("waiting")),
                "waiting": sum(1 for j in jobs if j.get("waiting")), "zombies": zombies,
                "screens": {**remote_screen.counts(), "recordings": sum(
                    1 for s in list(recorder.SESSIONS.values()) if s.get("screen") and not s.get("stopped"))},
                "disk_used_pct": disk["used_pct"], "warnings": warnings}

    # ---------- server mode: who is asking ----------
    def _token(self) -> str | None:
        from http.cookies import SimpleCookie
        try:
            c = SimpleCookie(self.headers.get("Cookie") or "")
            return c[COOKIE].value if COOKIE in c else None
        except Exception:  # noqa: BLE001
            return None

    def _who(self, path: str) -> bool:
        """Sets the request's user. False (and a reply already sent) when a login is needed."""
        _req.user = None
        self._slide = None
        # the browser runs on the machine that runs the Studio (not through a proxy): a recording window opened
        # here is on this person's own screen, so Record works directly also in team mode
        _req.local = self.client_address[0] in ("127.0.0.1", "::1") and not self.headers.get("X-Forwarded-For")
        proto = (self.headers.get("X-Forwarded-Proto") or ("https" if mode.SECURE_COOKIE else "http")).split(",")[0]
        host = (self.headers.get("X-Forwarded-Host") or self.headers.get("Host") or f"127.0.0.1:{PORT}").split(",")[0]
        _req.ip = (self.headers.get("X-Forwarded-For") or self.client_address[0]).split(",")[0].strip()
        _req.base = f"{proto.strip()}://{host.strip()}{mode.BASE_PATH}"         # the address people open: for "set password" links
        if not mode.SERVER:
            return True
        info: dict = {}
        tok = self._token()
        _req.user = accounts.session_user(tok, info)
        if _req.user and info.get("slid"):
            self._slide = tok
        # the React Studio's built files (its login screen is part of them) load before a login
        if _req.user or path in PUBLIC or path in ("/new", "/new/") or path.startswith(("/assets/", "/new/assets/")):
            return True
        if self._browser_page():
            # a link opened in the browser (the report link of a run mail): the login page, not raw JSON, and after
            # the login the browser goes on to the report (2-Jan-2027). Calls of the Studio page keep the 401.
            nxt = safe_next(mode.BASE_PATH + self.path)
            self._send(302, b"", "text/plain; charset=utf-8",
                       {"Location": f"{mode.BASE_PATH}/" + (f"?next={quote(nxt, safe='')}" if nxt else "")})
            return False
        self._json({"error": "Please log in.", "login": True}, 401)
        return False

    def _browser_page(self) -> bool:
        """The browser opens this address itself (a link, the address bar): a GET that is not a call of the Studio page
        (those send X-Studio) and that the browser marks as a navigation, or that asks for a web page."""
        if self.command != "GET" or self.headers.get("X-Studio"):
            return False
        how = (self.headers.get("Sec-Fetch-Mode") or "").strip().lower()
        if how:
            return how == "navigate"
        return "text/html" in (self.headers.get("Accept") or "").lower()

    def _screen_socket(self, sid: str, scr: dict | None = None, replay: bool = False):
        """WebSocket from the Studio page to a live screen's VNC server (127.0.0.1 only, inside the server): a
        recording's, or a replay's (replay=True, scr given). Only the QA who started it (or an admin) gets it."""
        import base64
        import hashlib
        import socket as _socket
        if not replay:
            try:
                sid = _my_recording(sid)
                scr = (recorder.SESSIONS.get(sid) or {}).get("screen")
            except KeyError:
                scr = None
        key = self.headers.get("Sec-WebSocket-Key", "")
        if not scr or scr.get("closed") or "websocket" not in (self.headers.get("Upgrade") or "").lower() or not key:
            return self._json({"error": "No live recording screen here."}, 404)
        try:
            up = _socket.create_connection(("127.0.0.1", scr["port"]), 5)
        except OSError:
            return self._json({"error": "The recording screen is not answering."}, 502)
        accept = base64.b64encode(hashlib.sha1((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
        proto = (self.headers.get("Sec-WebSocket-Protocol") or "").split(",")[0].strip()
        crlf = "\r\n"
        head = (f"HTTP/1.1 101 Switching Protocols{crlf}Upgrade: websocket{crlf}Connection: Upgrade{crlf}"
                f"Sec-WebSocket-Accept: {accept}{crlf}" + (f"Sec-WebSocket-Protocol: {proto}{crlf}" if proto else "") + crlf)
        self.close_connection = True
        conn = self.connection
        conn.settimeout(None)
        lock = threading.Lock()

        def send(op: int, data: bytes):
            n = len(data)
            hdr = bytes([0x80 | op]) + (bytes([n]) if n < 126 else bytes([126]) + n.to_bytes(2, "big") if n < 65536
                                        else bytes([127]) + n.to_bytes(8, "big"))
            with lock:
                conn.sendall(hdr + data)

        with lock:
            conn.sendall(head.encode())

        # what happened to this connection, for logs/studio_access.log when it ends (a QA whose screen keeps dropping:
        # who closed it, after how long, how much went each way). The first thing that ended it wins: the other side
        # then ends too (the bridge closes it), and that is not the cause. Since 2-Jan-2027 each side says which:
        #   screen-ended            the screen (x11vnc) closed the connection (recv returned nothing)
        #   screen-reset:<errno>    reading from the screen failed (reset, timeout)
        #   send-to-screen-failed:… writing to the screen failed
        #   send-to-page-failed:…   writing to the page failed (it was also written for screen errors before, so the
        #                           4,425 drops of 2-Jan could not be told apart)
        #   page-gone / page-closed-<code> / read-from-page-failed:…   the page side
        stat = {"t0": __import__("time").monotonic(), "down": 0, "up": 0, "why": ""}
        why_lock = threading.Lock()

        def end(why: str, e: OSError | None = None):
            if e is not None:
                import errno as _errno
                why += ":" + (_errno.errorcode.get(e.errno or 0) or type(e).__name__)
            with why_lock:
                stat["why"] = stat["why"] or why

        def pump():                                         # screen -> page
            try:
                while True:
                    try:
                        data = up.recv(65536)
                    except OSError as e:
                        end("screen-reset", e)
                        break
                    if not data:
                        end("screen-ended")
                        break
                    stat["down"] += len(data)
                    try:
                        send(2, data)
                    except OSError as e:
                        end("send-to-page-failed", e)
                        break
            finally:
                try:
                    conn.shutdown(_socket.SHUT_RDWR)
                except OSError:
                    pass

        threading.Thread(target=pump, daemon=True).start()
        alive = {"on": True}

        def keepalive():                                    # a ping every 25 s: no proxy closes a quiet screen
            while alive["on"]:
                __import__("time").sleep(25)
                if not alive["on"]:
                    break
                try:
                    send(9, b"ka")
                except OSError as e:
                    end("send-to-page-failed", e)
                    break

        threading.Thread(target=keepalive, daemon=True).start()
        remote_screen.attach(scr)       # a page is on this screen: a recording with a page open is not "forgotten"
        rf = self.rfile
        try:                                                # page -> screen
            while True:
                h = rf.read(2)
                if len(h) < 2:
                    end("page-gone")
                    break
                op, n = h[0] & 0x0F, h[1] & 0x7F
                if n == 126:
                    n = int.from_bytes(rf.read(2), "big")
                elif n == 127:
                    n = int.from_bytes(rf.read(8), "big")
                mask = rf.read(4) if h[1] & 0x80 else b""
                data = rf.read(n)
                if mask:
                    data = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
                if op == 8:
                    code = int.from_bytes(data[:2], "big") if len(data) >= 2 else 0
                    end(f"page-closed-{code}")
                    break
                if op == 9:
                    try:
                        send(10, data)
                    except OSError as e:
                        end("send-to-page-failed", e)
                        break
                    continue
                if op in (0, 1, 2):
                    stat["up"] += len(data)
                    try:
                        up.sendall(data)
                    except OSError as e:
                        end("send-to-screen-failed", e)
                        break
        except OSError as e:
            end("read-from-page-failed", e)
        finally:
            alive["on"] = False
            remote_screen.detach(scr)
            for x in (up,):
                try:
                    x.close()
                except OSError:
                    pass
            secs = __import__("time").monotonic() - stat["t0"]
            self.command, self.path = "WS", (f"/api/{'replay' if replay else 'record'}/screen end={stat['why'] or '?'} "
                                             f"secs={secs:.1f} down={stat['down']} up={stat['up']}")
            _access_log(self, 101)

    def _same_site(self) -> bool:
        """POSTs come only from the Studio page itself (CSRF): its own header, and the same origin."""
        if not mode.SERVER:
            return True
        if self.headers.get("X-Studio") != "1":
            return False
        origin = self.headers.get("Origin")
        if origin:
            host = (self.headers.get("X-Forwarded-Host") or self.headers.get("Host") or "").split(",")[0].strip()
            return urlparse(origin).netloc == host
        return True

    def _cookie(self, token: str, max_age: int) -> dict:
        # SameSite=Lax (2-Jan-2027, was Strict): the report link of a run mail is opened from the mail site, and the
        # browser did not send a Strict cookie with it, so even a signed-in QA got "Please log in". Lax sends it only
        # when the browser opens a Studio address itself (GET); POSTs from elsewhere still carry no cookie, and every
        # POST also needs the X-Studio header and the same origin (_same_site).
        v = f"{COOKIE}={token}; Path={mode.BASE_PATH or '/'}; HttpOnly; SameSite=Lax; Max-Age={max_age}"
        if mode.SECURE_COOKIE:
            v += "; Secure"
        return {"Set-Cookie": v}

    def _json(self, obj, code=200):
        self._send(code, json.dumps(obj, default=str))

    def _call(self, fn, arg):
        try:
            self._json(fn(arg))
        except Bad as e:
            self._json({"error": str(e)}, 400)
        except Denied as e:
            self._json({"error": str(e)}, 403)
        except (ValueError, state.AIBlocked) as e:
            self._json({"error": str(e)}, 400)
        except KeyError as e:
            self._json({"error": str(e.args[0]) if e.args else "not found"}, 404)
        except Exception:  # noqa: BLE001  (details go to the server log only: exception text can hold a server path)
            ref = __import__("secrets").token_hex(4)
            sys.stderr.write(f"[error {ref}] {self.command} {urlparse(self.path).path}\n" + traceback.format_exc())
            self._json({"error": f"Something went wrong inside Test Studio (error {ref}). Try again; if it keeps "
                                 f"happening, tell the Studio admin (the details are in the server log under {ref})."}, 500)

    _NEW_TYPES = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
                  ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".json": "application/json"}

    def _new_frontend(self, path: str):
        """/new and /new/ (the React Studio's address before it became the default, 23-Dec-2026) go to the default
        address; /new/assets/<file> is still served for a page that was open then."""
        if path in ("/new", "/new/"):
            return self._send(301, b"", "text/plain", {"Location": "./" if path == "/new" else "../"})
        return self._react(path[len("/new/"):])

    def _react(self, rel: str):
        """The React Studio (frontend/web, built to dist/): '' or index.html -> dist/index.html, assets/<file> -> that
        built file. Built files have a content hash in their name, so they may be cached; index.html never is."""
        rel = rel or "index.html"
        dist = (ROOT / "frontend" / "web" / "dist").resolve()
        f = (dist / rel).resolve()
        if dist not in f.parents or not f.is_file():
            if not (dist / "index.html").is_file():
                return self._send(404, b"The new Studio is not built yet: run npm run build in frontend/web.", "text/plain; charset=utf-8")
            return self._json({"error": "not found"}, 404)
        ctype = self._NEW_TYPES.get(f.suffix.lower(), "application/octet-stream")
        extra = {"Cache-Control": "public, max-age=31536000, immutable"} if rel.startswith("assets/") else None
        return self._send(200, f.read_bytes(), ctype, extra)

    def do_GET(self):
        u = urlparse(self.path)
        q = parse_qs(u.query)
        if u.path == "/healthz":
            return self._json(self._health())
        if not self._who(u.path):
            return
        if u.path == "/favicon.ico":
            return self._send(204, b"", "image/x-icon")
        # the default address is the React Studio (23-Dec-2026); the old page stays at /old (no trailing slash: its
        # calls are relative, api/..., so they must resolve beside it)
        if u.path in ("/", "/index.html"):
            if (ROOT / "frontend" / "web" / "dist" / "index.html").is_file():
                return self._react("index.html")
            return self._send(200, (ROOT / "frontend" / "app.html").read_bytes(), "text/html; charset=utf-8")
        if u.path.startswith("/assets/") or u.path == "/favicon.svg":
            return self._react(u.path[1:])
        if u.path == "/old":
            return self._send(200, (ROOT / "frontend" / "app.html").read_bytes(), "text/html; charset=utf-8")
        if u.path == "/old/":
            return self._send(301, b"", "text/plain", {"Location": "../old"})
        if u.path == "/new" or u.path.startswith("/new/"):   # the React Studio's address before it became the default
            return self._new_frontend(u.path)
        if u.path == "/api/record/screen":               # the live recording screen (WebSocket <-> VNC)
            return self._screen_socket(_q(q, "session"))
        if u.path == "/api/replay/screen":               # the live replay screen (WebSocket <-> VNC)
            try:
                scr = (executor.JOBS.get(_mine(_q(q, "job"))) or {}).get("screen")
            except KeyError:
                scr = None
            return self._screen_socket("", scr, replay=True)
        if u.path.startswith("/novnc/"):                  # the noVNC client that shows it
            try:
                data, ctype = remote_screen.novnc_file(u.path[len("/novnc/"):])
            except KeyError:
                return self._json({"error": "not found"}, 404)
            return self._send(200, data, ctype, {"Cache-Control": "max-age=86400"})
        if u.path == "/api/download":
            try:
                data, name, ctype = download(_q(q, "kind"), _q(q, "id"))
                return self._send(200, data, ctype, {"Content-Disposition": f'attachment; filename="{quote(name)}"'})
            except Bad as e:
                return self._json({"error": str(e)}, 400)
            except KeyError as e:
                msg = str(e.args[0]) if e.args else ""
                return self._json({"error": msg if msg.startswith("That ") else "That file does not exist for this run."}, 404)
            except FileNotFoundError:
                return self._json({"error": "That file does not exist for this run."}, 404)
            except Exception:  # noqa: BLE001  (details go to the server log, never a server path to the browser)
                sys.stderr.write(traceback.format_exc())
                return self._json({"error": "The download could not be prepared. Try again in a minute; if it "
                                            "keeps failing, tell the Studio admin (details are in the server log)."}, 500)
        if u.path == "/api/run/shot":
            try:
                return self._send(200, executor.run_shot(_mine(_q(q, "id"))).read_bytes(), "image/png")
            except Exception:  # noqa: BLE001
                return self._send(404, "not found", "text/plain")
        if u.path == "/api/verify/shot":
            try:
                return self._send(200, tests.verify_shot(_q(q, "name")).read_bytes(), "image/png")
            except Exception:  # noqa: BLE001
                return self._send(404, "not found", "text/plain")
        if u.path == "/api/runs/file":
            try:
                p = tests.run_shot_file(_q(q, "id"), _q(q, "name"))      # step screenshots only
                return self._send(200, p.read_bytes(), "image/png")
            except Exception:  # noqa: BLE001
                return self._send(404, "not found", "text/plain")
        if u.path == "/api/scripts/shot":                              # a running script's step screenshot
            try:
                return self._send(200, e2e.shot_file(_q(q, "job"), _q(q, "name")).read_bytes(), "image/png")
            except Exception:  # noqa: BLE001
                return self._send(404, "not found", "text/plain")
        if u.path == "/api/tests":
            return self._tests_list()
        fn = GET.get(u.path)
        if not fn:
            return self._json({"error": "not found"}, 404)
        self._call(fn, q)

    def _tests_list(self):
        """/api/tests: the list's JSON is encoded (and gzipped) once per list, not on every request of the team."""
        try:
            raw, gz = tests.list_tests_body()
        except Exception:  # noqa: BLE001
            return self._call(GET["/api/tests"], {})
        if gz and "gzip" in (self.headers.get("Accept-Encoding") or "").lower():
            return self._send(200, gz, extra={"Content-Encoding": "gzip", "Vary": "Accept-Encoding"})
        return self._send(200, raw, extra={"Vary": "Accept-Encoding"})

    def do_POST(self):
        path = urlparse(self.path).path
        if not self._same_site():
            return self._json({"error": "Request refused (not from the Test Studio page)."}, 403)
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = -1
        if n < 0:
            self.close_connection = True
            return self._json({"error": "Bad Content-Length."}, 400)
        if n > MAX_BODY:
            self._drain(n)
            self.close_connection = True
            return self._json({"error": "Request too large (the limit is 20 MB)."}, 413)
        if path not in ("/api/auth/login", "/api/auth/logout") and not self._who(path):
            self.close_connection = True          # the body was not read: only a logged-in user's body is
            return
        raw = self._read_body(n)
        if raw is None:                           # the client stopped sending: drop it
            self.close_connection = True
            return
        try:
            body = json.loads(raw or b"{}") if n else {}
        except ValueError:
            return self._json({"error": "Request was not valid JSON."}, 400)
        if not isinstance(body, dict):
            return self._json({"error": "Request must be a JSON object."}, 400)
        if path == "/api/auth/login":
            return self._login(body)
        if path == "/api/auth/logout":
            accounts.logout(self._token())
            return self._send(200, json.dumps({"ok": True}), extra=self._cookie("", 0))
        fn = POST.get(path)
        if not fn:
            return self._json({"error": "not found"}, 404)
        self._call(lambda b: fn(check_body_types(b)), body)

    def _read_body(self, n: int) -> bytes | None:
        """The request body, or None when the client does not send all of it within BODY_SECONDS."""
        import time as _t
        if not n:
            return b""
        end = _t.time() + self.BODY_SECONDS
        parts, left = [], n
        try:
            while left > 0:
                if _t.time() > end:
                    return None
                chunk = self.rfile.read1(min(left, 1 << 20)) if hasattr(self.rfile, "read1") else self.rfile.read(min(left, 1 << 16))
                if not chunk:
                    return None
                parts.append(chunk)
                left -= len(chunk)
        except (TimeoutError, OSError):
            return None
        return b"".join(parts)

    def _drain(self, n: int, limit: int = 4 * MAX_BODY):
        """Read (and drop) a refused body, so the browser gets the 413 reply instead of a reset connection."""
        left = min(n, limit)
        try:
            self.connection.settimeout(15)
            while left > 0:
                chunk = self.rfile.read(min(left, 1 << 20))
                if not chunk:
                    break
                left -= len(chunk)
        except Exception:  # noqa: BLE001
            pass

    def _login(self, b: dict):
        if not mode.SERVER:
            return self._json({"ok": True, "user": None})
        try:
            # the address the person comes from (Caddy puts it first in X-Forwarded-For): a lock-out is per
            # e-mail and address, so nobody can lock an admin out from somewhere else
            ip = (self.headers.get("X-Forwarded-For") or self.client_address[0]).split(",")[0].strip()
            token, user = accounts.login(b.get("username", ""), b.get("password", ""), ip=ip)
        except accounts.AuthError as e:
            return self._json({"error": str(e)}, 401)
        except Exception:  # noqa: BLE001
            sys.stderr.write(traceback.format_exc())
            return self._json({"error": "Wrong username or password."}, 401)
        self._send(200, json.dumps({"ok": True, "user": user}), extra=self._cookie(token, accounts.SESSION_HOURS * 3600))


_log_lock = threading.Lock()


def _elapsed_ms(h) -> str:
    t0 = getattr(h, "_t0", None)
    return f"{int((__import__('time').monotonic() - t0) * 1000)}ms" if t0 is not None else "-"


def _access_log(h, code: int):
    """logs/studio_access.log: time, user, method, path (no query: it can hold ids only, but keep it short)."""
    if not mode.SERVER:
        return
    try:
        line = (f"{__import__('time').strftime('%Y-%m-%d %H:%M:%S')}\t{h.client_address[0]}\t"
                f"{(me() or {}).get('username', '-')}\t{h.command}\t{urlparse(h.path).path}\t{code}\t"
                f"{_elapsed_ms(h)}\n")
        from ui_studio import retention
        f = ROOT / "logs" / "studio_access.log"
        with _log_lock:
            f.parent.mkdir(exist_ok=True)
            retention.rotate(f)             # over 20 MB: .1, .2, .3 kept (2-Jan-2027; before, only .1)
            with f.open("a", encoding="utf-8") as fh:
                fh.write(line)
    except Exception:  # noqa: BLE001
        pass


def _live_paths() -> set[str]:
    """Run files in use now, never deleted: the folders of runs, replays, tools, live fixes, script runs and company
    openings still going, and the code files of recordings still going."""
    from ui_studio import e2e
    out = set()
    for jobs in (executor.JOBS, e2e.JOBS):
        for j in list(jobs.values()):
            if j.get("dir") and j.get("state") in ("queued", "running", "fixing"):
                out.add(str(j["dir"]))
    out |= {str(j["dir"]) for j in list(PREP_JOBS.values()) if j.get("dir") and j.get("state") == "running"}
    out |= {str(s["file"]) for s in list(recorder.SESSIONS.values()) if s.get("file")}
    return out


def _cleanup_old_runs():
    """Server mode: once a day the run files past their time go (the 30-day limit STUDIO_KEEP_RUN_DAYS, then
    retention.prune: the last 2 runs of each test, 7 days for other folders, traces only of failed tests, the click
    tracking and the access log); once an hour the disk guard looks at the disk (retention.disk_guard)."""
    import time as _t
    from ui_studio import retention
    last = 0.0
    while True:
        if _t.time() - last >= 86400:
            last = _t.time()
            try:
                gone = cleanup_old_runs_once()
                r = retention.prune(executor.RUNS_DIR, live=_live_paths())
                n = {k: len(v) for k, v in r.items() if isinstance(v, list) and v}
                if gone or n:
                    print(f"[retention] over {mode.KEEP_RUN_DAYS} days: {len(gone)} folders; {n}; "
                          f"{r['freed'] / 2 ** 20:.0f} MB freed", flush=True)
            except Exception:  # noqa: BLE001  (the next day tries again)
                sys.stderr.write("[retention] " + traceback.format_exc())
        try:
            g = retention.disk_guard(executor.RUNS_DIR, live=_live_paths())
            if g["videos"]:
                print(f"[retention] disk {g['disk']['used_pct']}% full: videos of {len(g['videos'])} passed runs "
                      f"deleted ({g['freed'] / 2 ** 20:.0f} MB)", flush=True)
        except Exception:  # noqa: BLE001
            sys.stderr.write("[retention] " + traceback.format_exc())
        _t.sleep(3600)


def cleanup_old_runs_once(root: Path | None = None, days: int | None = None) -> list[str]:
    """Delete run folders older than `days` (STUDIO_KEEP_RUN_DAYS). 0 or less: keep everything. Never a folder
    younger than a day, never the folder of a run or replay that is still going, and never a run attached to a bug
    report (retention.expire). Returns what was deleted."""
    from ui_studio import retention
    days = mode.KEEP_RUN_DAYS if days is None else days
    return retention.expire(root or executor.RUNS_DIR, days, live=_live_paths())


ZOMBIE_WARN = 100            # /healthz warns from this many uncollected processes (init: true keeps it near 0)


def sweep_screens_once(now: float | None = None) -> list[str]:
    """Close forgotten recordings (2-Jan-2027). Before, the 90-minute check ran only when someone opened a new screen,
    so a recording left open (tab closed without Stop) kept its MargBooks login and one of the recording places as
    long as nobody recorded. Now, every minute (_sweep_screens):
      * a recording older than remote_screen.IDLE_LIMIT (90 minutes) is closed, as before;
      * a recording whose page is gone (no live-screen WebSocket and no Record status poll for
        remote_screen.PAGE_GONE, 10 minutes) is closed.
    Closing is what Home > My browsers does: recorder.stop, then the screen. Other screens (replays, a company created
    by hand) keep the 90-minute rule; a run's screen is closed by its run. Returns the recordings closed."""
    import time as _t
    now = _t.time() if now is None else now
    closed = []
    for sid, s in list(recorder.SESSIONS.items()):
        scr = s.get("screen")
        if not scr or scr.get("closed"):
            continue                # a recording on the QA's own PC has no screen here: its window is theirs
        age, idle = now - float(scr.get("t0") or now), remote_screen.page_idle(scr, now)
        if age <= remote_screen.IDLE_LIMIT and idle <= remote_screen.PAGE_GONE:
            continue
        try:
            recorder.stop(sid)
        except Exception:  # noqa: BLE001  (nothing recorded: the window still closes)
            recorder.SESSIONS.pop(sid, None)
        remote_screen.close_screen(scr)
        closed.append(sid)
        print(f"[screens] closed a forgotten recording of {s.get('owner') or '?'} "
              f"({'open 90 minutes' if age > remote_screen.IDLE_LIMIT else f'page gone {idle / 60:.0f} minutes'})",
              flush=True)
    remote_screen.reap(now)
    return closed


def _sweep_screens():
    """Server mode: forgotten recordings are looked for every minute (sweep_screens_once)."""
    import time as _t
    while True:
        _t.sleep(60)
        try:
            sweep_screens_once()
        except Exception:  # noqa: BLE001  (the next minute tries again)
            sys.stderr.write("[screens] " + traceback.format_exc())


def _quiet(fn):
    try:
        fn()
    except Exception:  # noqa: BLE001
        pass


def main():
    from ui_studio import envs
    envs.apply_active()
    try:
        settings.validate()
    except RuntimeError as e:      # a new PC has no .env yet; the Settings screen is where it is filled in
        print("\n  Note: login details are not set yet (" + str(e).splitlines()[0] + ").")
        print("  Open Settings in the UI and fill them in.")
    # Warm the test list in the background: the first parse of 3,000+ cases takes seconds.
    threading.Thread(target=lambda: _quiet(tests.list_tests), daemon=True).start()
    if mode.SERVER:
        if not any(u["role"] == "admin" and not u["disabled"] for u in accounts.list_users()):
            print("\n  No Studio admin yet. Make one first:\n    python -m ui_studio.accounts add <username> --admin\n")
            sys.exit(2)
        threading.Thread(target=_cleanup_old_runs, daemon=True).start()
        threading.Thread(target=_sweep_screens, name="screen-sweep", daemon=True).start()
    srv = ThreadingHTTPServer((mode.HOST, PORT), Handler)
    srv.daemon_threads = True
    url = f"http://{'localhost' if mode.HOST in ('127.0.0.1', '0.0.0.0') else mode.HOST}:{PORT}"
    kind = "server mode (team, login required)" if mode.SERVER else "local mode (this PC only)"
    print(f"\n{'=' * 52}\n  MargBooks Test Studio is running, {kind}\n  {url}\n  Press Ctrl+C to stop\n{'=' * 52}\n")
    if not mode.SERVER:
        threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n  Stopped.")


if __name__ == "__main__":
    main()
