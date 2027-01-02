"""
Replay, AI auto-fix and Run for Test Studio.

The browser part is ONE function (_play). It uses the project's own login, safety
guards, netguard and StepRunner, exactly like the old UI runner did, and adds: per-step status,
per-step screenshots, video and trace. Everything around it (job state, fix loop,
database, reports) is plain Python and does not need a browser.
"""
from __future__ import annotations

import itertools
import json
import os
import re
import shutil
import threading
import time
import traceback
import uuid
from contextlib import contextmanager
from pathlib import Path

from config.settings import ROOT, settings
from ui_studio import memory, script, state, verify

JOBS: dict[str, dict] = {}
_browser_lock = threading.Lock()      # kept for callers/tests that used it; runs now take a slot (_slot)
RUNS_DIR = ROOT / "artifacts" / "studio"


# ================================================================== who may use a browser now

_slot_cv = threading.Condition()
_busy: dict = {"n": 0, "mb": {}, "co": set()}       # mb: MargBooks login -> Studio users running with it
_holders: dict = {"mb": {}, "co": {}}     # login / company -> the jobs that have a browser with it (what a waiting run waits for)


class Stopped(Exception):
    """The run was stopped by its owner (or an admin)."""


class SignInFailed(RuntimeError):
    """MargBooks sign-in failed (str() is plain words for the QA)."""


class WorkerFailed(RuntimeError):
    """The run process ended with an error before it had a result (str() is that error, without a traceback)."""


def _plain_login_error(e: Exception | None) -> str:
    msg = str(e or "")
    first = msg.strip().splitlines()[0] if msg.strip() else "no reason given"
    if "not answering" in first or "MargBooks opened this login on" in msg:
        # a network block or another server than the App URL: the login itself is fine, trying again changes nothing
        return "MargBooks login stopped: " + (msg.strip() if "MargBooks opened this login on" in msg else first)
    company = str(getattr(settings, "COMPANY", "") or "").strip()
    if "Organisation List" in msg or "Organisation" in first:
        return (f"MargBooks login failed: the company {company or '(none set)'} did not open from the Organisation "
                "List (MargBooks was slow or the company is not in your list). Try again; if it keeps failing, "
                "check your MargBooks login in Settings.")
    if "PASS/PIN" in msg or "password" in msg.lower():
        return "MargBooks login failed: the password or PIN was not accepted. Check your MargBooks login in Settings."
    return f"MargBooks login failed: {first[:200]}. Try again; if it keeps failing, check your MargBooks login in Settings."


SIGN_IN_TRY_LIMIT = 150   # seconds one MargBooks sign-in try may take in all (its many waits are cut to this)


def _sign_in(ctx, on_log, tries: int = 2, stop: threading.Event | None = None, saved: bool = False):
    """Log in to MargBooks. A busy MargBooks sometimes does not open the company on the first try (the click on
    the Organisation List lands while the app is still loading), so one more try is made with a fresh page.
    Each try has a time limit (SIGN_IN_TRY_LIMIT) and ends at once when Stop is pressed: a hanging sign-in held
    the shared MargBooks login for 14 minutes, with other QAs' runs waiting behind it."""
    from framework.auth import login, LoginBlocked, LoginStopped, WrongAppHost, time_limit
    last = None
    for k in range(tries):
        if stop is not None and stop.is_set():
            raise Stopped("Stopped by the user while signing in.")
        if k:
            on_log(f"Signing in again, try {k + 1} of {tries}…")
        page = ctx.new_page()
        try:
            with time_limit(SIGN_IN_TRY_LIMIT, stop):
                return login(page, try_saved=True, log=on_log) if saved and not k else login(page, log=on_log)
        except LoginStopped as e:
            raise Stopped("Stopped by the user while signing in.") from e
        except WrongAppHost as e:          # another server than the App URL: trying again changes nothing
            raise SignInFailed(str(e)) from e
        except LoginBlocked as e:
            last = e
            on_log(f"Sign-in try {k + 1} failed: {str(e).strip().splitlines()[0] if str(e).strip() else e!r}"
                   + (" Trying once more…" if k + 1 < tries else ""))
            try:
                page.close()
            except Exception:  # noqa: BLE001
                pass
    raise SignInFailed(_plain_login_error(last)) from last


def _session_alive(bp, app_ready) -> bool:
    """Is the app still open in this page? A busy server can take more than a few seconds to show the header
    again (the first check used 4 s and logged "Session ended" right after a good sign-in, and the needless
    second sign-in then landed on margbooks.com/login). Wait longer, and load the dashboard once before saying
    the session ended."""
    if app_ready(bp.page, 4000) or app_ready(bp.page, 20000):
        return True
    url = str(getattr(bp.page, "url", "") or "")
    if "/login" in url or "accounts." in url:
        return False
    try:
        bp.page.goto(f"{settings.BASE_URL.rstrip('/')}/dashboard", wait_until="domcontentloaded", timeout=60000)
    except Exception:  # noqa: BLE001
        return False
    return app_ready(bp.page, 30000)


def _case_company_parts(case: dict) -> tuple[str, str]:
    """(company name as written, branch code) the case opens ('' when none). The branch code (2-Jan-2027) tells two
    companies with the same name apart: from its use_company step, the case, or a recorded script's
    '// studio: branch CODE' line."""
    name, code = "", ""
    for st in case.get("steps") or []:
        if st.get("action") == "use_company" and st.get("value"):
            name, code = str(st["value"]).strip(), str(st.get("branch_code") or "").strip()
            break
    if not name and case.get("company"):         # a recorded script run as recorded (direct.py)
        name = str(case["company"]).strip()
    if not name:
        name = str(((case.get("ver") or {}).get("company")) or "").strip()
    if not code:
        code = str(case.get("branch_code") or "").strip() or direct_branch(str(case.get("direct_code") or ""))
    if case.get("_run_company"):          # a run in the QA's own company (company_mode.py): that one, by its name
        code = ""
    return name, " ".join(code.split())


def _case_company(case: dict) -> str:
    """Which company a case runs in, for putting tests of one company together (order_for_run, _groups)."""
    name, code = _case_company_parts(case)
    return name.lower() + (f" #{code.lower()}" if code else "")


def company_lock(owner: dict | None, case: dict) -> tuple[str, str]:
    """(lock key, the company in words) of "one run per company" (2-Jan-2027). Tests change a company's settings and
    data, so two runs in the SAME company wait for each other; but QAs on different MargBooks accounts (their own URL
    and login) have their own copies of "QA GST Chemist" and run at the same time. The key is the MargBooks server +
    the company's ID (pre can be a copy of prod with the same IDs, so the server is part of it). ID not known yet:
    server + branch code, else server + login + name. The same login always waits anyway (the "mb" lock)."""
    from urllib.parse import urlparse
    name, code = _case_company_parts(case)
    if not name and not code:
        return "", ""
    try:
        from framework.qa_company import BY_TRADE
        name = BY_TRADE.get(name.lower(), name)       # "chemist" opens QA Chemist
    except Exception:  # noqa: BLE001
        pass
    o = owner or {}
    url = str(o.get("mb_url") or settings.BASE_URL or "")
    login = str(o.get("mb_user") or settings.USER or "").strip().lower()
    host = (urlparse(url).hostname or url).strip().lower()
    shown = name + (f" (branch code {code})" if code else "")
    try:
        from ui_studio import qa_ids
        cid = qa_ids.company_id(url, login, name, code)
    except Exception:  # noqa: BLE001  (an unreadable cache: ID not known)
        cid = ""
    if cid:
        return f"{host}|id:{cid}", shown
    if code:
        return f"{host}|code:{code.lower()}", shown
    return f"{host}|login:{login}|name:{name.lower()}", shown


# MargBooks opens the company a login used last. Which company the Studio's own browser last left each login in
# (login -> (company, time)). Only a passed run counts; anything unsure forgets it, and it is trusted only for
# LAST_CO_TTL seconds because the QA may also open MargBooks by hand. 2-Jan-2027: Record > prepare no longer skips its
# opening on it (a company switched by hand made it stale, and the recording then opened the old company); it always
# opens the company, which is quick with a reused sign-in, and saves the sign-in with that company in it.
LAST_CO: dict[str, tuple[str, float]] = {}
LAST_CO_TTL = 600


def note_company(job: dict, case: dict, res: dict | None) -> None:
    mb = str((job.get("_owner") or {}).get("mb_user") or "")
    if not mb:
        return
    co = next((str(st["value"]).strip() for st in case.get("steps") or []
               if st.get("action") == "use_company" and st.get("value")), "") or str(case.get("company") or "").strip()
    if co and (res or {}).get("outcome") == "passed":
        LAST_CO[mb] = (co, time.time())
    else:
        LAST_CO.pop(mb, None)


def login_is_in(mb: str, co: str) -> bool:
    got = LAST_CO.get(mb or "")
    return bool(got and got[0] == co and time.time() - got[1] < LAST_CO_TTL)


_tickets = itertools.count()
# ticket -> (MargBooks login, company lock key, the company in words) of runs waiting for a browser, oldest first
_waiting: dict = {}


def _margbooks_login_of(username: str) -> str:
    try:
        from ui_studio import accounts
        creds = accounts.margbooks_login(username)
    except Exception:  # noqa: BLE001
        return ""
    return str(creds[0]) if creds and creds[0] else ""


def recording_of(mb: str) -> dict | None:
    """An open recording window signed in with this MargBooks login ({id, owner, t0}), or None (2-Jan-2027).
    MargBooks allows one session per login: a run or a company opening with the same login signs the recording out
    (or the other way round), so they wait for the QA to press Stop on Record. A window records with the MargBooks
    login of the Studio user who started it (server._no_record_on_server keeps it in the session as mb_user)."""
    want = str(mb or "").strip().lower()
    if not want:
        return None
    try:
        from ui_studio import recorder
    except Exception:  # noqa: BLE001
        return None
    for sid, s in list(recorder.SESSIONS.items()):
        if not isinstance(s, dict) or s.get("stopped"):
            continue
        try:
            if s.get("proc") is not None and s["proc"].poll() is not None:
                continue                                  # the window was closed (codegen ended)
        except Exception:  # noqa: BLE001
            continue
        login = s.get("mb_user")
        if login is None and s.get("owner"):              # a session kept without it: the owner's login
            login = _margbooks_login_of(str(s["owner"]))
        if login and str(login).strip().lower() == want:
            return {"id": sid, "owner": str(s.get("owner") or ""), "t0": s.get("t0")}
    return None


def _blocked(mb: str, co: str, me_: str, co_name: str = "") -> str:
    """Why a run with this login and company (its lock key, company_lock) cannot have a browser now ('' = it can)."""
    from ui_studio import mode
    rec = recording_of(mb) if mb else None
    if rec:
        if not rec["owner"] or rec["owner"] == me_ or not me_:
            return ("your recording window is open with this MargBooks login: press Stop on Record (or close it "
                    "under Home > My browsers) to let this start; one MargBooks login can be signed in only once")
        return (f"a recording window of {rec['owner']} is open with the same MargBooks login; it starts when that "
                "recording is stopped (one MargBooks login can be signed in only once)")
    if _busy["n"] >= mode.MAX_BROWSERS:
        return "all browsers of the Studio are busy"
    if mb and _busy["mb"].get(mb):
        others = sorted({u for u in _busy["mb"][mb] if u and u != me_})
        return ("another run started with your Studio login (maybe in another tab or by someone sharing it) is "
                "using your MargBooks login; one MargBooks login can be signed in only once at a time" if not others
                else f"another run ({', '.join(others)}) is using the same MargBooks login")
    if co and co in _busy["co"]:
        return f"another run is using {co_name or 'the same company'} (the same company of the same MargBooks account)"
    return ""


@contextmanager
def _slot(job: dict, case: dict):
    """A browser for this case. Waits while (a) all browsers of this machine are busy, (b) the same MargBooks
    login is in use (a second login of one user logs the first one out), or a recording window is open with it,
    (c) another run is in the same company of the same MargBooks account (tests change that company's settings and
    data; company_lock). Local mode: one browser at a time, as before."""
    from ui_studio import mode
    owner = job.get("_owner") or {}
    mb, me_ = owner.get("mb_user", ""), owner.get("username", "")
    co, co_name = company_lock(job.get("_owner"), case)
    stop = job.get("_stop")
    t_wait = time.time()
    with _slot_cv:
        ticket = next(_tickets)
        _waiting[ticket] = (mb, co, co_name)
        try:
            while True:
                if stop is not None and stop.is_set():
                    job.pop("waiting", None)
                    raise Stopped("Stopped before it started.")
                why = _blocked(mb, co, me_, co_name)
                if not why:
                    # first come, first served: a run that started waiting earlier and could start now goes first
                    ahead = [w for t, w in _waiting.items() if t < ticket and not _blocked(w[0], w[1], "", w[2])]
                    if (any((mb and w[0] == mb) or (co and w[1] == co) for w in ahead)
                            or _busy["n"] + len(ahead) >= mode.MAX_BROWSERS):
                        why = "runs started earlier go first"
                if not why:
                    break
                job["waiting"] = why
                job["title"] = "Waiting: " + why
                job["blocker"] = blocker_of(job, mb, co)    # what it waits for, and what stopping that would do
                if job.get("_max_wait") and time.time() - t_wait > job["_max_wait"]:
                    job.pop("waiting", None)     # a quick check (Test my login) does not wait behind long runs
                    raise Stopped("Busy: " + why)
                _slot_cv.wait(timeout=5)
        finally:
            _waiting.pop(ticket, None)
            _slot_cv.notify_all()
        _busy["n"] += 1
        if mb:
            _busy["mb"].setdefault(mb, []).append(me_)
            _holders["mb"].setdefault(mb, []).append(job)
        if co:
            _busy["co"].add(co)
            _holders["co"].setdefault(co, []).append(job)
        job.pop("waiting", None)
        job.pop("blocker", None)
        # a run that waited, or one that never waited and still shows the "Queued" it was created with, now has a
        # browser: say so (a "Queued" title next to a running timer and REC mixes the two signals)
        if str(job.get("title", "")).startswith(("Waiting", "Queued")):
            job["title"] = job.get("next_title") or "Starting the browser…"
    job["waited"] = round(job.get("waited", 0) + time.time() - t_wait, 1)
    job["_t_start"] = time.time()                     # the run timer counts only time with a browser
    try:
        yield
    finally:
        job["_acc"] = job.get("_acc", 0.0) + time.time() - job.pop("_t_start", time.time())
        with _slot_cv:
            _busy["n"] -= 1
            if mb and mb in _busy["mb"]:
                try:
                    _busy["mb"][mb].remove(me_)
                except ValueError:
                    pass
                if not _busy["mb"][mb]:
                    del _busy["mb"][mb]
            _busy["co"].discard(co)
            for k, key in (("mb", mb), ("co", co)):
                if key and job in _holders[k].get(key, []):
                    _holders[k][key].remove(job)
                    if not _holders[k][key]:
                        del _holders[k][key]
            _slot_cv.notify_all()


def _job_text(j: dict, waiting: bool = True) -> tuple[str, str]:
    """(what the job is doing, what stopping it does) in the QA's words. waiting=False: for the Home screen's list of
    browsers on the QA's login (no run of theirs waits for it), without the "Your waiting run then starts" ending."""
    what, stop = _job_text_raw(j)
    if not waiting:
        stop = stop.replace(" Your waiting run then starts; a test", " A test").replace(" Your waiting run then starts.", "")
    return what, stop


def _job_text_raw(j: dict) -> tuple[str, str]:
    kind, tool = j.get("kind"), j.get("tool")
    if kind == "prepare":
        return (f"Opening “{j.get('company', '')}” for your recording (the Record button signs in and opens the "
                f"company first, so the recording starts in it).",
                "Nothing is lost and nothing in MargBooks changes: opening a company saves nothing. The browser closes "
                "within a few seconds. Press Record again to open the company. Your waiting run then starts.")
    if kind == "replay":
        return (f"Replay of “{str(j.get('title') or '')[:120]}”.",
                "The replay stops at its next step; its clean-up and the Control Room put-back still run (at most "
                f"{STOP_GRACE} s), so the company is left as it was. This replay gives no result. Your waiting run then starts.")
    if kind == "run":
        cur = j.get("current") or {}
        return (f"Your run “{str(j.get('title') or '')[:120]}” ({j.get('done', 0)} of {j.get('total', 0)} tests done"
                + (f", now {cur.get('id')}" if cur.get("id") else "") + ")",
                "The test running now stops at its next step; its clean-up and the Control Room put-back still run, so "
                "the company is left as it was. Tests of that run not started yet are not run. Your waiting run then starts.")
    if kind == "tool" and tool == "prepare":
        made = failed = 0
        try:
            d = json.loads((Path(j["dir"]) / "prepare.json").read_text(encoding="utf-8"))
            made, failed = len(d.get("created") or []), len(d.get("failed") or {})
        except (OSError, ValueError, KeyError):
            pass
        return (f"Prepare login: creating the QA companies your MargBooks login does not have ({made} made, "
                f"{failed} could not be made so far). It started by itself when the login was saved.",
                "The companies already made stay. The ones not made yet are not created now (Settings > My MargBooks "
                "login > Prepare again, any time later). Nothing else is changed. Your waiting run then starts; a test "
                "whose company is missing says so.")
    if kind == "tool" and tool == "list":
        return ("Reading the company list of your MargBooks login.", "Nothing is lost: the list is read again when needed. Your waiting run then starts.")
    if kind == "tool" and tool == "create":
        return (f"The Create Company window for “{j.get('new_name', '')}”.",
                "The window closes: a company not saved yet is not created. Your waiting run then starts.")
    return (f"{str(kind or 'A job').capitalize()}: {str(j.get('title') or '')[:120]}",
            "Its browser closes at its next step. Your waiting run then starts.")


REC_WHAT = "Your recording window (Record screen), signed in with this MargBooks login."
REC_STOP = ("The recording window closes. Steps recorded so far that were not saved as a test are lost: to keep them, "
            "go to Record and press Stop there instead. Your waiting run then starts.")


def blocker_of(job: dict, mb: str, co: str) -> dict | None:
    """What a waiting run waits for (an open recording window of the same MargBooks login first, then a job with the
    same login, then one in the same company: co is the company lock key), for the Run screen."""
    me_ = str((job.get("_owner") or {}).get("username") or "")
    rec = recording_of(mb) if mb else None
    if rec:
        his = rec["owner"]
        return {"id": "rec:" + rec["id"], "kind": "recording", "tool": "",
                "what": REC_WHAT if (not his or his == me_) else f"The recording window of {his}, signed in with the "
                                                                 f"same MargBooks login.",
                "stop": REC_STOP, "mine": (not me_ and not his) or me_ == his,
                "since": round(time.time() - float(rec.get("t0") or time.time()))}
    other = next((j for j in _holders["mb"].get(mb, []) if j is not job), None) if mb else None
    if other is None and co:
        other = next((j for j in _holders["co"].get(co, []) if j is not job), None)
    if other is None:
        return None
    what, stop = _job_text(other)
    his = str((other.get("_owner") or {}).get("username") or "")
    return {"id": other.get("id", ""), "kind": other.get("kind", ""), "tool": other.get("tool", ""),
            "what": what, "stop": stop, "mine": (not me_ and not his) or me_ == his,
            "since": round(time.time() - float(other.get("_t_start") or other.get("created") or time.time()))}


def stop_blocker(rid: str, by: str, admin: bool = False) -> dict:
    """Stop what the run `rid` waits for: only a job of the same Studio user (or by an admin)."""
    j = JOBS.get(rid)
    b = (j or {}).get("blocker")
    if not j or not b:
        return {"ok": True, "stopped": "", "note": "Nothing to stop: the run is not waiting for another job."}
    if str(b.get("id") or "").startswith("rec:"):        # an open recording window of the same login (2-Jan-2027)
        from ui_studio import recorder
        sid = b["id"][4:]
        s = recorder.SESSIONS.get(sid)
        if not s:
            return {"ok": True, "stopped": "", "note": "That recording window has already closed."}
        if not (b.get("mine") or admin):
            raise PermissionError("That recording belongs to another Studio user: only they (or an admin) can close it.")
        try:
            recorder.stop(sid)
        except Exception:  # noqa: BLE001  (nothing recorded: the window still closes)
            recorder.SESSIONS.pop(sid, None)
            if s.get("screen"):
                from ui_studio import remote_screen
                remote_screen.close_screen(s.get("screen"))
        with _slot_cv:
            _slot_cv.notify_all()
        return {"ok": True, "stopped": b["what"], "note": b["stop"]}
    other = JOBS.get(b["id"])
    if not other or other.get("state") not in ("queued", "running"):
        return {"ok": True, "stopped": "", "note": "That job has already ended."}
    if not (b.get("mine") or admin):
        raise PermissionError("That job belongs to another Studio user: only they (or an admin) can stop it.")
    if other.get("kind") == "run":
        stop_run(other["id"], by)
    else:
        ev = other.get("_stop")
        if ev is None:
            raise PermissionError("That job cannot be stopped from here.")
        ev.set()
        other["stopped_by"] = by
    with _slot_cv:
        _slot_cv.notify_all()
    return {"ok": True, "stopped": b["what"], "note": b["stop"]}


def _ago(secs: float) -> str:
    secs = max(0, int(secs))
    return f"{secs} s" if secs < 90 else (f"{secs // 60} min" if secs < 5400 else f"{secs // 3600} h {secs % 3600 // 60} min")


def login_browsers(mb: str, viewer: str) -> list[dict]:
    """Home screen: every browser that is signed in now with this MargBooks login (runs, replays, Record's company
    opening, Prepare login...), with what it does, why it is running and what closing it would do. One MargBooks
    login can be signed in only once: while one of these is open, the QA's next run or recording waits for it."""
    with _slot_cv:
        held = list(_holders["mb"].get(mb, [])) if mb else []
    out, seen = [], set()
    for j in held:
        if id(j) in seen:
            continue
        seen.add(id(j))
        what, stop = _job_text(j, waiting=False)
        his = str((j.get("_owner") or {}).get("username") or "")
        mine = not his or his == viewer
        since = time.time() - float(j.get("_t_start") or j.get("t0") or j.get("created") or time.time())
        now = str(j.get("title") or "").strip()
        why = (f"Started {'by you' if mine else 'by ' + his} {_ago(since)} ago"
               + (f" and still going: {now[:160]}" if now and not now.startswith("Waiting") else "") + ". "
               "It keeps your MargBooks login signed in, so your next run or recording waits until it ends.")
        out.append({"id": j.get("id", ""), "kind": j.get("kind", ""), "what": what, "why": why, "if_closed": stop,
                    "mine": mine, "by": his, "since": round(since), "stopping": bool((j.get("_stop") or threading.Event()).is_set())})
    return out


def close_login_browser(jid: str, mb: str, by: str, admin: bool = False) -> dict:
    """Home screen > Close: stop one job that holds this MargBooks login (only the QA's own, or by an admin). A run
    or replay still puts its settings back first; Record's company opening closes at once."""
    with _slot_cv:
        j = next((x for x in _holders["mb"].get(mb, []) if x.get("id") == jid), None) if mb else None
    if j is None:
        return {"ok": True, "closed": "", "note": "That browser has already closed."}
    his = str((j.get("_owner") or {}).get("username") or "")
    if his and his != by and not admin:
        raise PermissionError("That browser belongs to another Studio user: only they (or an admin) can close it.")
    what, stop = _job_text(j, waiting=False)
    if j.get("kind") == "run":
        stop_run(j["id"], by)
    else:
        ev = j.get("_stop")
        if ev is None:
            raise PermissionError("That browser cannot be closed from here.")
        if j.get("kind") == "prepare":
            j["_why"] = j.get("_why") or "closed from the Home screen"
        j["stopped_by"] = by
        ev.set()
    with _slot_cv:
        _slot_cv.notify_all()
    return {"ok": True, "closed": what, "note": stop}


def run_seconds(job: dict) -> float:
    """Seconds this job has had a browser (time spent waiting in the queue is not counted)."""
    t = job.get("_acc", 0.0)
    if job.get("_t_start"):
        t += time.time() - job["_t_start"]
    return round(t, 1)


def _player(job: dict):
    """The browser runner for this job: in server mode a separate process with the owner's MargBooks login."""
    from ui_studio import mode
    owner = job.get("_owner")
    if not (mode.SERVER and owner):
        return _play
    return lambda cases, opts, on_step, on_log, stop=None, on_case=None: _play_isolated(
        cases, opts, on_step, on_log, owner, stop, on_case)


def _direct_player(job: dict):
    """The runner for recorded scripts: the script runs as recorded, in Playwright (direct.py)."""
    from ui_studio import direct
    owner = job.get("_owner")
    return lambda cases, opts, on_step, on_log, stop=None, on_case=None: direct.play(
        cases, opts, on_step, on_log, owner, stop, on_case, app_url=settings.BASE_URL)


def _mixed_player(job: dict, base):
    """Run: recorded tests run as recorded (direct.py), the others in the Studio's runner (base). Tests of one kind
    in a row go to their runner together; indexes are passed back as the Run screen knows them."""
    dplay = _direct_player(job)

    def play(cases, opts, on_step, on_log, stop=None, on_case=None):
        out, i = [], 0
        dirs = list(opts.get("case_dirs") or [])
        while i < len(cases):
            kind = bool(cases[i].get("direct_code") or cases[i].get("pw_spec"))
            j = i
            while j < len(cases) and bool(cases[j].get("direct_code") or cases[j].get("pw_spec")) == kind:
                j += 1
            sub = dict(opts)
            if dirs:
                sub.update(case_dirs=dirs[i:j], dir=dirs[i])
            step = (lambda ci, si, st, sc, sh, _o=i: on_step(_o + ci, si, st, sc, sh))
            oc = (lambda ci, res, _o=i: on_case(_o + ci, res)) if on_case else None
            r = _call_play(dplay if kind else base, cases[i:j], sub, step, on_log, stop, on_case=oc)
            out.extend(r or [])
            if stop is not None and stop.is_set():
                break
            i = j
        return out
    return play


def _play_isolated(cases, opts, on_step, on_log, owner: dict, stop=None, on_case=None) -> list[dict]:
    import json
    import os
    import subprocess
    import sys
    from ui_studio import worker
    env = dict(os.environ, STUDIO_RUN_CREDS="1", MARGBOOKS_USER=owner.get("mb_user", ""),
               MARGBOOKS_PASS=owner.get("mb_password", ""), USE_SAVED_SESSION="false", HEADLESS="true",
               PYTHONIOENCODING="utf-8", PYTHONUNBUFFERED="1", STUDIO_RUN_URL=owner.get("mb_url") or "")
    if opts.get("display"):              # a live replay on the server: its own screen, shown in the Studio page
        env.update(DISPLAY=opts["display"], HEADLESS="false")
    elif opts.get("headed"):             # a live replay on the QA's own PC: a real browser window
        env["HEADLESS"] = "false"
    # Stop is a signal, not a kill: the worker sees this file appear, stops at its next step and still runs the
    # test's clean-up steps and setting undo (the QA company is shared). The kill is only a fallback after
    # STOP_GRACE seconds, for a worker that does not finish.
    RUNS_DIR.mkdir(parents=True, exist_ok=True)
    stop_file = RUNS_DIR / f".stop-{uuid.uuid4().hex}"
    env["STUDIO_STOP_FILE"] = str(stop_file)
    # seconds a stopped worker gets before it is ended: a test needs STOP_GRACE for its clean-up and setting put-back;
    # a job that changes nothing (opening a company for Record) passes a few seconds, so Stop closes it at once
    grace = float(opts.get("stop_grace") or STOP_GRACE)
    # its own process group (Linux): Stop can end the worker AND the browser it started. Ending only the worker left
    # the browser holding the output pipe, and the job stayed "running" long after Stop (prod 29-Dec-2026)
    group = {"start_new_session": True} if os.name == "posix" else {}
    proc = subprocess.Popen([sys.executable, "-m", "ui_studio.worker"], cwd=str(ROOT), env=env,
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=None,   # tracebacks: the server's log, not the QA's
                            text=True, encoding="utf-8", errors="replace", **group)
    proc.stdin.write(json.dumps({"cases": cases, "opts": opts}, default=str))
    proc.stdin.close()
    results = None
    done = threading.Lock()               # held by the reader once the run has ended: no stop file after that
    if stop is not None:
        def _watch():                     # Stop works even while the run prints nothing (a long wait in a step)
            while proc.poll() is None:
                if stop.wait(1):
                    if not done.acquire(blocking=False):
                        return
                    try:
                        if proc.poll() is None:
                            stop_file.write_text("stop", encoding="utf-8")
                    except Exception:  # noqa: BLE001
                        pass
                    finally:
                        done.release()
                    if grace < STOP_GRACE:          # nothing to put back (opening a company): close at once
                        on_log("Stopping: closing the browser (nothing to put back).")
                    else:
                        on_log("Stopping: the test stops at its next step; its clean-up steps still run.")
                    t_end = time.time() + grace
                    while proc.poll() is None and time.time() < t_end:
                        time.sleep(0.5)
                    if proc.poll() is None and grace >= STOP_GRACE:
                        on_log(f"The run did not stop within {STOP_GRACE} s: ended it.")
                    _end_tree(proc)               # the worker if still there, and whatever browser it left
                    return
        threading.Thread(target=_watch, daemon=True).start()
    errs: list[dict] = []
    try:
        results = _read_worker(proc, worker.MARK, on_step, on_log, errs, on_case)
    finally:
        done.acquire()                    # waits for a stop file being written right now, blocks later writes
        for _ in range(20):           # Windows: a virus scanner may hold a just-written file for a moment
            try:
                stop_file.unlink(missing_ok=True)
                break
            except OSError:
                time.sleep(0.1)
    if results is None and stop is not None and stop.is_set():
        raise Stopped("Stopped while it was running.")
    if results is None and errs:                      # the worker said why (e.g. MargBooks sign-in failed)
        e = errs[-1]
        raise (SignInFailed if e.get("kind") == "SignInFailed" else WorkerFailed)(str(e.get("m") or "")[:600])
    if results is None:
        raise WorkerFailed(f"The run process stopped without a result (exit code {proc.returncode}).")
    return results


def _end_tree(proc) -> None:
    """End a stopped worker and everything it started (its browser and Playwright driver). On Linux the worker has its
    own process group (start_new_session), so the whole group goes; elsewhere only the worker, as before."""
    import signal
    if os.name == "posix":
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except (ProcessLookupError, PermissionError, OSError):
            pass
    if proc.poll() is None:
        try:
            proc.kill()
        except Exception:  # noqa: BLE001
            pass


STOP_GRACE = 30          # seconds a stopped worker gets to put its settings back before it is ended (was 240)


def _read_worker(proc, mark: str, on_step, on_log, errs: list | None = None, on_case=None):
    import json
    results = None
    for line in proc.stdout:
        if not line.startswith(mark):
            if line.strip():
                on_log(line.rstrip()[:400])
            continue
        try:
            ev = json.loads(line[len(mark):])
        except ValueError:
            continue
        if ev.get("ev") == "step":
            on_step(ev["ci"], ev["si"], ev["status"], ev.get("secs"), ev.get("shot"))
        elif ev.get("ev") == "log":
            on_log(ev.get("m", ""))
        elif ev.get("ev") == "case" and on_case is not None:
            on_case(ev["ci"], ev.get("res") or {})
        elif ev.get("ev") == "result":
            results = ev.get("results")
        elif ev.get("ev") == "error" and errs is not None:
            errs.append(ev)
    proc.wait(timeout=60)
    return results


def _new_id(prefix: str) -> str:
    return f"{prefix}{uuid.uuid4().hex[:6]}"


SETTING_MARK = "[SETTING CHANGED] | "


def setting_line(e: dict) -> str:
    """One log line per Control Room setting change; the Studio reads it back (setting_from_line) for the screen."""
    clean = lambda v: " ".join(str(v or "").replace("|", "/").split())
    return SETTING_MARK + " | ".join(clean(e.get(k)) for k in ("company", "label", "from", "to", "how", "at"))


def setting_from_line(text: str) -> dict | None:
    if not str(text).startswith(SETTING_MARK):
        return None
    p = str(text)[len(SETTING_MARK):].split(" | ")
    if len(p) < 6:
        return None
    return dict(zip(("company", "label", "from", "to", "how", "at"), p[:6]))


def _dev_log(job: dict, text: str):
    """A traceback: for developers only - the server's own log (docker logs) and job["dev_log"]; never the Run log
    box a QA reads (it showed File "/app/..." lines and ^^^ under a plain network error)."""
    import sys as _sys
    _sys.stderr.write(f"[{job.get('id', '')}] {text}" + chr(10))
    job["dev_log"] = (job.get("dev_log", "") + text + chr(10))[-6000:]


def _log(job: dict, text: str):
    job["log"] = (job.get("log", "") + text + chr(10))[-6000:]
    ev = setting_from_line(text)
    if ev is not None:                       # shown on the Run / Write screen at once
        job.setdefault("settings_live", []).append(ev)


def keep_trace(res: dict) -> bool:
    """Keep a test's Playwright trace? Always for a failed, blocked or stopped test (the developer needs it);
    for a passed one only with STUDIO_TRACE_KEEP=always. Writing and cleaning a trace took ~30 s a test."""
    if os.environ.get("STUDIO_TRACE_KEEP", "failed").strip().lower() == "always":
        return True
    return (res or {}).get("outcome") != "passed"


def step_coverage(steps: list[dict], ran: set, optional_skips: dict) -> dict:
    """Which steps really ran. run = steps that ran and were not skipped as optional; optional = the optional steps
    that did not apply, with the reason; missing = REQUIRED steps that never ran (a passed test must have none)."""
    optional, missing, run = [], [], 0
    for j, st in enumerate(steps):
        why = optional_skips.get(id(st))
        if st.get("optional") and (why is not None or j not in ran):
            optional.append({"step": j + 1, "text": _step_text(st)[:120], "why": why or "not on the screen, not needed"})
        elif j in ran:
            run += 1
        else:
            missing.append(j)
    return {"run": run, "optional": optional, "missing": missing}


def step_index(steps: list[dict], step: dict, default: int) -> int:
    """0-based place of `step` in the case. Clean-up steps run as a copy with always=False."""
    for k, s in enumerate(steps):
        if s is step:
            return k
    for k, s in enumerate(steps):
        if s.get("always") and {**s, "always": False} == step:
            return k
    for k, s in enumerate(steps):
        if s == step:
            return k
    return min(default, max(len(steps) - 1, 0))


_STEP_NO = re.compile(r"^\s*Step (\d+)\b")


def failed_index(err: str, st: dict, n: int) -> int:
    """The failing step: the number the StepRunner put in its error ("Step 3 failed: ...") when it has one, else
    the first step whose dispatch raised, else the last one that ran."""
    m = _STEP_NO.search(err or "")
    if m and 1 <= int(m.group(1)) <= n:
        return int(m.group(1)) - 1
    return st.get("fail", st.get("i", -1))


# ---------------------------------------------------------------- secrets never leave in a trace

_PW_JSON = re.compile(rb'("(?:password|passwd|pwd|pin|userpassword|mb_pass)"\s*:\s*")((?:[^"\\]|\\.)*)(")', re.I)
_PW_FORM = re.compile(rb'((?:^|[&?])(?:password|passwd|pwd|pin)=)([^&\s"]*)', re.I)


def trace_secrets(extra: list[str] | None = None) -> list[str]:
    """The MargBooks passwords this process knows: the run's own login and the shared environment's."""
    import os
    vals = [os.environ.get("MARGBOOKS_PASS", ""), getattr(settings, "PASSWORD", ""), getattr(settings, "PIN", "")]
    try:
        from ui_studio import envs
        vals.append((envs.apply_active() or {}).get("password") or "")
    except Exception:  # noqa: BLE001
        pass
    vals += list(extra or [])
    return sorted({v for v in vals if isinstance(v, str) and len(v) >= 4}, key=len, reverse=True)


def scrub_bytes(data: bytes, secrets: list[str]) -> bytes:
    for s in secrets:
        for form in {s, json_escape(s)}:
            b = form.encode("utf-8")
            if b in data:
                data = data.replace(b, b"***")
    data = _PW_JSON.sub(lambda m: m.group(1) + (b"***" if m.group(2) else b"") + m.group(3), data)
    return _PW_FORM.sub(lambda m: m.group(1) + (b"***" if m.group(2) else b""), data)


def json_escape(s: str) -> str:
    import json
    return json.dumps(s)[1:-1]


_SKIP_EXT = (".jpeg", ".jpg", ".png", ".webm", ".woff", ".woff2")
_scrub_locks: dict[str, threading.Lock] = {}
_scrub_locks_guard = threading.Lock()
_clean: dict[str, tuple] = {}          # trace path -> (mtime_ns, size, secrets fingerprint) known to be clean
_FP_KEY = uuid.uuid4().bytes           # per process: the fingerprint of the secrets never leaves memory


def _secrets_fp(secrets: list[str]) -> str:
    import hashlib
    import hmac
    return hmac.new(_FP_KEY, repr(sorted(secrets)).encode("utf-8"), hashlib.sha256).hexdigest()


# A trace checked clean is marked on disk (trace.zip.clean), so the check survives a server restart and the run
# process, which scrubs the trace when it saves it, can tell the server "already clean". The marker holds the
# trace's size and mtime and, per password it was checked against, an HMAC of that password; the HMAC key is a
# random key kept sealed like the MargBooks passwords (DPAPI / Fernet), never a plain hash of a password.
_MARK_VERSION = 1
_FP_KEY_FILE = ROOT / "artifacts" / ".cache" / "trace_fp.key"
_fp_key_cache: dict = {}


def _disk_fp_key() -> bytes | None:
    """The shared HMAC key for clean markers (server and run processes use the same one); None: markers off."""
    if "k" in _fp_key_cache:
        return _fp_key_cache["k"]
    import base64
    import os
    key = None
    try:
        from ui_studio import accounts
        f = _FP_KEY_FILE
        if not f.exists():
            f.parent.mkdir(parents=True, exist_ok=True)
            sealed = accounts.seal(base64.b64encode(os.urandom(32)).decode())
            try:
                fd = os.open(str(f), os.O_WRONLY | os.O_CREAT | os.O_EXCL)
                with os.fdopen(fd, "w", encoding="utf-8") as fh:
                    fh.write(sealed)
            except FileExistsError:
                pass                                    # another process made it first: use theirs
        for _ in range(10):
            txt = f.read_text(encoding="utf-8").strip()
            if txt:
                key = base64.b64decode(accounts.unseal(txt))
                break
            time.sleep(0.1)
    except Exception:  # noqa: BLE001  (no DPAPI/Fernet here: keep the in-memory check only)
        key = None
    _fp_key_cache["k"] = key
    return key


def _secret_marks(secrets: list[str]) -> set[str] | None:
    import hashlib
    import hmac
    key = _disk_fp_key()
    if key is None:
        return None
    return {hmac.new(key, s.encode("utf-8"), hashlib.sha256).hexdigest()[:32] for s in secrets}


def _mark_file(p: Path) -> Path:
    return p.with_name(p.name + ".clean")


def _read_mark(p: Path, st) -> set[str] | None:
    """The passwords (as HMACs) this exact trace file was checked clean against, or None (no valid marker)."""
    import json
    try:
        m = json.loads(_mark_file(p).read_text(encoding="utf-8"))
        if m.get("v") == _MARK_VERSION and m.get("size") == st.st_size and m.get("mtime_ns") == st.st_mtime_ns:
            return set(m.get("checked") or [])
    except Exception:  # noqa: BLE001
        pass
    return None


def _write_mark(p: Path, marks: set[str] | None):
    import json
    import os
    if marks is None:
        return
    try:
        st = p.stat()
        tmp = _mark_file(p).with_name(f"{p.name}.clean.{os.getpid()}.{uuid.uuid4().hex[:6]}.tmp")
        tmp.write_text(json.dumps({"v": _MARK_VERSION, "size": st.st_size, "mtime_ns": st.st_mtime_ns,
                                   "checked": sorted(marks)}), encoding="utf-8")
        os.replace(tmp, _mark_file(p))
    except Exception:  # noqa: BLE001
        pass


def _has_any(p: Path, secrets: list[str]) -> bool:
    """Quick look for these passwords only (the password fields were already cleaned when the marker was written)."""
    import zipfile
    forms = [f.encode("utf-8") for s in secrets for f in {s, json_escape(s)}]
    if not forms:
        return False
    if not zipfile.is_zipfile(p):
        raw = p.read_bytes()
        return any(f in raw for f in forms)
    with zipfile.ZipFile(p) as zin:
        for info in zin.infolist():
            if info.filename.lower().endswith(_SKIP_EXT):
                continue
            data = zin.read(info.filename)
            if any(f in data for f in forms):
                return True
    return False


def _path_lock(p: Path) -> threading.Lock:
    with _scrub_locks_guard:
        return _scrub_locks.setdefault(str(p.resolve()).lower(), threading.Lock())


def scrub_trace(path, secrets: list[str] | None = None) -> bool:
    """Rewrite a Playwright trace.zip without any password: request bodies of the login calls, typed values and
    form fields. Returns True when something was removed. Images and video frames are copied as they are.

    The file is read first and rewritten only when it has something to remove (a clean trace is never rewritten),
    one call per file at a time, through a temp file with a unique name. A trace checked clean with the same
    secrets is not read again (downloads of an already-scrubbed trace start at once)."""
    import os
    import zipfile
    p = Path(path)
    if not p.exists():
        return False
    secrets = trace_secrets() if secrets is None else secrets
    fp = _secrets_fp(secrets)
    with _path_lock(p):
        st = p.stat()
        sig = (st.st_mtime_ns, st.st_size, fp)
        if _clean.get(str(p)) == sig:
            return False
        marks = _secret_marks(secrets)
        done = _read_mark(p, st) if marks is not None else None
        if done is not None:                           # checked before (this process, an earlier one or the run)
            missing = [x for x in secrets if not _secret_marks([x]) <= done]
            if not missing or not _has_any(p, missing):
                _clean[str(p)] = sig
                if missing:
                    _write_mark(p, done | marks)
                return False
        if not zipfile.is_zipfile(p):                 # not a trace Playwright wrote: clean the raw bytes
            raw = p.read_bytes()
            new = scrub_bytes(raw, secrets)
            if new != raw:
                p.write_bytes(new)
            st = p.stat()
            _clean[str(p)] = (st.st_mtime_ns, st.st_size, fp)
            _write_mark(p, marks)
            return new != raw
        with zipfile.ZipFile(p) as zin:                # pass 1: is there anything to remove at all?
            dirty = set()
            for info in zin.infolist():
                if info.filename.lower().endswith(_SKIP_EXT):
                    continue
                data = zin.read(info.filename)
                if scrub_bytes(data, secrets) != data:
                    dirty.add(info.filename)
        if dirty:
            tmp = p.with_name(f"{p.name}.{os.getpid()}.{uuid.uuid4().hex[:8]}.scrub.tmp")
            try:
                with zipfile.ZipFile(p) as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
                    for info in zin.infolist():
                        data = zin.read(info.filename)
                        if info.filename in dirty:
                            data = scrub_bytes(data, secrets)
                        zout.writestr(info, data)
                for k in range(20):                    # a reader on Windows may hold the file a moment
                    try:
                        os.replace(tmp, p)
                        break
                    except PermissionError:
                        if k == 19:
                            raise
                        time.sleep(0.25)
            finally:
                try:
                    tmp.unlink()
                except FileNotFoundError:
                    pass
                except Exception:  # noqa: BLE001
                    pass
        st = p.stat()
        _clean[str(p)] = (st.st_mtime_ns, st.st_size, fp)
        _write_mark(p, marks)
        return bool(dirty)


# ================================================================== browser

SAVING_MSG = "Saving the trace and video"


def ffmpeg_ready() -> bool:
    """Video needs the ffmpeg that `python -m playwright install` downloads. Without it new_page() crashes."""
    import os
    roots = [os.environ.get("PLAYWRIGHT_BROWSERS_PATH"), os.path.join(os.environ.get("LOCALAPPDATA", ""), "ms-playwright"),
             os.path.expanduser("~/.cache/ms-playwright"), os.path.expanduser("~/Library/Caches/ms-playwright")]
    return any(r and Path(r).is_dir() and any(Path(r).glob("ffmpeg-*")) for r in roots)


def _save_session_after(ctx, results: list[dict], opts: dict, stop, on_log) -> bool:
    """opts["save_session_after"] (Record's company opening, 2-Jan-2027): once its cases passed, save the browser's
    sign-in again, now with the chosen company in MargBooks' storage (LoggedInUserInfo.SelectedCompany). The
    recording browser opens with this file (server._signed_in_start: session_store.load of the same login and
    server), so it starts in the chosen company. It was saved only right after signing in, before the company
    opened, and not at all when an older sign-in was reused: the recording opened the previous company."""
    if not opts.get("save_session_after") or not results or (stop is not None and stop.is_set()):
        return False
    if any(r.get("outcome") != "passed" for r in results):
        return False
    from framework import session_store
    ok = session_store.save(ctx, settings.USER, settings.BASE_URL)
    on_log("Saved your sign-in with this company open: the recording starts in it" if ok
           else "The sign-in could not be saved: the recording may open the company MargBooks had open before")
    return ok


def _play(cases: list[dict], opts: dict, on_step, on_log, stop: threading.Event | None = None,
          on_case=None) -> list[dict]:
    """
    Run cases in one browser. cases = [{"id","name","steps":[...],"destructive":bool}].
    on_step(case_index, step_index, status, secs, shot_path|None) is called live.
    Returns one result per case: {"outcome","error","failed_step","seconds","video","trace","shots":[]}.

    opts["case_dirs"] (one folder per case): a run of several tests signs in ONCE and each test still gets its own
    folder, trace.zip and run.webm (a new tab of the same login per test). on_case(case_index, result) is called
    as each test ends, so the Run screen saves it at once. Without case_dirs: one folder, as before.
    """
    from playwright.sync_api import sync_playwright
    from framework import safety, netguard
    from framework.auth import login, app_ready, new_tab
    from framework.browser import launch
    from framework.test_env import EnvironmentNotReady
    from framework.step_runner import StepRunner, RunContext, StepFailed, TradeMismatch
    from framework.screens_check import ensure_neutral
    from framework.control_room import FeatureOff, SettingLocked
    from framework import control_room as _cr_live
    from ui_studio import envs

    envs.apply_active()
    _cr_live.ON_EVENT = lambda e: on_log(setting_line(e))
    if opts.get("video", True) and not ffmpeg_ready():
        opts = dict(opts, video=False)
        on_log("Video skipped: ffmpeg is not installed. Run: python -m playwright install chromium")
    out_dir = Path(opts["dir"])
    out_dir.mkdir(parents=True, exist_ok=True)
    settings.init_run(f"Studio {opts.get('label', '')}")
    safety.CLICK_LOG.clear()
    netguard.BLOCKED.clear()
    results: list[dict] = []
    case_dirs = opts.get("case_dirs") if len(opts.get("case_dirs") or []) == len(cases) else None
    tabs: list[tuple] = []          # (page, [case indexes]) - each tab's video belongs to the cases run in it
    pending = {"co": None, "items": []}   # settings a test left for the next test's start to put back
    with sync_playwright() as pw:
        from framework import session_store
        saved_state = session_store.load(settings.USER, settings.BASE_URL)
        browser, ctx = launch(pw, record_video=bool(opts.get("video", True)), storage_state=saved_state)
        chunk_open = False
        try:
            on_log("Signing in...")
            t_in = time.time()
            from framework import timing as _timing
            with _timing.phase("sign_in"):
                bp = _sign_in(ctx, on_log, stop=stop, saved=bool(saved_state))
            sign_in_s = round(time.time() - t_in, 1)
            reused = bool(getattr(bp.page, "_mb_reused_session", False))
            if not reused:
                session_store.save(ctx, settings.USER, settings.BASE_URL)   # the next run of this login reuses it
            on_log(f"Signed in ({time.time() - t_in:.0f} s{', saved sign-in reused' if reused else ''})")
            # The trace starts AFTER the login: it keeps request bodies and typed values, and the login has the
            # MargBooks password in both. (A later re-login is scrubbed out of trace.zip below.)
            if opts.get("trace", True):
                ctx.tracing.start(screenshots=True, snapshots=True, sources=False)
                chunk_open = True
            for ci, case in enumerate(cases):
                if stop is not None and stop.is_set():
                    break
                res = {"id": case["id"], "outcome": "passed", "error": None, "failed_step": -1,
                       "seconds": 0.0, "shots": []}
                results.append(res)
                steps = case["steps"]
                if case_dirs:
                    out_dir = Path(case_dirs[ci])
                    out_dir.mkdir(parents=True, exist_ok=True)
                if case.get("destructive") and not settings.ALLOW_DESTRUCTIVE:
                    res.update(outcome="skipped", error="Not run: this test saves or changes data and “Allow tests that create or change data” is off in Settings. Turn it on to run it; writes are still allowed only inside the QA test companies (the safety guard stops any write in a real company).")
                    for i in range(len(steps)):
                        on_step(ci, i, "skip", 0, None)
                    if on_case:
                        on_case(ci, res)
                    continue
                if not _session_alive(bp, app_ready):
                    on_log("Session ended, signing in again")
                    try:
                        bp.page.close()             # the old page must not keep polling with the ended session
                    except Exception:  # noqa: BLE001
                        pass
                    bp = _sign_in(ctx, on_log, stop=stop)
                elif case_dirs and tabs and opts.get("video", True):
                    # the next test of the run: a new tab of the same login (its own video), no second sign-in
                    # (MargBooks allows one tab: the old one is closed first, then the new one opens)
                    old_pg = bp.page
                    url = old_pg.url
                    try:
                        old_pg.close()
                        if tabs and tabs[-1][0] is old_pg and old_pg.video:
                            # the test(s) of the closed tab get their video now, not at the end of the run
                            old_pg.video.save_as(str(Path(case_dirs[tabs[-1][1][-1]]) / "run.webm"))
                            old_pg.video.delete()
                            tabs.pop()
                    except Exception:  # noqa: BLE001  (kept in `tabs`: moved at the end)
                        pass
                    nb = new_tab(ctx, url)
                    if nb is None:
                        on_log("A new tab did not open signed in; signing in again")
                        nb = _sign_in(ctx, on_log, stop=stop)
                    bp = nb
                if case_dirs:
                    if not tabs or tabs[-1][0] is not bp.page:
                        tabs.append((bp.page, []))
                    tabs[-1][1].append(ci)
                    if opts.get("trace", True) and not chunk_open:
                        try:
                            ctx.tracing.start_chunk()
                            chunk_open = True
                        except Exception:  # noqa: BLE001
                            pass
                ensure_neutral(bp)
                runner = StepRunner(bp, RunContext())
                orig = runner._dispatch
                state_i = {"i": -1, "t0": 0.0, "depth": 0, "ran": set()}

                def dispatch(action, target, value, step, _ci=ci, _orig=orig, _st=state_i, _res=res, _bp=bp,
                             _steps=steps):
                    # Steps are numbered by their place in the case, not by how often _dispatch is called: an
                    # action may dispatch sub-steps, and clean-up steps run after a failure. Counting calls put
                    # the red mark on the wrong step ("Step 1 failed" shown at step 11).
                    if _st["depth"] > 0:
                        return _orig(action, target, value, step)
                    i = step_index(_steps, step, _st["i"] + 1)
                    _st["i"] = max(_st["i"], i)
                    _st["ran"].add(i)
                    if stop is not None and stop.is_set() and _st.get("stopped") is None:
                        if not step.get("optional"):
                            _st["stopped"] = i      # raised once: the clean-up steps that follow still run
                        raise Stopped("Stopped by the user.")
                    on_step(_ci, i, "doing", 0, None)
                    t0 = time.time()
                    _st["depth"] += 1
                    try:
                        r = _orig(action, target, value, step)
                    except BaseException:
                        _st["depth"] -= 1
                        if step.get("optional"):
                            on_step(_ci, i, "skip", round(time.time() - t0, 1), None)
                        else:
                            if "fail" not in _st:
                                # the screen AT the failure: the clean-up steps that follow close the bill
                                # (a screenshot taken after them only shows the dashboard)
                                try:
                                    fshot = out_dir / f"{case['id']}_FAIL.png"
                                    _bp.page.screenshot(path=str(fshot), timeout=4000)
                                    _res["fail_shot"] = fshot.name
                                except Exception:  # noqa: BLE001
                                    pass
                                try:                     # what is on the screen: the AI fix chooses from it
                                    (out_dir / f"{case['id']}_SCREEN.json").write_text(
                                        json.dumps(_bp.page.evaluate(SCREEN_JS)), encoding="utf-8")
                                except Exception:  # noqa: BLE001
                                    pass
                            _st.setdefault("fail", i)
                            on_step(_ci, i, "bad", round(time.time() - t0, 1), None)
                        raise
                    _st["depth"] -= 1
                    shot = None
                    if opts.get("shots", True):
                        # only when the screen changed (a sleep, a setting check, a key that moved nothing: no new
                        # picture, the last one still shows the screen); the first step always has one
                        with _timing.phase("evidence"):
                            try:
                                sig = _bp.page.evaluate(SCREEN_SIG_JS)
                            except Exception:  # noqa: BLE001  (the page is changing: take the picture)
                                sig = None
                            typing = _typing_on(steps, i)      # one letter of a word being typed: its last letter has it
                            if (sig is None or sig != _st.get("sig") or not _res["shots"]) and not typing:
                                try:
                                    png = _bp.page.screenshot(timeout=4000)
                                    h = hash(png)
                                    if h != _st.get("png") or not _res["shots"]:      # the very same picture: not again
                                        shot = out_dir / f"{case['id']}_step{i + 1:02d}.png"
                                        shot.write_bytes(png)
                                        _res["shots"].append(shot.name)
                                        _st["png"] = h
                                    _st["sig"] = sig
                                except Exception:  # noqa: BLE001
                                    shot = None
                    on_step(_ci, i, "ok", round(time.time() - t0, 1), shot.name if shot else None)
                    return r
                runner._dispatch = dispatch

                def restart(_ci=ci, _st=state_i, _res=res, _n=len(steps)):
                    # shared test data was put back (framework.test_data): the test runs again from step 1
                    _st["i"] = -1
                    _st["ran"] = set()
                    _st.pop("sig", None)
                    _st.pop("fail", None)
                    _res.pop("fail_shot", None)
                    _res["data_repaired"] = True
                    on_log("Test data was used up: put it back, running the test again")
                    for j in range(_n):
                        on_step(_ci, j, "todo", None, None)
                runner.on_restart = restart
                runner.defer_undo = bool(case_dirs) and _next_starts_same(cases, ci)
                runner.carry = list(pending["items"]) if pending["co"] and _company_value(case) == pending["co"] else []
                from framework import control_room as _crs
                cr0 = dict(_crs.STATS)
                ev0 = len(_crs.EVENTS)
                tsnap = _timing.snapshot()
                t0 = time.time()
                try:
                    runner.run(steps)
                except (TradeMismatch, SettingLocked, FeatureOff) as e:
                    res.update(outcome="skipped", error=str(e)[:600])
                except EnvironmentNotReady as e:
                    res.update(outcome="blocked", error="Blocked - environment (not an app failure): " + str(e)[:900],
                               failed_step=failed_index(str(e), state_i, len(steps)))
                except StepFailed as e:
                    res.update(outcome="failed", error=str(e)[:1200], failed_step=failed_index(str(e), state_i, len(steps)))
                except BaseException as e:  # noqa: BLE001  (pytest.skip etc. raise Skipped)
                    if type(e).__name__ in ("Skipped", "Exit"):
                        res.update(outcome="skipped", error=str(e)[:600])
                    else:
                        res.update(outcome="failed", error=str(e)[:1200],
                                   failed_step=failed_index(str(e), state_i, len(steps)))
                if state_i.get("stopped") is not None:
                    res.update(outcome="skipped", failed_step=-1,
                               error=f"Stopped by the user at step {state_i['stopped'] + 1}; the rest was not run.")
                cover = step_coverage(steps, state_i["ran"], getattr(runner, "optional_skips", {}) or {})
                res.update(steps_total=len(steps), steps_run=cover["run"], optional_skipped=cover["optional"])
                if res["outcome"] == "passed" and cover["missing"]:
                    j = cover["missing"][0]
                    res.update(outcome="failed", failed_step=j, studio_problem=True, error=(
                        f"Step {j + 1} did not run ({_step_text(steps[j])}), so the test cannot pass. "
                        f"{len(cover['missing'])} required step(s) were not run: "
                        + ", ".join(str(k + 1) for k in cover["missing"][:10])
                        + ". This is a Studio problem, not the app's; report it."))
                    on_log(f"Step check {case['id']}: required steps not run: {[k + 1 for k in cover['missing']]}")
                res["seconds"] = round(time.time() - t0, 1)
                parts = _timing.since(tsnap)
                if ci == 0:
                    parts["sign_in"] = sign_in_s              # the group's one sign-in shows on its first test
                res["timing"] = _timing.split(res["seconds"], parts)
                if pending["co"] and _company_value(case) == pending["co"] and any(
                        k in state_i["ran"] for k, st in enumerate(steps) if st.get("action") == "use_company"):
                    pending["co"], pending["items"] = None, []   # this test's start put them back
                if getattr(runner, "deferred", None):
                    pending["co"], pending["items"] = _company_value(case), list(runner.deferred)
                res["cr_opens"] = _crs.STATS["opens"] - cr0["opens"]
                res["cr_saves"] = _crs.STATS["saves"] - cr0["saves"]
                res["cr_quick"] = _crs.STATS.get("quick", 0) - cr0.get("quick", 0)
                res["settings"] = [dict(e) for e in _crs.EVENTS[ev0:]]     # shown on the result (what it changed)
                on_log(f"Timing {case['id']}: {res['seconds']:.0f} s, Control Room opened {res['cr_opens']}x, "
                       f"saved {res['cr_saves']}x, quick saves {res['cr_quick']}x | {_timing.line(res['timing'])}")
                if res["outcome"] == "failed":
                    fi = max(res["failed_step"], 0)
                    shot = out_dir / f"{case['id']}_FAIL.png"
                    try:
                        if not res.get("fail_shot"):          # no screenshot at the failing step itself
                            bp.page.screenshot(path=str(shot), timeout=4000)
                        res["shots"].append(shot.name)
                    except Exception:  # noqa: BLE001
                        pass
                    on_step(ci, fi, "bad", res["seconds"], shot.name)
                    for j in range(len(steps)):              # clean-up steps that ran keep their own result
                        if j != fi and j not in state_i["ran"]:
                            on_step(ci, j, "skip", 0, None)
                    if opts.get("stop_first"):
                        state_i["halt"] = True       # after its trace is saved below
                else:
                    # a passed test: every required step ran (checked above); an optional step that did not apply
                    # shows as skipped with its reason, never as a green tick
                    opt = {o["step"] - 1 for o in res.get("optional_skipped") or []}
                    for j in range(len(steps)):
                        if j in opt or (j not in state_i["ran"]):
                            on_step(ci, j, "skip", 0, None)
                ensure_neutral(bp)
                if case_dirs:
                    if chunk_open:                  # this test's own trace.zip
                        try:
                            t_tr = time.time()
                            with _timing.phase("trace_video"):
                                if keep_trace(res):
                                    tz = out_dir / "trace.zip"
                                    ctx.tracing.stop_chunk(path=str(tz))
                                    scrub_trace(tz)
                                else:                    # a passed test: screenshots and video are kept, the
                                    ctx.tracing.stop_chunk()   # trace (30 s to write here) is not needed
                                    res["trace_note"] = "passed: trace not kept (STUDIO_TRACE_KEEP=always keeps it)"
                                chunk_open = False
                            if res.get("timing"):
                                res["timing"]["trace_video"] = round(time.time() - t_tr, 1)
                                res["timing"]["total"] = round(res["timing"]["total"] + time.time() - t_tr, 1)
                        except Exception:  # noqa: BLE001
                            pass
                    if on_case:
                        on_case(ci, res)
                if state_i.get("stopped") is not None or state_i.get("halt"):
                    break
            _save_session_after(ctx, results, opts, stop, on_log)
        finally:
            if pending["co"]:
                # the next test did not start (stopped, failed to sign in, last of the group): put it back now
                try:
                    from framework import test_env as _te
                    from framework import control_room as _crs
                    lines: list[str] = []
                    ev_end = len(_crs.EVENTS)
                    _te.prepare_company(bp, pending["co"], None, lines, use_baseline=False, restore=pending["items"])
                    if results:                         # the put back after the last test shows on its result
                        results[-1].setdefault("settings", []).extend(
                            {**e, "after_run": True} for e in _crs.EVENTS[ev_end:])
                    on_log(f"Settings the last test changed in {pending['co']} put back after the run: "
                           + ", ".join(f"{l} = {v}" for l, v in pending["items"]))
                except Exception as e:  # noqa: BLE001
                    on_log(f"Company settings of {pending['co']} could not be put back now ({str(e)[:160]}); "
                           f"the next test in it does it at its start")
            if opts.get("trace", True) or opts.get("video", True):
                on_log(SAVING_MSG)          # the Run screen says so (this can take a while on a busy machine)
            t_end = time.time()
            try:
                if opts.get("trace", True):
                    if case_dirs:
                        if chunk_open:
                            ctx.tracing.stop()
                    elif any(keep_trace(r) for r in results) or not results:
                        tz = out_dir / "trace.zip"
                        ctx.tracing.stop(path=str(tz))
                        scrub_trace(tz)
                    else:
                        ctx.tracing.stop()
            except Exception:  # noqa: BLE001
                pass
            vids = []
            try:
                if case_dirs:
                    vids = [(pg.video, idx) for pg, idx in tabs if pg.video]
                else:
                    vid = ctx.pages[0].video if ctx.pages else None
                    vids = [(vid, None)] if vid else []
                ctx.close()
            except Exception:  # noqa: BLE001
                pass
            browser.close()
            for vid, idx in vids:
                try:
                    vpath = vid.path()
                except Exception:  # noqa: BLE001
                    continue
                if not (vpath and Path(vpath).exists()):
                    continue
                # a tab that ran one test: that test's video; one that ran several (no new tab could open):
                # the last of them keeps it
                dest = Path(case_dirs[idx[-1]]) if idx else out_dir
                shutil.move(str(vpath), str(dest / "run.webm"))
            if results and not case_dirs and results[-1].get("timing"):
                # one test, one trace and video for the whole run: saving them belongs to it (with per-test
                # results this was counted with each test's own trace already)
                tv = round(time.time() - t_end, 1)
                results[-1]["timing"]["trace_video"] = round(results[-1]["timing"].get("trace_video", 0) + tv, 1)
                results[-1]["timing"]["total"] = round(results[-1]["timing"]["total"] + tv, 1)
    return results


# ================================================================= diagnose

def diagnose(err: str, step_text: str = "") -> dict:
    """Plain-words reason for a failure. A disabled field is a Control Room setting, not a code problem."""
    e = err or ""
    m = re.search(r"Company not opened: (.+)", e, re.S)       # framework.qa_company already said why in plain words
    if m:
        return {"plain": m.group(1).strip().split("\n")[0][:700], "setting": ""}
    m = re.search(r"strict mode violation", e)
    if m:
        return {"plain": "More than one place on the screen matched, so the click was ambiguous.", "setting": ""}
    if re.search(r"disabled|not enabled|readonly", e, re.I):
        name = (re.search(r"(?:step \d+ failed: )?([\w .%]+?)(?: field)?\b", step_text or "").group(1)
                if step_text else "")
        setting = ""
        try:
            from framework import control_room
            key = control_room.find_by_phrase(name or "")
            if key:
                setting = key
        except Exception:  # noqa: BLE001
            pass
        txt = ("The field is disabled. " + (f"This depends on the Control Room setting “{setting}”, "
               "so it is a setting, not a code problem. Run “Learn the app” to turn trade settings on."
               if setting else "A Control Room setting may be switched off for this company."))
        return {"plain": txt, "setting": setting or "unknown"}
    if re.search(r"covered by|intercepts pointer", e, re.I):
        return {"plain": "Another window (for example the Batch window) opened and covered the next box.", "setting": ""}
    if re.search(r"Timeout|not found|nahi mila|waiting for", e, re.I):
        return {"plain": "The element was not found in time. Its locator may have changed.", "setting": ""}
    return {"plain": "The step failed. The exact message is below.", "setting": ""}


_LOC = re.compile(r"""locator\('((?:[^'\\]|\\.)*)'\)""")


# the elements a user can see and use at the failing step (what the AI fix may choose from)
# A small fingerprint of what the screen shows: address, visible text, the values in visible boxes and how many
# popups are open. A step screenshot is taken only when it changed (focus moving alone does not count).
def _typing_on(steps: list[dict], i: int) -> bool:
    """Step i presses one letter and the next step presses one too: a word typed letter by letter (a screenshot
    per letter made 14 near-identical pictures in TC_CHEM_123); the last letter's step takes the picture."""
    one = lambda st: isinstance(st, dict) and st.get("action") == "press" and len(str(st.get("value") or "")) == 1
    return 0 <= i < len(steps) - 1 and one(steps[i]) and one(steps[i + 1])


SCREEN_SIG_JS = r"""() => {
  let h = 5381;
  const add = s => { s = String(s == null ? '' : s); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; h = (h ^ 124) | 0; };
  add(location.href);
  // cheap: the page's own change counter (framework/net_wait.py, changes outside the top bar); the full page
  // text only where the counter is missing (a page opened before the counter existed)
  const ui = window.__mbNet && window.__mbNet.ui;
  if (typeof ui === 'number') add('ui' + ui);
  else add((document.body ? document.body.innerText : '').replace(/\d+(\.\d+)?\s*[KMG]?b\/s/gi, '').replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, ''));
  document.querySelectorAll('input, textarea, select').forEach(e => {
    if (e.offsetParent !== null) add((e.id || e.name || '') + '=' + ((e.type === 'checkbox' || e.type === 'radio') ? e.checked : e.value));
  });
  add(document.querySelectorAll('ngb-modal-window, .modal.show, .cdk-overlay-pane, .swal2-container').length);
  return h;
}"""

SCREEN_JS = r"""() => {
  const t = n => ((n.innerText || n.value || '') + '').replace(/\s+/g, ' ').trim().slice(0, 50);
  const mods = [...document.querySelectorAll('ngb-modal-window, .modal.show, .cdk-overlay-pane, .swal2-popup')]
    .filter(m => m.getClientRects().length);
  const top = [...document.querySelectorAll('ngb-modal-window, .modal.show')].filter(m => m.getClientRects().length).pop();
  const sel = 'a, button, input, textarea, select, [role=gridcell], [role=option], [col-id], li';
  // the top popup's elements first, then what is behind it (marked behind: true)
  const els = [...(top ? top.querySelectorAll(sel) : []), ...document.querySelectorAll(sel)]
    .filter(e => e.getClientRects().length && !e.closest('.ag-header'));
  const out = [], seen = new Set();
  for (const e of els) {
    const cell = e.closest('[col-id]'), row = e.closest('[row-index]');
    // an id with a number glued to it (txtptmobile48) changes every time the screen opens: only its start is given
    const idRun = /[a-z]\d+$/i.test(e.id || '');
    const d = { tag: e.tagName.toLowerCase(), text: t(e), id: idRun ? '' : (e.id || ''),
      idStart: idRun ? e.id.replace(/\d+$/, '') : '', name: e.getAttribute('name') || '',
      fcn: e.getAttribute('formcontrolname') || '', placeholder: e.getAttribute('placeholder') || '',
      title: e.getAttribute('title') || '', role: e.getAttribute('role') || '',
      col: cell ? cell.getAttribute('col-id') : '', row: row ? row.getAttribute('row-index') : '' };
    if (e.disabled) d.disabled = true;
    if (e.readOnly) d.readonly = true;
    if (top && !top.contains(e)) d.behind = true;
    const k = JSON.stringify(d); if (seen.has(k)) continue; seen.add(k); out.push(d);
    if (out.length >= 200) break;
  }
  const title = m => t(m.querySelector('.modal-title, .modal-header, h4, h5, .swal2-title') || m).slice(0, 60);
  return { popup: top ? t(top).slice(0, 80) : '', popups: mods.map(title).filter(Boolean).slice(0, 5),
           title: document.title || '', path: location.pathname || '', elements: out };
}"""


def _screen(job: dict) -> dict:
    """What was on the screen when the replay failed (written by the runner next to the FAIL screenshot)."""
    from pathlib import Path
    files = sorted(Path(job.get("dir") or ".").rglob("*_SCREEN.json"), key=lambda f: f.stat().st_mtime)
    try:
        return json.loads(files[-1].read_text(encoding="utf-8")) if files else {}
    except Exception:  # noqa: BLE001
        return {}


def _screen_ok(line: str, screen: dict) -> bool:
    """Every locator of the AI line names something that was on the screen (an id, a form name, a text...)."""
    words = set()
    for e in screen.get("elements") or []:
        for k in ("id", "idStart", "name", "fcn", "placeholder", "title", "text", "col"):
            if e.get(k) and len(str(e[k])) > 1:
                words.add(str(e[k]))
    if not words:
        return False
    locs = _LOC.findall(line) + re.findall(r"getBy\w+\(([^)]*)\)", line)
    return bool(locs) and all(any(w in x for w in words) for x in locs)


def _memory_ok(line: str) -> bool:
    """An AI-written line may only use locators that exist in app memory (or none at all)."""
    sels = {f["sel"] for s in memory.build()["screens"].values() for f in s["fields"]}
    return all(script.unq(x) in sels for x in _LOC.findall(line))


def _same_kind_of_step(old: str, new: str) -> bool:
    """An AI fix may only change HOW the field is found: the new line must be replayable and do the same thing (same
    action, same typed value). It once turned a party pick into a click on a batch box that could not be replayed."""
    wrap = "test('t', async ({ page }) => {\n%s\n});"
    a, b = script.to_steps(wrap % old.strip()), script.to_steps(wrap % new.strip())
    if b["unknown"] or len(b["steps"]) != 1:
        return False
    if a["unknown"] or len(a["steps"]) != 1:
        return True                       # the old line could not be read: only "replayable" can be checked
    sa, sb = a["steps"][0], b["steps"][0]
    if sa.get("action") != sb.get("action") or str(sa.get("value") or "") != str(sb.get("value") or ""):
        return False
    # a row picked by its name (a party, an item, a batch): the new line must still pick that name
    m = re.match(r"role=(?:gridcell|row|option|cell|listitem):(.+?)(?:\s*>>.*)?$", str(sa.get("target") or ""))
    return not m or m.group(1).strip() in new


# Lines a fix may ADD before the failing line (anything else must replace the failing line itself)
_INSERTABLE = re.compile(r"""\s*await (?:closePopup\(page\);|page\.keyboard\.press\('Escape'\);"""
                         r"""|page\.waitForTimeout\((\d+)\);|ensureSetting\(page, '([^'=]+)=\s*([^']+)'\);)\s*$""")


def _insertable(line: str) -> str:
    """'' when the line may be added by a fix, else why not."""
    m = _INSERTABLE.fullmatch(line)
    if not m:
        return "only a close-popup, Escape, short wait or a known setting may be added"
    if m.group(1) and int(m.group(1)) > 5000:
        return "a wait longer than 5 seconds"
    if m.group(2):
        from framework import control_room
        if not control_room.find_by_phrase(m.group(2).strip()):
            return f"'{m.group(2).strip()}' is not a Control Room setting the Studio knows"
    return ""


def _is_check(line: str) -> bool:
    return "expect(" in line


def _setting_line(step_text: str, line: str) -> str:
    """The ensureSetting line that turns on the Control Room setting a disabled field depends on, or ''."""
    from framework import control_room
    words = re.sub(r"(?i)\b(fill|click|type|enter|select|press|into|in|the|field|box)\b", " ", step_text or "")
    idm = re.search(r"#?\[?id\^?=?[\\\"']*([a-z]+?)(?:\d|[\\\"'\]])", line or "", re.I)
    for phrase in (words, re.sub(r"^txt|^ddl|^chk", "", idm.group(1)) if idm else ""):
        key = control_room.find_by_phrase(phrase.strip()) if phrase and phrase.strip() else None
        if key:
            info = control_room.KNOWN.get(key) or {}
            lab = (info.get("labels") or [key])[0]
            return f"  await ensureSetting(page, '{lab} = {info.get('enable', 'Yes')}');"
    return ""


def auto_fix(job: dict, fail_line: int, err: str, step_text: str = "") -> tuple[bool, str]:
    """Fixes that need no AI, tried first:
      - the field is covered by a window (Batch, a question) or a popup is open over a step that is not in it:
        close the popup before the step
      - the field is disabled: turn on the Control Room setting it depends on, at the start of the test
    (False, '') when none applies."""
    lines = job["code"].split("\n")
    if not (0 <= fail_line < len(lines)):
        return False, ""
    line = lines[fail_line]
    prev = lines[fail_line - 1].strip() if fail_line else ""
    screen = _screen(job)
    covered = re.search(r"intercepts pointer|covered by|element is outside of the viewport", err or "", re.I)
    popup_over = (screen.get("popup") and not _is_check(line)
                  and re.search(r"Timeout|not visible|waiting for", err or "", re.I)
                  and not any(not e.get("behind") and _screen_ok(line, {"elements": [e]})
                              for e in screen.get("elements") or []))
    if (covered or popup_over) and prev != "await closePopup(page);":
        lines.insert(fail_line, "  await closePopup(page);")
        why = (f"A window ({screen.get('popup')[:40]}) was open over the screen" if screen.get("popup")
               else "Another window covered the field") + ": it is now closed before this step."
        return _apply_lines(job, lines, "  await closePopup(page);", why)
    if re.search(r"disabled|not enabled|readonly|not editable", err or "", re.I):
        add = _setting_line(step_text, line)
        if add and add.strip() not in [x.strip() for x in lines]:
            at = next((k + 1 for k, x in enumerate(lines) if "await login(page)" in x), 0)
            if not at:
                at = next((k + 1 for k, x in enumerate(lines) if "async ({ page })" in x), 0)
            lines.insert(at, add)
            return _apply_lines(job, lines, add, "The field was switched off by a Control Room setting: the test "
                                                 "now turns that setting on first (and puts it back after).")
    return False, ""


def _apply_lines(job: dict, lines: list[str], added: str, why: str) -> tuple[bool, str]:
    job["fixText"] = why
    job["fixedLines"].append(added.strip())
    job["code"] = "\n".join(lines)
    return True, added


AI_TRIES = 3        # answers asked for one failure: a rejected answer is sent back with the reason


def ai_fix(job: dict, fail_line: int, err: str, hint: str = "") -> tuple[bool, str]:
    """Ask AI to fix the failing line. It may replace the line (a better way to find the same element) or add ONE
    safe line before it (close a popup, Escape, a short wait, a known Control Room setting). A rejected answer is
    sent back with the reason, up to AI_TRIES answers."""
    lines = job["code"].split("\n")
    if fail_line < 0 or fail_line >= len(lines):
        return False, "The failing line could not be located in the script."
    lo = max(0, fail_line - 8)
    around = "\n".join(f"{'>>' if k == fail_line else '  '} {x}" for k, x in enumerate(lines[lo: fail_line + 4], lo))
    words = set(re.findall(r"[A-Za-z]{3,}", lines[fail_line] + " " + err[:200]))
    fields = []
    for sname, s in memory.build()["screens"].items():
        for f in s["fields"]:
            if any(w.lower() in f["name"].lower() or w.lower() in f["sel"].lower() for w in words):
                fields.append(f"{sname} / {f['name']}: {f['sel']}")
    fields = fields[:12]
    screen = _screen(job)
    from ui_studio import kb_fields
    try:                                   # what the MargBooks code says about these fields and this screen
        seen = " ".join(str(e.get("text") or "") + " " + str(e.get("title") or "")
                        for e in (screen.get("elements") or []) if isinstance(e, dict)) + " " + str(screen.get("popup") or "")
        kb = kb_fields.context_for(lines[fail_line], err, str(screen.get("path") or ""),
                                   lines[max(0, fail_line - 3): fail_line], seen=seen)
    except Exception:  # noqa: BLE001  (the knowledge base is a help, never a reason for the fix to fail)
        kb = ""
    hint = (hint or job.get("hint") or "").strip()[:800]
    on_screen = json.dumps(screen.get("elements") or [], ensure_ascii=False)[:10000]
    system = (
        "You fix ONE failing step of a MargBooks Playwright test. You get the error, the script around the failing "
        "line (marked >>; the lines before it already ran), the popups that were open, and the elements on the "
        "screen when it failed (JSON: tag, text, id, name, fcn = formcontrolname, placeholder, col = grid column id, "
        "row = grid row index, disabled, readonly, behind = behind the open popup).\n"
        "Choose ONE fix:\n"
        " kind \"replace\": the element is on the screen but found the wrong way. Give the full replacement line, "
        "same action and same typed value, using getByRole / getByText with its text, "
        "locator('[formcontrolname=\"...\"]'), locator('#id') (ids with a number that changes are left out; idStart "
        "is the part that stays: locator('[id^=\"<idStart>\"]')), locator('[row-index=\"0\"] [col-id=\"...\"]') for a "
        "grid cell. Never use position (nth, first, last). Never turn an action into a check or a check into an action, "
        "and never change the text or value a check expects (that would hide a real bug).\n"
        " kind \"insert_before\": something must happen first. Give ONE line, one of exactly: "
        "await closePopup(page);  await page.keyboard.press('Escape');  await page.waitForTimeout(<ms up to 5000>);  "
        "await ensureSetting(page, '<Control Room setting label> = <value>');\n"
        + (" In this fix the manual QA who watched the replay told you what is wrong: follow the QA's note. Then "
           "kind \"insert_before\" may give up to 3 lines in \"lines\" (a list), each one action on the page "
           "(click, fill, press, selectOption, keyboard.press, closePopup, a wait up to 5000 ms, ensureSetting), and "
           "kind \"replace\" may change the action or the typed value when the QA's note asks for it.\n" if hint else "")
        + " kind \"cannot_fix\": the cause is test data, the company, or an earlier step that did not do its job "
        "(e.g. a check fails because the save before it did not work). Say what in plain words for a manual tester.\n"
        "Reply JSON {\"kind\":\"replace|insert_before|cannot_fix\",\"line\":\"<the line>\",\"why\":\"<one short "
        "sentence in plain words>\"}.")
    user = (f"error: {err[:600]}\nscript around the failing line:\n{around}\n"
            f"popups open: {', '.join(screen.get('popups') or []) or screen.get('popup') or 'none'}\n"
            f"page title: {screen.get('title') or ''}\nelements on the screen: {on_screen}\n"
            f"known fields:\n" + "\n".join(fields)
            + (f"\nWhat the MargBooks code says (knowledge base; may be out of date, the screen above wins):\n{kb}" if kb else "")
            + (f"\nTHE MANUAL QA'S NOTE (they watched the replay; follow it): {hint}" if hint else ""))
    rejected: list[str] = []
    last = "AI did not return a usable fix."
    for k in range(AI_TRIES):
        ask = user + ("".join(f"\nYour answer {n + 1} was rejected: {r}" for n, r in enumerate(rejected))
                      + (f"\nThis is try {k + 1}: give a different fix." if rejected else ""))
        try:
            ans, tok, cached = state.ai_json("replay.fix", system, ask, 700, job.get("case_id", ""))
        except Exception as e:  # noqa: BLE001
            return False, str(e)
        job["tokens"]["ai"] += tok
        ans = ans or {}
        kind = str(ans.get("kind") or ("replace" if ans.get("line") else "cannot_fix")).strip()
        many = [str(x).rstrip() for x in (ans.get("lines") or []) if str(x).strip()][:3] if hint else []
        new = str(ans.get("line", "")).rstrip() or (many[0] if many else "")
        why = str(ans.get("why") or "").strip()
        if kind == "cannot_fix" or not new.strip():
            return False, ("AI looked at the screen: " + (why or "the field is not there").rstrip(". ") +
                           ". Changing this line will not help; see 'What to do' above.")
        adds = (many or [new]) if kind == "insert_before" else [new]
        bad = next((b for b in (_check_fix(kind, x, lines[fail_line], screen, hint=bool(hint),
                                           direct=bool(job.get("direct"))) for x in adds) if b), "")
        if bad:
            rejected.append(bad)
            last = bad
            continue
        adds = [x if x.startswith(" ") else "  " + x for x in adds]
        if kind == "insert_before":
            if fail_line and len(adds) == 1 and lines[fail_line - 1].strip() == adds[0].strip():
                rejected.append("that line is already right before the failing one")
                continue
            lines[fail_line:fail_line] = adds
        else:
            lines[fail_line] = adds[0]
        job["fixText"] = why
        job["fixedLines"] += [x.strip() for x in adds]
        job["code"] = "\n".join(lines)
        return True, "\n".join(adds)
    return False, last + f" (AI tried {len(rejected)} time{'s' if len(rejected) != 1 else ''})."


def _one_action(line: str) -> bool:
    """The line is exactly one step the Studio can replay, and an action (not a check)."""
    st = script.to_steps("test('t', async ({ page }) => {\n%s\n});" % line.strip())
    return not st["unknown"] and len(st["steps"]) == 1 and not _is_check(line)


_TAIL = re.compile(r"\.(\w+)\(((?:[^()]|\([^()]*\))*)\)\s*;\s*$")


def _direct_action(line: str) -> bool:
    """One Playwright action (not a check) in one statement: a script run as recorded can run any of them."""
    t = line.strip()
    return t.startswith("await ") and not _is_check(t) and t.count(";") == 1 and t.endswith(";")


def _check_direct(kind: str, new: str, old: str, screen: dict, hint: bool) -> str:
    """_check_fix for a recorded script run as recorded: the line must still do what the QA recorded (same action,
    same typed value or key; a check keeps its expected text), only the way the field is found may change."""
    if not new.strip().startswith("await"):
        return "the line must start with await"
    if re.search(r"\.(?:nth|first|last)\(", new):
        return "it found the field by its position (nth/first/last)"
    if kind == "insert_before":
        if not _insertable(new):
            return ""
        return "" if hint and _direct_action(new) else (
            "only a close-popup, Escape, short wait or a known setting may be added" if not hint
            else "each added line must be one action on the page (not a check)")
    if _is_check(old) != _is_check(new):
        return "it turned an action into a check or a check into an action"
    if _is_check(old):
        want = re.findall(r"getByText\('((?:[^'\\]|\\.)*)'", old)
        tail = lambda x: (_TAIL.search(x.strip()) or [None, None, None])
        if any(f"'{w}'" not in new for w in want):
            return "a check must keep the text it expects (changing it would hide a bug)"
        if tail(old)[1] != tail(new)[1] or tail(old)[2] != tail(new)[2]:
            return "a check must stay the same check"
        return ""
    a, b = _TAIL.search(old.strip()), _TAIL.search(new.strip())
    if not b or not _direct_action(new):
        return "the new line is not one action"
    if a and (a.group(1) != b.group(1) or (a.group(2).strip() != b.group(2).strip() and not hint)):
        return "it did something else than the recorded step (another action or another typed value)"
    if not hint and not (_screen_ok(new, screen) or _memory_ok(new) or "getBy" in new):
        return "it used a field that was not on the screen"
    return ""


def _check_fix(kind: str, new: str, old: str, screen: dict, hint: bool = False, direct: bool = False) -> str:
    """'' when the AI's line may be used, else why it was rejected (sent back to the AI).
    hint: the manual QA told the AI what is wrong. Then a line added before the failing one may be any one replayable
    action (the QA watched what the app needs), and a replaced line may change its action or typed value; a check
    still stays a check with the same expected text, and no line may find a field by its position."""
    if kind not in ("replace", "insert_before"):
        return f"unknown kind {kind!r}"
    if direct:
        return _check_direct(kind, new, old, screen, hint)
    if not new.strip().startswith("await"):
        return "the line must start with await"
    if re.search(r"\.(?:nth|first|last)\(", new) and hint:
        return "it found the field by its position (nth/first/last)"
    if kind == "insert_before":
        if hint and not _insertable(new):
            return ""
        if hint:
            return "" if _one_action(new) else "each added line must be one action the Studio can replay (not a check)"
        return _insertable(new)
    if hint and _is_check(old):
        return "" if new.strip() == old.strip() else "a check must stay as it is (changing what it expects would hide a bug)"
    if hint:
        if _is_check(new):
            return "it turned an action into a check"
        return "" if _one_action(new) else "the line could not be replayed"
    if _is_check(old) != _is_check(new):
        return "it turned an action into a check or a check into an action"
    if re.search(r"#[A-Za-z][\w-]*[A-Za-z]\d+(?![\w-])|\[id=[\\\"']*[A-Za-z][\w-]*[A-Za-z]\d+[\\\"']*\]", new):
        return ("it used an id with a number that changes every time the screen opens; use [id^=\"<idStart>\"] "
                "or another attribute")
    if re.search(r"\.(?:nth|first|last)\(", new):
        return "it found the field by its position (nth/first/last)"
    if not (_screen_ok(new, screen) or _memory_ok(new)):
        return "it used a field that was not on the screen"
    if not _same_kind_of_step(old, new):
        return "the line could not be replayed or did something else than the recorded step"
    return ""


# ==================================================================== replay

def start_replay(code: str, name: str, module: str, author: str, owner: dict | None = None,
                 live: str = "", direct_mode: bool = False) -> str:
    """live: "screen" = on a server screen shown in the page, "window" = a browser window on this PC, "" = hidden.
    direct_mode: a recorded script runs AS RECORDED in Playwright (direct.py). Then no fix is tried by itself: the
    QA sees the failure at once and chooses Fix with AI, Try again or Save as it is."""
    jid = _new_id("r")
    s = state.load_settings()
    JOBS[jid] = {"id": jid, "kind": "replay", "state": "queued", "attempt": 0, "max": 0 if direct_mode else s["fix_attempts"],
                 "direct": bool(direct_mode),
                 "aiFixes": 0, "steps": [], "err": None, "code": code, "orig_code": code, "fixedLines": [],
                 "triedFixes": [], "giveUp": False,
                 "tokens": {"local": 0, "ai": 0}, "log": "", "name": name, "module": module, "author": author,
                 "case_id": "", "fixText": "", "dir": str(RUNS_DIR / f"replay_{jid}"), "_owner": owner,
                 "created": time.time(), "_stop": threading.Event(), "live": live}
    _prune_jobs()
    JOBS[jid]["_thread"] = threading.Thread(target=_replay_thread, args=(jid,), daemon=True)
    JOBS[jid]["_thread"].start()
    return jid


def fix_with_hint(jid: str, code: str, hint: str) -> dict:
    """The manual QA watched the failed replay and wrote what is wrong: the AI fixes the failing line with that note
    (and the code knowledge base), and the replay runs again with the note kept for its later fixes. The script the
    QA had (with their own edits) is what a failed replay goes back to."""
    j = JOBS.get(jid)
    if not j:
        raise KeyError("replay not found")
    hint = (hint or "").strip()
    if hint and len(hint) < 5:
        raise ValueError("Write in a few words what is wrong or what the app needs at this step (or leave it empty).")
    if not hint and not j.get("direct"):
        raise ValueError("Write in a few words what is wrong or what the app needs at this step.")
    if j.get("state") not in ("failed", "stopped"):
        raise ValueError("The replay is still running: wait until it stops, then tell the AI what to fix.")
    err = j.get("err") or {}
    code = code or j["code"]
    lines = code.split("\n")
    want = (err.get("lineText") or "").strip()
    at = next((k for k, x in enumerate(lines) if want and x.strip() == want), -1)
    if at < 0:
        raise ValueError("The line where the replay stopped is not in the script any more (it was edited). "
                         "Press 'Try replay again' first, then tell the AI what to fix.")
    j.update(code=code, orig_code=code, fixedLines=[], triedFixes=[], hint=hint)
    j.setdefault("tokens", {"local": 0, "ai": 0})
    ok, msg = ai_fix(j, at, err.get("err") or err.get("plain") or "", hint=hint)
    if not ok:
        return {"ok": False, "why": msg}
    out = {"ok": True, "why": j.get("fixText") or "", "added": msg, "code": j["code"]}
    retry(jid)
    return out


def retry(jid: str, code: str = "") -> str:
    """Replay again. code: the script as it is in the QA's editor now (they may have changed it by hand)."""
    j = JOBS.get(jid)
    if not j:
        raise KeyError("replay not found")
    th = j.get("_thread")
    if th is not None and th.is_alive() and j.get("state") in ("queued", "running", "fixing"):
        return jid                    # already replaying again (Fix with AI starts it; the page asks again)
    if code and code.strip() and code != j.get("code"):
        j.update(code=code, orig_code=code, fixedLines=[])
    j.update(state="queued", giveUp=False, err=None, attempt=0, aiFixes=0, _stop=threading.Event())
    j["_thread"] = threading.Thread(target=_replay_thread, args=(jid,), daemon=True)
    j["_thread"].start()
    return jid


def _live_screen(job: dict, opts: dict):
    """A live replay: on the server a screen of its own (shown in the Studio page over noVNC), on this PC a visible
    browser window. When no screen is free the replay runs hidden, with its step screenshots as before."""
    if job.get("live") == "window":
        opts["headed"] = True
        return None
    if job.get("live") != "screen":
        return None
    from ui_studio import remote_screen
    try:
        scr = remote_screen.open_screen((job.get("_owner") or {}).get("username", ""))
    except Exception as e:  # noqa: BLE001
        _log(job, f"No live screen for this replay ({e}); its step screenshots are shown.")
        return None
    opts["display"] = f":{scr['display']}"
    job["screen"] = scr
    return scr


def stop_replay(jid: str) -> dict:
    """The QA discarded the recording while its replay was going: stop at the next step (no AI fix, nothing kept).
    A replay that waits for a browser leaves the queue at once."""
    j = JOBS.get(jid)
    if not j or j.get("kind") != "replay":
        raise KeyError("replay not found")
    if j.get("state") not in ("queued", "running", "fixing"):
        return {"ok": True, "state": j.get("state")}
    j.setdefault("_stop", threading.Event()).set()
    with _slot_cv:
        _slot_cv.notify_all()
    return {"ok": True, "state": "stopping"}


def _step_text(st: dict) -> str:
    return st.get("note") or f"{st.get('action')} {st.get('target') or ''} {st.get('value') or ''}".strip()


def _undo_fixes(job: dict) -> None:
    """The replay did not pass: the lines the fixes added (a close-popup, a wait, a setting, an AI line) did not make
    the test work, so the script goes back to what the QA recorded or wrote. Keeping them put lines into the saved
    test that nobody recorded (seen 08-Dec-2026: closePopup / waitForTimeout in recorded tests). They are listed in
    triedFixes so the QA still sees what was tried."""
    orig = job.get("orig_code")
    if orig is None or job.get("code") == orig:
        return
    job["triedFixes"] = list(dict.fromkeys(job.get("triedFixes", []) + job.get("fixedLines", [])))
    job["code"], job["fixedLines"] = orig, []
    _log(job, f"Replay did not pass: the {len(job['triedFixes'])} line(s) the fixes added were taken out again; "
              "the script is as recorded.")


def _replay_thread(jid: str, play=None):
    job = JOBS[jid]
    try:
        _replay_loop(job, play)
    finally:
        if job.get("state") != "passed":
            _undo_fixes(job)


def _replay_loop(job: dict, play=None):
    jid = job["id"]
    if job.get("direct"):
        return _replay_direct(job, play)
    play = play or _player(job)
    stop = job.setdefault("_stop", threading.Event())
    try:
        while True:
            if stop.is_set():
                job.update(state="stopped", giveUp=True)
                return
            job["attempt"] += 1
            job["state"] = "running"
            conv = script.to_steps(job["code"])
            steps = conv["steps"]
            job["steps"] = [{"text": _step_text(s), "status": "todo", "secs": 0} for s in steps]
            if conv["unknown"] or not steps:
                u = conv["unknown"]
                job.update(state="failed", giveUp=True, err={
                    "plain": (f"{len(u)} line(s) in the script cannot be replayed." if u else "The script has no actions."),
                    "err": "\n".join(f"line {x['line']}: {x['text']}  → {x['why']}" for x in u),
                    "lineText": u[0]["text"] if u else "", "fixText": ""})
                return
            lines = job["code"].split("\n")

            def on_step(ci, si, status, secs, shot, _j=job):
                if 0 <= si < len(_j["steps"]):
                    _j["steps"][si].update(status=status, secs=secs)
                if shot:                         # live view on the Record screen: the newest step screenshot
                    p = Path(str(shot))
                    if not p.is_absolute():      # a replay writes its shots in its own folder (no case sub-folder)
                        p = next((c for c in (Path(_j["dir"]) / p.name, Path(_j["dir"]) / "REPLAY" / p.name)
                                  if c.exists()), Path(_j["dir"]) / p.name)
                    _j["shot"] = str(p)
                    _j["shot_n"] = _j.get("shot_n", 0) + 1

            case = {"id": "REPLAY", "name": job["name"], "steps": steps,
                    "destructive": any(s.get("destructive") for s in steps) or _writes(steps)}
            with _slot(job, case):
                o = {"dir": job["dir"], "label": "replay " + jid, "video": False, "shots": True, "trace": False}
                scr = _live_screen(job, o)
                try:
                    res = play([case], o, on_step, lambda m: _log(job, m), stop)[0]
                    note_company(job, case, res)
                    for ob in res.get("optional_skipped") or []:   # why an optional step was skipped
                        if 0 < ob["step"] <= len(job["steps"]):
                            job["steps"][ob["step"] - 1].update(status="skip", why="optional, did not apply: " + ob["why"])
                finally:
                    if scr:
                        from ui_studio import remote_screen
                        remote_screen.close_screen(scr)
                        job["screen"] = None
            if stop.is_set():                              # discarded: no AI fix, no further attempt
                job.update(state="stopped", giveUp=True)
                return
            if res["outcome"] == "passed":
                job.update(state="passed", err=None)
                return
            if res["outcome"] == "skipped" or res.get("studio_problem"):    # nothing in the script for AI to fix
                job.update(state="failed", giveUp=True, err={"plain": res["error"] or "The test was skipped.",
                                                              "err": res["error"] or "", "lineText": "", "fixText": ""})
                return
            fi = res["failed_step"]
            st = steps[fi] if 0 <= fi < len(steps) else {}
            line_no = _locate(lines, st, conv)
            dg = diagnose(res["error"] or "", _step_text(st))
            from ui_studio.explain import explain
            job["err"] = {"plain": dg["plain"], "err": res["error"] or "", "lineText": lines[line_no].strip() if 0 <= line_no < len(lines) else "",
                          "fixText": "", "explain": explain(res["error"] or "", _step_text(st))}
            job["tokens"]["local"] += 1
            if job["aiFixes"] >= job["max"]:
                job.update(state="failed", giveUp=True)
                return
            job["state"] = "fixing"
            # first the fixes that need no AI (a covering window, a field switched off by a setting)
            ok, msg = auto_fix(job, line_no, res["error"] or "", _step_text(st))
            if not ok and dg["setting"]:
                job.update(state="failed", giveUp=True)       # a setting the Studio cannot name: AI cannot fix it
                return
            if not ok:
                ok, msg = ai_fix(job, line_no, res["error"] or "")
            if not ok:
                job["err"]["fixText"] = msg
                job.update(state="failed", giveUp=True)
                return
            job["aiFixes"] += 1
            job["err"]["fixText"] = job.get("fixText") or msg.strip()
    except Stopped:
        job.update(state="stopped", giveUp=True)
    except Exception as e:  # noqa: BLE001
        tb = traceback.format_exc()[-900:]
        _dev_log(job, tb)                # for developers: the server's log, not the QA's panel
        job.update(state="failed", giveUp=True, err={"plain": start_error(e, tb), "err": log_tail(job),
                                                      "lineText": "", "fixText": ""})


def _replay_direct(job: dict, play=None):
    """One replay of a recorded script as recorded (direct.py). Nothing is changed by itself after a failure."""
    from ui_studio import direct
    play = play or _direct_player(job)
    stop = job.setdefault("_stop", threading.Event())
    try:
        if stop.is_set():
            job.update(state="stopped", giveUp=True)
            return
        job["attempt"] += 1
        job["state"] = "running"
        code = job["code"]
        steps = direct.steps_of(code)
        job["steps"] = [{"text": s["text"], "status": "todo", "secs": 0} for s in steps]
        if not steps:
            job.update(state="failed", giveUp=True, err={"plain": "The script has no actions.", "err": "",
                                                          "lineText": "", "fixText": ""})
            return
        co = direct_company(code)
        lines = code.split("\n")

        def on_step(ci, si, status, secs, shot, _j=job):
            if 0 <= si < len(_j["steps"]) and status in ("ok", "bad", "doing"):
                _j["steps"][si].update(status=status, secs=secs if secs is not None else _j["steps"][si].get("secs", 0))
            if shot:
                _j["shot"] = str(shot)
                _j["shot_n"] = _j.get("shot_n", 0) + 1

        case = {"id": "REPLAY", "name": job["name"], "direct_code": code, "company": co,
                "steps": [{"action": "use_company", "value": co}] if co else [], "destructive": True}
        with _slot(job, case):
            o = {"dir": job["dir"], "label": "replay " + jid_of(job), "video": False, "shots": True, "trace": False}
            scr = _live_screen(job, o)
            try:
                res = play([case], o, on_step, lambda m: _log(job, m), stop)[0]
                note_company(job, case, res)
            finally:
                if scr:
                    from ui_studio import remote_screen
                    remote_screen.close_screen(scr)
                    job["screen"] = None
        if stop.is_set():
            job.update(state="stopped", giveUp=True)
            return
        if res["outcome"] == "passed":
            job.update(state="passed", err=None)
            return
        fi = res.get("failed_step", 0)
        ln = int(res.get("direct_line") or (steps[fi]["line"] if 0 <= fi < len(steps) else 0))
        line_text = lines[ln - 1].strip() if 0 < ln <= len(lines) else ""
        dg = diagnose(res["error"] or "", line_text)
        from ui_studio.explain import explain
        job["tokens"]["local"] += 1
        job.update(state="failed", giveUp=True, err={
            "plain": dg["plain"] if not res.get("studio_problem") else (res["error"] or dg["plain"]),
            "err": res["error"] or "", "lineText": line_text, "fixText": "",
            "explain": explain(res["error"] or "", line_text), "direct": True,
            "before_script": bool(res.get("studio_problem"))})
    except Stopped:
        job.update(state="stopped", giveUp=True)
    except Exception as e:  # noqa: BLE001
        tb = traceback.format_exc()[-900:]
        _dev_log(job, tb)
        job.update(state="failed", giveUp=True, err={"plain": start_error(e, tb), "err": log_tail(job),
                                                      "lineText": "", "fixText": ""})


def jid_of(job: dict) -> str:
    return str(job.get("id") or "")


def direct_company(code: str) -> str:
    """The QA test company a script runs in: its '// studio: company NAME' line."""
    m = re.search(r"//\s*studio:\s*company\s+(.+?)\s*$", code or "", re.M)
    return m.group(1).strip() if m else ""


def direct_branch(code: str) -> str:
    """The branch code of that company: its '// studio: branch CODE' line (2-Jan-2027; '' in older scripts, which open
    the company by its name as before). Two companies may have the same name; only the branch code is unique."""
    m = re.search(r"//\s*studio:\s*branch\s+(.+?)\s*$", code or "", re.M)
    return " ".join(m.group(1).split()) if m else ""


_EXC_LINE = re.compile(r"^[A-Za-z_][\w.]*(Error|Exception|Failed|Blocked|Stopped|Host|Timeout)\b[:]?")
_NOISE = ("[safety]", "[netguard]", "[window]")


def clean_log(text: str) -> str:
    """The run log as the QA sees it in the Run log box: without Python tracebacks (they stay in the job log for
    developers), without the exception lines that repeat the plain message, and without the framework's start-up
    notes ([safety], [netguard], [window])."""
    out, in_tb = [], False
    for ln in (text or "").splitlines():
        st = ln.strip()
        if ln.startswith("Traceback (most recent call last)") or st.startswith(("The above exception was",
                                                                               "During handling of the above")):
            in_tb = True
            continue
        if in_tb:
            if ln.startswith((" ", chr(9))) or not st or set(st) <= set("^~ "):
                continue
            in_tb = False
            if _EXC_LINE.match(st):
                continue
        if st.startswith(_NOISE) or (st and set(st) <= set("^~ ")) or st.startswith('File "'):
            continue
        if _EXC_LINE.match(st) and ":" in st[:80] and "." in st.split(":", 1)[0]:
            continue                     # "framework.auth.LoginBlocked: ..." left from a cut traceback
        out.append(ln)
    return chr(10).join(out) + (chr(10) if out else "")


def log_tail(job: dict, n: int = 12) -> str:
    """The last lines of a job's run log, without Python tracebacks (what the QA sees under a failed replay)."""
    out, in_tb = [], False
    for ln in (job.get("log") or "").splitlines():
        if ln.startswith("Traceback (most recent call last)"):
            in_tb = True
            continue
        if in_tb:
            if ln.startswith((" ", "\t")) or not ln.strip():
                continue
            in_tb = False
            continue                     # the exception line itself: the heading already says it in plain words
        if ln.strip():
            out.append(ln)
    return "\n".join(out[-n:])


def start_error(e: Exception, tb: str = "") -> str:
    """Plain words for 'the browser part could not even start'."""
    if isinstance(e, (SignInFailed, WorkerFailed)) and str(e):
        return str(e)
    low = (str(e) + tb).lower()
    if "executable doesn't exist" in low or "playwright install" in low:
        return "The Playwright browser is not installed on this PC. Run: python -m playwright install chromium"
    if "no module named" in low and "playwright" in low:
        return "Playwright is not installed. Run setup.bat first."
    # MargBooks did not answer: not a wrong login (27-Dec-2026 QA pass: "Page.goto: net::ERR_ABORTED at .../login"
    # was reported as "Check the URL, user and password", because the URL has the word login in it)
    net = re.search(r"net::(err_[a-z_]+)|econnreset|econnrefused|enotfound|socket hang up|getaddrinfo", low)
    if net:
        what = "net::" + net.group(1).upper() if net.group(1) else net.group(0)
        return (f"MargBooks did not answer (network: {what}) while signing in. Check that MargBooks opens in your "
                "browser and the internet works, then run again. Your login was not the problem.")
    if "login" in low or "sign" in low or "password" in low:
        return "Could not sign in. Check the URL, user and password in Settings, then press Test login."
    return "Could not start the browser run."


def _writes(steps: list[dict]) -> bool:
    return any(s.get("action") in ("save_form", "set_party", "add_item", "bulk_sale_bills", "retail_bill") for s in steps)


def _locate(lines: list[str], step: dict, conv: dict) -> int:
    """Script line number (0-based) of the action that produced this step."""
    ln = step.get("_line")
    if ln:
        return ln - 1
    return -1


def replay_status(jid: str) -> dict:
    j = JOBS.get(jid)
    if not j:
        raise KeyError("replay not found")
    keys = ("state", "attempt", "max", "aiFixes", "steps", "err", "code", "fixedLines", "tokens", "giveUp", "log")
    out = {k: j[k] for k in keys}
    out["triedFixes"] = j.get("triedFixes", [])   # lines a failed replay's fixes added and that were taken out
    out["settings"] = j.get("settings_live", [])   # Control Room settings the replays changed (live, and put back)
    out["waiting"] = j.get("waiting", "")          # why it is still in the queue (DEPLOY.md section 5)
    out["shot_n"] = j.get("shot_n", 0)             # the newest step screenshot (api/run/shot?id=<job>)
    out["screen"] = bool(j.get("screen") and not j["screen"].get("closed"))   # live: api/replay/screen?job=<job>
    if out["waiting"] and out["state"] == "running":
        out["state"] = "queued"
    return out


# ====================================================================== run

def start_run(ids: list[str], opts: dict, who: str = "", owner: dict | None = None) -> str:
    rid = _new_id("R-")
    JOBS[rid] = {"id": rid, "kind": "run", "state": "queued", "title": "Queued", "total": 0, "done": 0, "steps": [],
                 "current": None, "results": [], "seconds": 0, "who": who, "ids": ids, "opts": opts,
                 "dir": str(RUNS_DIR / f"run_{rid}"), "log": "", "_owner": owner, "created": time.time(),
                 "_stop": threading.Event()}
    _prune_jobs()
    threading.Thread(target=_run_thread, args=(rid,), daemon=True).start()
    return rid


def stop_run(rid: str, by: str = "") -> dict:
    """Stop a run: tests still waiting are not started, the test that is running stops at its next step (its
    clean-up steps still run, so the company is left as it was)."""
    j = JOBS.get(rid)
    if not j or j.get("kind") != "run":
        raise KeyError("run not found")
    if j.get("state") not in ("queued", "running"):
        return {"ok": True, "state": j.get("state")}
    j["_stop"] = j.get("_stop") or threading.Event()
    j["_stop"].set()
    j["stopped_by"] = by
    j["title"] = "Stopping…"
    with _slot_cv:
        _slot_cv.notify_all()
    return {"ok": True, "state": "stopping"}


def live_runs(viewer: dict | None) -> list[dict]:
    """Runs still going that this viewer may follow (their own; every run in local mode). A run that has a browser
    comes before one still waiting in the queue (after F5 the Run screen follows the first one, and its Stop must
    stop the run that is really running), newest first within each group."""
    out = [j for j in JOBS.values() if j.get("kind") == "run" and j.get("state") in ("queued", "running")
           and can_see(j["id"], viewer)
           and (viewer is None or (j.get("_owner") or {}).get("username") in (None, "", viewer.get("username")))]

    def _waits(j):
        return j.get("state") == "queued" or bool(j.get("waiting"))
    out.sort(key=lambda j: (_waits(j), -j.get("created", 0)))
    return [{"id": j["id"], "title": j.get("title", ""), "video": bool((j.get("opts") or {}).get("video", True)),
             "state": "queued" if _waits(j) else "running"} for j in out]


def _run_screen(job: dict) -> str:
    """The run's live screen (31-Dec-2026): on the server each run's browser opens on a screen of its own, shown on
    the Run screen as it happens (noVNC, watch only): signing in, company creation, every step. Opened once per run,
    when its first browser starts; closed when the run ends. '' = no screen (this PC, no Xvfb, all busy, or the run
    asked for none): the run goes on hidden with the newest step screenshot, as before."""
    scr = job.get("screen")
    if scr and not scr.get("closed"):
        return f":{scr['display']}"
    if job.get("_no_screen") or not (job.get("opts") or {}).get("live", True):
        return ""
    from ui_studio import mode, remote_screen
    if not (mode.SERVER and remote_screen.available()):
        return ""
    try:
        scr = remote_screen.open_screen((job.get("_owner") or {}).get("username", ""), kind="run")
    except Exception as e:  # noqa: BLE001
        job["_no_screen"] = True
        _log(job, f"No live screen for this run ({str(e)[:150]}): the newest step screenshot is shown instead.")
        return ""
    job["screen"] = scr
    return f":{scr['display']}"


def _run_thread(rid: str, play=None):
    from ui_studio import tests
    job = JOBS[rid]
    play = play or _mixed_player(job, _player(job))
    stop = job.setdefault("_stop", threading.Event())
    try:
        picked = tests.load_cases(job["ids"])
        cases = order_for_run(picked)
        if [c["id"] for c in cases] != [c["id"] for c in picked]:
            _log(job, "Tests of the same company run together (fewer sign-ins and setting changes): "
                      + ", ".join(c.get("display_id") or c["id"] for c in cases))
        cases = _in_own_company(job, cases)
        job.update(state="running", total=len(cases))
        shown = {"ci": -1}
        # the QA data these tests use is checked, and what is missing created, BEFORE the first test (testdata.py)
        try:
            from ui_studio import testdata
            testdata.prepare_for_run(job, cases, lambda m: _run_log(job, m), stop)
        except Stopped:
            pass                                  # the loop below sees the stop and ends the run as stopped
        except Exception as e:  # noqa: BLE001
            _log(job, f"Test data: the check could not run ({str(e)[:200]}); the tests run with the data that is there")
            _dev_log(job, traceback.format_exc()[-900:])

        def on_step(ci, si, status, secs, shot):
            if shown["ci"] != ci:
                shown["ci"] = ci
                c = cases[ci]
                job["current"] = {"id": c["id"], "name": c["name"]}
                job["title"] = f"{c['display_id']} · {c['name']}"
                job["steps"] = [{"text": _step_text(s), "status": "todo", "secs": 0} for s in c["steps"]]
                job.pop("phase", None)
            job.pop("note", None)                     # the steps now say what is happening
            if 0 <= si < len(job["steps"]):
                job["steps"][si].update(status=status, secs=secs)
            if shot:                                  # live view on the Run screen: the newest step screenshot
                job["shot"] = str(Path(job["dir"]) / cases[ci]["id"] / shot)
                job["shot_n"] = job.get("shot_n", 0) + 1
            job["seconds"] = run_seconds(job)
        o = {"dir": job["dir"], "label": rid, "video": job["opts"].get("video", True),
             "shots": job["opts"].get("shots", True), "trace": job["opts"].get("bugpack", True),
             "stop_first": job["opts"].get("stop_first", False)}
        # Tests in a row that use the same company run in ONE browser with ONE sign-in (each still gets its own
        # folder, steps, video and trace: opts["case_dirs"]). Before, every test started a browser and signed in
        # again (30 s here, 60-90 s on the busy server). A group is at most GROUP_MAX tests, so other QAs waiting
        # for the same company or login get their turn.
        all_res = []
        records: dict[int, dict] = {}
        saved: set[int] = set()
        halt = {"stop": False}

        def finish(ci, res):
            if ci in saved:
                return
            saved.add(ci)
            c = cases[ci]
            note_company(job, c, res)
            if res.get("outcome") == "failed" and job.get("data") is not None:
                try:
                    from ui_studio import testdata
                    testdata.after_failure(job, c, str(res.get("error") or ""))
                    res["error"] = testdata.explain_failure(job, c, str(res.get("error") or ""))
                except Exception:  # noqa: BLE001
                    pass
            n = len(c["steps"])
            if shown["ci"] == ci:
                for ob in res.get("optional_skipped") or []:         # the live list shows why it was skipped
                    if 0 < ob["step"] <= len(job["steps"]):
                        job["steps"][ob["step"] - 1].update(status="skip", why="optional, did not apply: " + ob["why"])
            passed = sum(1 for s in job["steps"] if s["status"] == "ok") if shown["ci"] == ci else (n if res["outcome"] == "passed" else 0)
            steps = [dict(s) for s in job["steps"]]
            real = _real_steps(res)
            if real:
                # a Playwright script's own steps, read from its report after the run (direct._play_spec,
                # 2-Jan-2027): saved in place of the one "Run the Playwright script" step, and shown on the Run screen
                steps = real
                passed = sum(1 for s in real if s["status"] == "ok")
                if shown["ci"] == ci:
                    job["steps"] = [dict(s) for s in real]
            record = _save_run(job, c, res, steps, passed)
            record["settings"] = list(res.get("settings") or [])   # Control Room settings it changed (Run screen)
            records[ci] = record
            job["results"].append(record)
            job["done"] += 1
            all_res.append(res)
            if res["outcome"] == "failed" and o["stop_first"]:
                halt["stop"] = True
            if ci + 1 < len(cases) and not stop.is_set():
                nxt = cases[ci + 1]
                job["title"] = f"{nxt['display_id']} · {nxt['name']} (getting the screen ready…)"
        for group in _groups(cases):
            if stop.is_set() or halt["stop"]:
                break
            c = cases[group[0]]
            dirs = [str(Path(job["dir"]) / cases[k]["id"]) for k in group]
            sub = dict(o, dir=dirs[0], case_dirs=dirs)
            job["next_title"] = f"{c['display_id']} · {c['name']} (starting the browser…)"
            job["current"] = None                     # no step of this case runs yet (the screen shows the note)
            job["steps"] = []
            if not str(job.get("title", "")).startswith(("Waiting", "Queued")):
                job["title"] = job["next_title"]
            r = None
            try:
                with _slot(job, c):
                    shown["ci"] = -1
                    disp = _run_screen(job)            # the browser opens on the run's live screen
                    if disp:
                        sub.update(display=disp, run_screen=True)
                    r = _call_play(play, [cases[k] for k in group], sub,
                                   lambda _ci, si, st, sc, sh, _g=group: on_step(_g[_ci], si, st, sc, sh),
                                   lambda m: _run_log(job, m), stop,
                                   on_case=lambda _ci, res, _g=group: finish(_g[_ci], res))
            except Stopped:
                break
            finally:
                job.pop("phase", None)
                job.pop("note", None)
            r = r or []
            for k, real in enumerate(group):          # the put back after the group came after its last test ended
                if k < len(r) and real in records and r[k].get("settings"):
                    records[real]["settings"] = list(r[k]["settings"])
            for k, real in enumerate(group):          # a player that did not report each test as it ended
                if real in saved:
                    continue
                if k < len(r):
                    finish(real, r[k])
                elif not stop.is_set() and not halt["stop"]:
                    finish(real, {"outcome": "failed", "error": "No result", "failed_step": 0, "shots": [], "seconds": 0})
        # the tests that never started: named on the Run screen and in the log, not only counted (27-Dec-2026 QA
        # pass: "2 tests not run" after Stop, and nothing at all after Stop at first failure)
        job["not_run"] = [{"id": c.get("display_id") or c["id"], "name": c.get("name", "")}
                          for k, c in enumerate(cases) if k not in saved]
        left = len(job["not_run"])
        if left:
            why = "you stopped the run" if stop.is_set() else "Stop at first failure: a test failed"
            _log(job, f"Not run ({why}): " + ", ".join(x["id"] for x in job["not_run"]))
        if stop.is_set():
            job.update(state="stopped", title=f"Run stopped{' by ' + job['stopped_by'] if job.get('stopped_by') else ''}"
                       + (f" · {left} test{'s' if left != 1 else ''} not run" if left else ""), seconds=run_seconds(job))
        elif halt["stop"] and left:
            job.update(state="done", title=f"Run finished · stopped at the first failure · {left} test"
                       f"{'s' if left != 1 else ''} not run", seconds=run_seconds(job))
        else:
            job.update(state="done", title="Run finished", seconds=run_seconds(job))
    except Exception as e:  # noqa: BLE001
        tb = traceback.format_exc()[-900:]
        job.update(state="error", title="Run stopped: " + start_error(e, tb), seconds=run_seconds(job))
        _dev_log(job, tb)
    finally:
        job.pop("waiting", None)
        if job.get("screen"):
            from ui_studio import remote_screen
            remote_screen.close_screen(job["screen"])
        _final_report(job)


def _in_own_company(job: dict, cases: list[dict]) -> list[dict]:
    """Run screen > "In my company" (company_mode.py): the tests that cannot run in the QA's company are skipped with
    the reason (job["skipped"]), the others open it in place of their QA company. The default run: unchanged."""
    from ui_studio import company_mode
    c = company_mode.opts_of(job.get("opts"))
    if c["mode"] != "mine":
        return cases
    job["company_mode"] = {k: c[k] for k in ("company", "trade", "gst", "second", "run_all")}
    keep, skipped = [], []
    for case in cases:
        ok, why, env = company_mode.apply(case, c)
        if ok:
            case["_env"] = env
            keep.append(case)
        else:
            skipped.append({"id": case["id"], "display_id": case.get("display_id") or case["id"],
                            "name": case.get("name", ""), "why": why})
    job["skipped"] = skipped
    _log(job, f"Running in your company {c['company']} ({company_mode.TRADE_LABEL[c['trade']]}"
              + (", GST registered" if c["gst"] else ", not GST registered")
              + (f"; second company {c['second']}" if c["second"] else "") + "): "
              + f"{len(keep)} test{'s' if len(keep) != 1 else ''} run there"
              + (f", {len(skipped)} skipped" if skipped else "") + ".")
    for s in skipped:
        _log(job, f"Skipped {s['display_id']}: {s['why']}")
    for case in keep:
        if case.get("_risky"):
            _log(job, f"Runs anyway (your choice) {case.get('display_id') or case['id']}: {case['_risky']} — it may fail for that reason")
    return keep


def _final_report(job: dict) -> None:
    """The run's final report (runreport.py): its facts are kept with the run, and in server mode it is mailed to who
    started it when a mail server is set. Never stops the run's end."""
    try:
        from ui_studio import runreport
        runreport.save_meta(job)
        if job.get("done"):
            job["report"] = True

            def go():
                try:
                    runreport.send_mail(job)
                except Exception as e:  # noqa: BLE001
                    _log(job, f"The final report could not be mailed: {str(e)[:200]}")
            threading.Thread(target=go, daemon=True).start()
    except Exception:  # noqa: BLE001
        _dev_log(job, traceback.format_exc()[-600:])


def _run_log(job: dict, m: str):
    """The run log, plus what the Run screen shows after the last step (saving the trace and video)."""
    _log(job, m)
    if str(m).startswith(SAVING_MSG):
        job["phase"] = "saving"
    elif str(m).startswith(_NOTE_PREFIXES):
        job["note"] = str(m)[:300]


# Run-log lines the Run screen shows while no step runs (signing in, stopping): without them a run hanging in the
# sign-in only showed "(starting the browser…)" with a running timer for 14 minutes.
_NOTE_PREFIXES = ("Signing in", "Signed in", "Session ended", "Sign-in try", "Stopping", "The run did not stop",
                  "Video skipped")


def _call_play(play, cases, opts, on_step, on_log, stop, on_case=None):
    """Players take an optional stop event and on_case callback (test doubles may not)."""
    import inspect
    try:
        params = list(inspect.signature(play).parameters.values())
        takes = any(p.kind == p.VAR_POSITIONAL for p in params) or len(params) >= 5
        kw = on_case is not None and any(p.name == "on_case" or p.kind == p.VAR_KEYWORD for p in params)
    except (TypeError, ValueError):
        takes = kw = False
    if not kw:
        opts = {k: v for k, v in opts.items() if k != "case_dirs"}     # one folder: the player cannot report per test
        if len(cases) > 1:
            out = []
            for k, c in enumerate(cases):     # a player without per-test results: one test at a time, as before
                sub = dict(opts, dir=str(Path(opts["dir"]).parent / c["id"]))
                step = (lambda _ci, si, st, sc, sh, _k=k: on_step(_k, si, st, sc, sh))
                r = play([c], sub, step, on_log, stop) if takes else play([c], sub, step, on_log)
                out.extend(r or [])
                if on_case and r:
                    on_case(k, r[0])
                if stop is not None and stop.is_set():
                    break
            return out
        return play(cases, opts, on_step, on_log, stop) if takes else play(cases, opts, on_step, on_log)
    return play(cases, opts, on_step, on_log, stop, on_case=on_case)


def _company_value(case: dict) -> str:
    """The company a case switches to, as written (the baseline file is found by it)."""
    for st in case.get("steps") or []:
        if st.get("action") == "use_company" and (st.get("value") or st.get("target")):
            return str(st.get("value") or st.get("target")).strip()
    return ""


def _next_starts_same(cases: list[dict], ci: int) -> bool:
    """The test after this one starts in the same company: settings this one changed as preconditions are put back
    in that start's own Control Room visit (or kept, when it needs them too), not by a save of their own."""
    if ci + 1 >= len(cases) or not settings.ALLOW_DESTRUCTIVE:
        return False
    nxt = cases[ci + 1]
    co = _company_value(cases[ci])
    first = next((st for st in nxt.get("steps") or [] if st.get("action") == "use_company"), None)
    if not co or not first or first.get("no_baseline") or _company_value(nxt) != co:
        return False
    return True


GROUP_MAX = 10      # tests run in one browser before the company and login are free for others a moment


def _settings_need(case: dict) -> tuple:
    """The Control Room settings a test sets before its first screen (its preconditions), as a sortable key."""
    need = []
    for st in case.get("steps") or []:
        a = st.get("action")
        if a in ("ensure_setting", "set_setting"):
            need.append(str(st.get("value") or st.get("target") or "").strip().lower())
        elif a not in ("use_company", "note", "sleep"):
            break
    return tuple(sorted(need))


def order_for_run(cases: list[dict]) -> list[dict]:
    """Tests of the same company run together (companies keep the order they first appear in), and inside a
    company the tests that need the same settings follow each other: fewer sign-ins, company switches and
    setting changes back and forth. Every test still runs, with every step and its own settings.
    STUDIO_RUN_REORDER=0 keeps the order as picked."""
    if os.environ.get("STUDIO_RUN_REORDER", "1").strip().lower() in ("0", "false", "no", "off") or len(cases) < 3:
        return list(cases)
    first: dict[str, int] = {}
    for k, c in enumerate(cases):
        first.setdefault(_case_company(c), k)
    return [c for _, c in sorted(enumerate(cases), key=lambda kc: (first[_case_company(kc[1])],
                                                                   _settings_need(kc[1]), kc[0]))]


def _groups(cases: list[dict]) -> list[list[int]]:
    """Indexes of tests in a row that use the same company, at most GROUP_MAX each."""
    out: list[list[int]] = []
    last = object()
    for k, c in enumerate(cases):
        co = _case_company(c)
        if out and co == last and len(out[-1]) < GROUP_MAX:
            out[-1].append(k)
        else:
            out.append([k])
        last = co
    return out


def _real_steps(res: dict) -> list[dict]:
    """The steps a player read back from the script after the run (res["steps"], direct._play_spec): each
    {"text", "status" ok/bad/skip, "secs", "why"?}; [] when it gave none."""
    out = []
    for s in res.get("steps") or []:
        if isinstance(s, dict) and str(s.get("text") or "").strip():
            st = {"text": str(s["text"]), "status": s.get("status") if s.get("status") in ("ok", "bad", "skip") else "skip",
                  "secs": s.get("secs")}
            if s.get("why"):
                st["why"] = str(s["why"])
            out.append(st)
    return out


def _save_run(job: dict, c: dict, res: dict, steps: list[dict], passed: int) -> dict:
    import json
    seq = _next_run_seq()
    real = _real_steps(res)
    if real:                                  # the script's own steps (direct._play_spec), whoever called this
        steps, passed = real, sum(1 for s in real if s["status"] == "ok")
    rid = f"R-{seq:04d}"
    result = {"passed": "Pass", "failed": "Fail", "skipped": "Skip", "blocked": "Blocked"}[res["outcome"]]
    fa = res.get("failed_step", -1)
    for k, s in enumerate(steps):             # only finished statuses are stored ("doing" is the live screen's)
        if s["status"] == "doing":
            s["status"] = "bad" if res["outcome"] == "failed" and k == fa else "skip"
        if s["status"] == "todo":
            s["status"] = "skip"
    opt = res.get("optional_skipped") or []
    for o in opt:                             # an optional step that did not apply: the report says why
        if 0 < o["step"] <= len(steps):
            steps[o["step"] - 1]["status"] = "skip"
            steps[o["step"] - 1]["why"] = "optional, did not apply: " + o["why"]
    if res["outcome"] == "passed":
        passed = sum(1 for s in steps if s["status"] == "ok")
    note = ("Note: " + "; ".join(f"step {o['step']} ({o['text'][:60]}) is optional and did not apply: {o['why'][:100]}"
                                 for o in opt[:5])) if opt and res["outcome"] == "passed" else ""
    row = {"id": rid, "test_id": c["display_id"], "name": c["name"], "module": c["module"], "author": c["author"],
           "at": time.strftime("%d-%b-%Y %H:%M"), "passed": passed,
           "total": len(steps), "result": result,
           "err": res.get("error") or ("Note: test data this test needs had been used up by other tests; Studio put "
                                       "it back and ran the test again." if res.get("data_repaired") else note),
           "fail_at": res.get("failed_step", -1), "steps": json.dumps(steps),
           "dir": str(Path(job["dir"]) / c["id"]), "ai_fixes": 0, "ts": time.time(),
           "run_by": (job.get("_owner") or {}).get("username") or job.get("who") or "",
           "seconds": float((res.get("timing") or {}).get("total") or res.get("seconds") or 0),
           "timing": json.dumps(res.get("timing") or {})}
    row["company"], own = ran_in(c)
    row["own_company"] = 1 if own else 0
    # the failure in simple words is stored with the run's real error, so every report shows the same summary
    from ui_studio.explain import explain
    fa = row["fail_at"] if isinstance(row["fail_at"], int) else -1
    summary = explain(row["err"], steps[fa].get("text", "") if 0 <= fa < len(steps) else "", result)
    row["explain"] = json.dumps(summary, ensure_ascii=False) if summary else ""
    with state.db() as con:
        con.execute("INSERT OR REPLACE INTO runs(id,test_id,name,module,author,at,passed,total,result,err,fail_at,steps,"
                    "dir,ai_fixes,ts,run_by,explain,seconds,timing,company,own_company) VALUES(:id,:test_id,:name,:module,"
                    ":author,:at,:passed,:total,:result,:err,:fail_at,:steps,:dir,:ai_fixes,:ts,:run_by,:explain,:seconds,"
                    ":timing,:company,:own_company)", row)
    from ui_studio.explain import failed_check
    return {"run_id": rid, "test": c["display_id"], "result": result, "passed": row["passed"], "total": row["total"],
            "err": row["err"], "failAt": row["fail_at"], "explain": summary, "timing": res.get("timing") or {},
            "company": row["company"],
            # the failed check in plain words, above the technical message on the Run screen (2-Jan-2027)
            "check": failed_check(row["err"]) if result != "Pass" else "",
            "step": steps[fa].get("text", "") if result != "Pass" and 0 <= fa < len(steps) else ""}


def ran_in(c: dict) -> tuple[str, bool]:
    """(company, own) the test really ran in, kept with its run: the QA's own company in a 'mine' run (company_mode.py,
    plus the second company when it has one), else the QA company its steps or script open ('' when it picks none
    and MargBooks opened the login's last company)."""
    own = str(c.get("_run_company") or "").strip()
    if own:
        names = [own] + [v for v in dict.fromkeys((c.get("_company_map") or {}).values()) if v and v != own]
        return " + ".join(names), True
    co = next((str(st["value"]).strip() for st in c.get("steps") or []
               if st.get("action") == "use_company" and st.get("value")), "")
    if not co and (c.get("pw_spec") or c.get("direct_code")):
        try:
            from ui_studio import company_mode
            co = " + ".join(company_mode.companies_used(c)[:2])
        except Exception:  # noqa: BLE001  (the run is saved whatever this says)
            co = ""
    return co or str(c.get("company") or (c.get("ver") or {}).get("company") or "").strip(), False


def _next_run_seq() -> int:
    with state.db() as con:
        r = con.execute("SELECT COALESCE(MAX(CAST(SUBSTR(id,3) AS INTEGER)),0)+1 n FROM runs").fetchone()
    return int(r["n"])


def _prune_jobs(keep_hours: float = 12):
    """Finished jobs stay in memory for the Run screen; drop the ones older than keep_hours."""
    now = time.time()
    for k in [k for k, j in list(JOBS.items())
              if j.get("state") in ("done", "error", "passed", "failed", "stopped") and now - j.get("created", now) > keep_hours * 3600]:
        JOBS.pop(k, None)


def can_see(job_id: str, viewer: dict | None) -> bool:
    """Server mode: a run or replay belongs to who started it (admins see all)."""
    j = JOBS.get(job_id)
    if not j or viewer is None:
        return bool(j)
    owner = (j.get("_owner") or {}).get("username")
    return not owner or owner == viewer.get("username") or viewer.get("role") == "admin"


def queue() -> dict:
    """What the browsers are doing now (Run screen / admin)."""
    from ui_studio import mode
    running = [{"id": j["id"], "kind": j.get("kind"), "by": (j.get("_owner") or {}).get("username", ""),
                "title": j.get("title", ""), "waiting": j.get("waiting", "")}
               for j in JOBS.values() if j.get("state") in ("queued", "running", "fixing")]
    return {"max_browsers": mode.MAX_BROWSERS, "busy": _busy["n"], "jobs": running}


def run_status(rid: str) -> dict:
    j = JOBS.get(rid)
    if not j:
        raise KeyError("run not found")
    out = {k: j[k] for k in ("state", "title", "total", "done", "steps", "current", "results", "seconds", "log")}
    out["log"] = clean_log(out["log"])                   # the QA's Run log box: no tracebacks (they stay in the job)
    out["shot_n"] = j.get("shot_n", 0)
    out["screen"] = bool(j.get("screen") and not j["screen"].get("closed"))   # Run screen: show the live screen
    out["report"] = bool(j.get("report"))              # the final report is ready (Run screen buttons)
    out["waiting"] = j.get("waiting", "")          # why it waits (the Run screen shows it; DEPLOY.md section 5)
    out["blocker"] = j.get("blocker") if out["waiting"] else None   # what it waits for + what stopping it does
    out["waited"] = j.get("waited", 0)
    out["phase"] = j.get("phase", "") if j.get("state") == "running" else ""    # "saving": after the last step
    if j.get("state") in ("queued", "running"):
        out["seconds"] = run_seconds(j)            # live, and without the time spent waiting
    if out["waiting"] and out["state"] == "running":
        out["state"] = "queued"
    out["stopping"] = bool(j.get("_stop") and j["_stop"].is_set() and j.get("state") in ("queued", "running"))
    out["note"] = j.get("note", "") if j.get("state") == "running" else ""   # what happens while no step runs
    out["settings_live"] = j.get("settings_live", [])     # Control Room settings changed so far (live)
    out["data"] = [{k: e.get(k) for k in ("company", "want", "have", "created", "failed", "state")}
                   for e in j.get("data") or []]          # test data checked / created before the tests
    out["company_mode"] = j.get("company_mode") or {}     # a run in the QA's own company (company_mode.py)
    out["skipped"] = j.get("skipped") or []               # ... and the tests skipped there, with why
    out["not_run"] = j.get("not_run") or []               # tests that never started (Stop / Stop at first failure)
    return out


def run_shot(rid: str) -> Path:
    """The newest step screenshot of a run (Run screen live view)."""
    j = JOBS.get(rid)
    p = Path(j["shot"]) if j and j.get("shot") else None
    if not p or not p.exists() or p.suffix.lower() != ".png":
        raise KeyError("no screenshot yet")
    root = Path(j["dir"]).resolve()
    if root not in p.resolve().parents:
        raise KeyError("no screenshot yet")
    return p
