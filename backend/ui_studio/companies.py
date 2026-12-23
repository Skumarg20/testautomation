"""Record screen: the companies of the QA's own MargBooks login, and creating a new one.

  - list:   sign in with the QA's login and URL, read the Organisation List (test-scripts/studio_tools/companies.spec.ts).
            The answer is kept per (login, URL) for CACHE_MINUTES, so the Record screen shows it at once next time.
  - create: open Create Company in a window the QA sees (their PC, or the Studio's live screen on the server),
            with the name typed in; the QA fills the rest and saves; the new company joins the QA test companies
            (the QA made it for testing) and the list (test-scripts/studio_tools/createCompany.spec.ts).
Both run as background jobs in executor.JOBS (kind "tool"): /api/record/companies/status follows them, and a
create job's live screen is shown like a replay's (api/replay/screen?job=).
"""
from __future__ import annotations

import json
import threading
import time
from pathlib import Path

from ui_studio import executor

CACHE: dict[tuple[str, str], dict] = {}
CACHE_MINUTES = 30
LIST_LIMIT = 240          # seconds: signing in + reading the list stops after this
CREATE_MINUTES = 15       # the QA's time to fill in and save the Create Company form


def _key(owner: dict | None) -> tuple[str, str]:
    from config.settings import settings
    o = owner or {}
    return (str(o.get("mb_user") or "local"), str(o.get("mb_url") or settings.BASE_URL or ""))


def cached(owner: dict | None) -> dict:
    got = CACHE.get(_key(owner))
    if got and time.time() - got["at"] < CACHE_MINUTES * 60:
        return {"companies": got["companies"], "at": got["at"]}
    return {}


def start(kind: str, owner: dict | None, live: str = "", name: str = "", bustype: str = "") -> str:
    """kind 'list' or 'create'. Returns the job id."""
    if kind not in ("list", "create"):
        raise ValueError("unknown company job")
    if kind == "create":
        name = " ".join(str(name or "").split())
        if len(name) < 5:
            raise ValueError("Give the new company a name of at least 5 characters (MargBooks asks for 5).")
    who = str((owner or {}).get("mb_user") or "local")
    for j in executor.JOBS.values():                # the same job for the same login is going: join it
        if j.get("kind") == "tool" and j.get("tool") == kind and j.get("who") == who and j.get("state") in ("queued", "running") \
                and (kind == "list" or j.get("new_name") == name):
            return j["id"]
    jid = executor._new_id("c")
    job = {"id": jid, "kind": "tool", "tool": kind, "state": "queued", "title": "", "log": "", "error": "",
           "_owner": owner, "who": who, "live": live, "new_name": name, "created": time.time(),
           "dir": str(executor.RUNS_DIR / f"tool_{jid}"), "_stop": threading.Event(), "companies": [], "result": {}}
    executor.JOBS[jid] = job
    threading.Thread(target=_work, args=(job, bustype), daemon=True, name=f"company-{kind}-{jid}").start()
    return jid


def _log(job: dict, m: str):
    job["log"] = (job["log"] + str(m).rstrip() + "\n")[-8000:]


def _work(job: dict, bustype: str):
    from ui_studio import direct
    out = Path(job["dir"])
    try:
        with executor._slot(job, {"steps": []}):       # one sign-in per MargBooks login at a time
            job["state"] = "running"
            opts: dict = {}
            scr = None
            if job["tool"] == "create":
                scr = executor._live_screen(job, opts)
                if not scr and not opts.get("headed"):
                    opts["headed"] = True               # the QA's own PC: a real window
                _log(job, f"Opening Create Company for “{job['new_name']}” with your MargBooks login…")
                extra = {"STUDIO_NEW_COMPANY": job["new_name"], "STUDIO_NEW_BUSTYPE": bustype or "",
                         "STUDIO_CREATE_MINUTES": str(CREATE_MINUTES)}
                limit = (CREATE_MINUTES + 6) * 60
            else:
                _log(job, "Signing in with your MargBooks login to read your companies…")
                extra, limit = {}, LIST_LIMIT
            try:
                r = direct.run_tool("companies" if job["tool"] == "list" else "createCompany", job.get("_owner"),
                                    out, opts, lambda m: _log(job, m), job["_stop"], extra, limit)
            finally:
                if scr:
                    from ui_studio import remote_screen
                    remote_screen.close_screen(scr)
                    job["screen"] = None
        if not r["ok"]:
            raise RuntimeError(r["error"])
        if job["tool"] == "list":
            d = json.loads((out / "companies.json").read_text(encoding="utf-8"))
            job["companies"] = list(d.get("companies") or [])
            CACHE[_key(job.get("_owner"))] = {"companies": job["companies"], "at": time.time()}
            _log(job, f"{len(job['companies'])} companies found for your login")
        else:
            d = json.loads((out / "created.json").read_text(encoding="utf-8"))
            if not d.get("ok"):
                raise RuntimeError(d.get("why") or "The company was not saved.")
            # the QA made it for testing: tests may use it (it joins the QA test companies of everyone)
            from framework import qa_company
            who = str((job.get("_owner") or {}).get("username") or "local")
            kept, added = qa_company.add_extra_company(d["name"], who)
            d.update(name=kept, added=added, qa_companies=sorted(qa_company.all_test_companies()))
            if added:
                from ui_studio import team
                team.log(who, "company_added", kept, "created in MargBooks from the Record screen")
            job["result"] = d
            got = CACHE.get(_key(job.get("_owner")))
            if got and d["name"] not in got["companies"]:
                got["companies"] = sorted(got["companies"] + [d["name"]])
            _log(job, f"{d['name']} was created")
        job["state"] = "done"
    except executor.Stopped as e:
        job.update(state="failed", error=str(e) or "Stopped.")
    except Exception as e:  # noqa: BLE001
        job.update(state="failed", error=str(e)[:600])
        _log(job, "Failed: " + job["error"])


def status(jid: str) -> dict:
    j = executor.JOBS.get(jid)
    if not j or j.get("kind") != "tool":
        raise KeyError("company job not found")
    return {"state": "queued" if j.get("waiting") else j["state"], "waiting": j.get("waiting", ""),
            "log": executor.clean_log(j["log"]), "error": j["error"], "companies": j.get("companies") or [],
            "result": j.get("result") or {}, "tool": j["tool"],
            "screen": bool(j.get("screen") and not j["screen"].get("closed"))}


def stop(jid: str) -> dict:
    j = executor.JOBS.get(jid)
    if j and j.get("kind") == "tool" and j.get("state") in ("queued", "running"):
        j["_stop"].set()
    return {"ok": True}
