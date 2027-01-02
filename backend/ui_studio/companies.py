"""Record screen: the companies of the QA's own MargBooks login, and creating a new one.

  - list:   sign in with the QA's login and URL, read the Organisation List (test-scripts/studio_tools/companies.spec.ts).
            The answer is kept per (login, URL) for CACHE_MINUTES, so the Record screen shows it at once next time.
            Since 2-Jan-2027 also one row per company with its branch code ("rows"): same-named companies stay apart.
  - create: open Create Company in a window the QA sees (their PC, or the Studio's live screen on the server),
            with the name typed in; the QA fills the rest and saves; the new company joins the QA test companies
            (the QA made it for testing) and the list (test-scripts/studio_tools/createCompany.spec.ts).
  - prepare: make a MargBooks login + URL ready for the Playwright scripts (test-scripts/studio_tools/prepareLogin.spec.ts):
            every QA company of test-scripts/lib/qa_world.json that the login does not have is created like the one on the
            main QA login. Started by itself when a QA saves their MargBooks login, or by "Prepare again" in Settings;
            its result is kept per (login, URL) in prepared_logins.json beside the Studio database.
All run as background jobs in executor.JOBS (kind "tool"): /api/record/companies/status follows them, and a
create job's live screen is shown like a replay's (api/replay/screen?job=).
"""
from __future__ import annotations

import json
import os
import threading
import time
from pathlib import Path

from ui_studio import executor

CACHE: dict[tuple[str, str], dict] = {}
CACHE_MINUTES = 30
LIST_LIMIT = 240          # seconds: signing in + reading the list stops after this
CREATE_MINUTES = 15       # the QA's time to fill in and save the Create Company form
PREPARE_MINUTES = 60      # creating up to 16 companies, about 2-3 minutes each
_prep_lock = threading.Lock()


def prepared_file() -> Path:
    """prepared_logins.json beside the Studio database (server), else backend/config (a local Studio)."""
    if os.environ.get("STUDIO_DB"):
        return Path(os.environ["STUDIO_DB"]).parent / "prepared_logins.json"
    return Path(__file__).resolve().parents[1] / "config" / "prepared_logins.json"


def _pkey(owner: dict | None) -> str:
    u, url = _key(owner)
    return f"{u.lower()}|{url.rstrip('/')}"


def prepared(owner: dict | None) -> dict:
    """The last 'Prepare login' result of this login + URL ({} when it never ran)."""
    try:
        d = json.loads(prepared_file().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return d.get(_pkey(owner)) or {}


def _save_prepared(owner: dict | None, result: dict) -> None:
    f = prepared_file()
    with _prep_lock:
        try:
            d = json.loads(f.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            d = {}
        d[_pkey(owner)] = result
        f.parent.mkdir(parents=True, exist_ok=True)
        tmp = f.with_suffix(".tmp")
        tmp.write_text(json.dumps(d, indent=1, ensure_ascii=False), encoding="utf-8")
        tmp.replace(f)


def readiness(result: dict | None, preparing: bool = False, has_login: bool = True) -> dict:
    """What a QA must know BEFORE their tests run on this MargBooks login + URL (shown on Run and in Settings):
    what the Studio does first, and every thing that would stop the tests (login, plan / trial, company limit).
    state: ready | preparing | not_checked | attention (tests run, some may stop) | blocked (fix it first).
    issues: [{level: block|warn|info, title, text, fix}] from the last 'Prepare login' result (prepareLogin.spec.ts)."""
    d = result or {}
    issues: list[dict] = []

    def add(level: str, title: str, text: str, fix: str = "") -> None:
        issues.append({"level": level, "title": title, "text": text, "fix": fix})

    if not has_login:
        add("block", "No MargBooks login saved",
            "Your tests run with your own MargBooks login, and none is saved yet.",
            "Settings > My MargBooks login: enter the user ID, password and URL, then Save.")
        return {"state": "blocked", "issues": issues}
    if preparing:
        add("info", "Preparing your login",
            "The Studio is checking your MargBooks login and creating the QA companies it does not have. "
            "Tests you start now wait for it, then run.")
        return {"state": "preparing", "issues": issues}
    if not d.get("at"):
        add("info", "First, your login is prepared",
            "Before the first run the Studio signs in with your login, reads its companies and creates the QA "
            "companies the scripts use (like “QA GST Billing General”) that it does not have. That takes a few "
            "minutes per company; then the tests start.", "Settings > My MargBooks login > Prepare now (or just run).")
        return {"state": "not_checked", "issues": issues}
    err = str(d.get("error") or "")
    if err and not d.get("companies"):
        add("block", "Could not sign in to MargBooks",
            f"The Studio could not sign in or read the Organisation List with your login: {err[:300]}",
            "Check the user ID, password and URL in Settings > My MargBooks login (Test my login), then Prepare again.")
    if d.get("trial"):
        add("warn", "MargBooks plan / trial",
            f"MargBooks shows: “{d['trial']}”. MargBooks may refuse saves or some screens on this login, and the tests "
            "that need them fail.", "Subscribe or upgrade this MargBooks login's plan.")
    if d.get("blocked"):
        want = list(d.get("want") or [])
        missing = [n for n in want if n not in (d.get("have") or []) and n not in (d.get("created") or [])]
        add("block", "Plan limit: no room for more companies",
            f"MargBooks says: “{str(d['blocked'])[:240]}”. "
            + (f"Not created: {', '.join(missing)}. Tests in these companies stop as Blocked." if missing else ""),
            "Upgrade the plan or buy the GSTIN Add-On (or remove a company you do not use), then Prepare again.")
    if d.get("branches"):
        add("info", "QA companies made as branches",
            f"{len(d['branches'])} QA companies were created as branches of “{d.get('parent') or 'your organisation'}”, "
            "because the plan has no room for more organisations"
            + (f" (“{str(d.get('limit'))[:120]}”)" if d.get("limit") else "") + ". The tests run in them as usual.")
    if d.get("stopped"):
        add("warn", "Creating the QA companies stopped by itself",
            f"Prepare {str(d['stopped'])[:400]}. It stopped so your runs do not wait behind it. Tests in a missing "
            "company say so when they run.",
            "Create the missing QA companies by hand (Record > Create company), or Prepare again later.")
    elif d.get("error") and d.get("companies") and not d.get("ok"):
        add("info", "Prepare login was stopped",
            "It ended before all QA companies were checked (stopped, or it hit its time limit). The companies already "
            "made stay.", "Prepare again from Settings when no run is going.")
    for name, why in (d.get("failed") or {}).items():
        add("warn", f"{name} could not be created", str(why)[:300],
            "Prepare again; if it fails again, create it by hand (Record > Create company) or tell the admin.")
    if any(i["level"] == "block" for i in issues):
        state = "blocked"
    elif any(i["level"] == "warn" for i in issues):
        state = "attention"
    else:
        state = "ready"
    return {"state": state, "issues": issues}


def _key(owner: dict | None) -> tuple[str, str]:
    from config.settings import settings
    o = owner or {}
    return (str(o.get("mb_user") or "local"), str(o.get("mb_url") or settings.BASE_URL or ""))


def clean_rows(rows) -> list[dict]:
    """The rows of companies.json (companies.spec.ts, 2-Jan-2027): one per company row of the Organisation List, so
    two companies with the same name stay two entries, each with its branch code (the only unique thing) and, when
    known, its parent organisation and MargBooks ID. Only plain text goes on to the page."""
    out: list[dict] = []
    for r in rows if isinstance(rows, list) else []:
        if not isinstance(r, dict):
            continue
        name = " ".join(str(r.get("name") or "").split())[:120]
        if not name:
            continue
        row = {"name": name, "branch_code": " ".join(str(r.get("branch_code") or "").split())[:60]}
        for k in ("parent", "id"):
            v = " ".join(str(r.get(k) or "").split())[:120]
            if v:
                row[k] = v
        if r.get("branch"):
            row["branch"] = True
        out.append(row)
    return out


def cached(owner: dict | None) -> dict:
    got = CACHE.get(_key(owner))
    if got and time.time() - got["at"] < CACHE_MINUTES * 60:
        return {"companies": got["companies"], "rows": got.get("rows") or [], "at": got["at"]}
    return {}


def start(kind: str, owner: dict | None, live: str = "", name: str = "", bustype: str = "") -> str:
    """kind 'list', 'create' or 'prepare'. Returns the job id."""
    if kind not in ("list", "create", "prepare"):
        raise ValueError("unknown company job")
    if kind == "create":
        name = " ".join(str(name or "").split())
        if len(name) < 5:
            raise ValueError("Give the new company a name of at least 5 characters (MargBooks asks for 5).")
    who = str((owner or {}).get("mb_user") or "local")
    for j in executor.JOBS.values():                # the same job for the same login is going: join it
        if j.get("kind") == "tool" and j.get("tool") == kind and j.get("who") == who and j.get("state") in ("queued", "running") \
                and (kind != "create" or j.get("new_name") == name):
            return j["id"]
    jid = executor._new_id("c")
    job = {"id": jid, "kind": "tool", "tool": kind, "state": "queued", "title": "", "log": "", "error": "",
           "_owner": owner, "who": who, "live": live, "new_name": name, "created": time.time(),
           "dir": str(executor.RUNS_DIR / f"tool_{jid}"), "_stop": threading.Event(), "companies": [], "rows": [],
           "result": {}}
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
            elif job["tool"] == "prepare":
                _log(job, "Preparing your MargBooks login: creating the QA companies it does not have yet…")
                extra, limit = {}, PREPARE_MINUTES * 60
            else:
                _log(job, "Signing in with your MargBooks login to read your companies…")
                extra, limit = {}, LIST_LIMIT
            tool = {"list": "companies", "create": "createCompany", "prepare": "prepareLogin"}[job["tool"]]
            try:
                r = direct.run_tool(tool, job.get("_owner"), out, opts, lambda m: _log(job, m), job["_stop"], extra, limit)
            finally:
                if scr:
                    from ui_studio import remote_screen
                    remote_screen.close_screen(scr)
                    job["screen"] = None
        if job["tool"] == "prepare":
            # prepare.json is written as the tool goes, so a stop or a failure half way still says what was done
            try:
                d = json.loads((out / "prepare.json").read_text(encoding="utf-8"))
            except (OSError, ValueError):
                d = {}
            d.update(at=time.time(), ok=bool(r["ok"]) and not d.get("failed") and not d.get("blocked"),
                     error="" if r["ok"] else str(r["error"])[:600])
            job["result"] = d
            _save_prepared(job.get("_owner"), d)
            if d.get("companies"):
                old = CACHE.get(_key(job.get("_owner"))) or {}
                # the names only: rows read earlier with their branch codes are kept for the names still there
                rows = [r for r in old.get("rows") or [] if r.get("name") in d["companies"]]
                CACHE[_key(job.get("_owner"))] = {"companies": d["companies"], "rows": rows, "at": time.time()}
            _log(job, f"Ready: {len(d.get('have') or [])} QA companies were there, {len(d.get('created') or [])} created"
                      + (f", {len(d['failed'])} could not be created" if d.get("failed") else "")
                      + (f". {d['blocked']}" if d.get("blocked") else ""))
            if not r["ok"]:
                raise RuntimeError(r["error"])
            job["state"] = "done"
            return
        if not r["ok"]:
            raise RuntimeError(r["error"])
        if job["tool"] == "list":
            d = json.loads((out / "companies.json").read_text(encoding="utf-8"))
            job["companies"] = list(d.get("companies") or [])
            job["rows"] = clean_rows(d.get("rows"))
            CACHE[_key(job.get("_owner"))] = {"companies": job["companies"], "rows": job["rows"], "at": time.time()}
            _log(job, f"{len(job['companies'])} companies found for your login"
                      + (f" ({len(job['rows'])} rows with their branch code)" if d.get("has_branch_code") else ""))
            if job["rows"] and not d.get("has_branch_code"):
                _log(job, "The company list shows no Branch Code: companies are told apart by their name only")
            try:                    # their MargBooks IDs: the "one run per company" lock of this login (qa_ids)
                from ui_studio import qa_ids
                u, url = _key(job.get("_owner"))
                if u != "local":
                    qa_ids.learn(url, u, job["rows"])
                else:
                    from config.settings import settings
                    qa_ids.learn(url, settings.USER, job["rows"])
            except Exception:  # noqa: BLE001  (a cache only)
                pass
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
                if got.get("rows"):          # its branch code is read with the list next time
                    got["rows"] = got["rows"] + [{"name": d["name"], "branch_code": ""}]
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
            "rows": j.get("rows") or [], "result": j.get("result") or {}, "tool": j["tool"],
            "screen": bool(j.get("screen") and not j["screen"].get("closed"))}


def stop(jid: str) -> dict:
    j = executor.JOBS.get(jid)
    if j and j.get("kind") == "tool" and j.get("state") in ("queued", "running"):
        j["_stop"].set()
    return {"ok": True}
