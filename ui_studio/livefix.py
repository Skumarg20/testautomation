"""
"Fix it for me" on Record > Verify: a line that finds its element by position ('the second +', .nth(1)) is fixed
in the live app, so a QA who cannot write code only presses Confirm.

The script runs up to that line (with the QA's own MargBooks login, in a browser slot like any replay), the element
is looked at (nothing is clicked) and a stable way to it is found and checked in the page (framework.live_locator).
The result is the new script line, in the recorded style, plus plain words ("the '+' right after 'Sale'").
"""
from __future__ import annotations

import json
import re
import threading
import time
import traceback

from ui_studio import executor, script

_ACTION = re.compile(r"\.(click|dblclick|fill|press|check|uncheck|selectOption|hover|type|focus)\(")


def _js(s: str) -> str:
    return s.replace("\\", "\\\\").replace("'", "\\'")


def new_line(old: str, res: dict) -> str:
    """The recorded line with its locator replaced by the stable one (same action, same value)."""
    m = list(_ACTION.finditer(old))
    if not m or "await page." not in old:
        raise ValueError("This line cannot be changed automatically.")
    indent = old[:len(old) - len(old.lstrip())]
    tail = old[m[-1].start():].strip()
    kind, sel = res["kind"], res["sel"]
    if kind == "label":
        expr = f"getByLabel('{_js(sel)}', {{ exact: true }})"
    elif kind == "xpath":
        expr = f"locator('xpath={_js(sel)}')"
    else:
        expr = f"locator('{_js(sel)}')"
    return f"{indent}await page.{expr}{tail}"


# a running number glued to the id: 2+ digits anywhere, and even 1 digit on a chemist bill's patient / doctor boxes
# (#txtptmobile4 when recorded, #txtptmobile7 in the replay)
_RUNNING_ID = re.compile(r"^#([A-Za-z][A-Za-z_-]*[a-z])\d{2,}$|^#(txt(?:pt|dr)[a-z]+)\d+$")


def look_for(target: str) -> str:
    """Where the field is in the live page. '#txtptmobile58': the number changes on every page load (58, 73, 98),
    so the recorded id is not there any more; the box on screen whose id starts with 'txtptmobile' is."""
    m = _RUNNING_ID.match(str(target).strip())
    if m:
        return f'[id^="{m.group(1) or m.group(2)}"] >> visible=true'
    # a grid cell recorded with the mouse over its column: '.ag-column-hover' is there only while the mouse is,
    # so the cell is the one that has the focus now ('.ag-cell-focus')
    t = str(target)
    if t.startswith(".ag-cell") and ".ag-cell-focus" in t and re.search(r"\.ag-(?:column|row)-hover\b", t):
        return re.sub(r"\.ag-(?:column|row)-hover\b", "", t)
    return target


def start_all(code: str, lines: list[str], owner: dict | None = None) -> str:
    """All the position lines of a test in ONE browser pass: at each one the field is looked at, the step is done
    on it, and the test goes on to the next (8 lines took 8 browsers and about 8 minutes before)."""
    from ui_studio import verify
    nm = verify.r_new_mobile(code, {})
    run_code = nm.apply(code) if nm else code       # a new patient every pass (the one made before is there already)
    steps = script.to_steps(run_code)["steps"]
    # the lines are matched as the QA sees them: with the recorded number or with the new-number change
    norm = lambda ln: re.sub(r"\.fill\('(?:\d{10}|9[78]\{now\})'\)", ".fill('#M#')", ln.strip())   # patient 98, doctor 97
    want = [norm(ln) for ln in lines if ln.strip()]
    idx = [k for k, s in enumerate(steps) if norm(s.get("note") or "") in want and "target" in s]
    if not idx:
        raise ValueError("Those lines are not in the script any more. Verify the script again.")
    jid = executor._new_id("lf")
    job = {"id": jid, "kind": "livefix", "state": "queued", "line": "", "lines": [steps[k]["note"] for k in idx],
           "result": None, "results": [], "error": "", "log": "", "_owner": owner, "created": time.time(),
           "_stop": threading.Event(), "dir": str(executor.RUNS_DIR / f"livefix_{jid}")}
    executor.JOBS[jid] = job
    executor._prune_jobs()
    threading.Thread(target=_run_all, args=(jid, steps[:idx[-1] + 1], idx), daemon=True).start()
    return jid


def _run_all(jid: str, steps: list[dict], idx: list[int], play=None):
    from pathlib import Path
    job = executor.JOBS[jid]
    play = play or executor._player(job)
    outs = [Path(job["dir"]) / f"stable_{n}.json" for n in range(len(idx))]
    try:
        Path(job["dir"]).mkdir(parents=True, exist_ok=True)
        run = [dict(s) for s in steps]
        for n, k in enumerate(idx):
            run[k] = {"action": "inspect_locator", "target": look_for(steps[k]["target"]), "value": str(outs[n]),
                      "then": dict(steps[k]), "note": steps[k].get("note", "")}
        case = {"id": "LIVEFIX", "name": "Fix it for me", "steps": run, "destructive": executor._writes(steps)}
        job["state"] = "running"
        with executor._slot(job, case):
            res = play([case], {"dir": job["dir"], "label": "fix " + jid, "video": False, "shots": False,
                                "trace": False}, lambda *a: None, lambda m: executor._log(job, m), job["_stop"])[0]
        results, first_bad = [], ""
        for n, k in enumerate(idx):
            line = steps[k].get("note", "")
            found = json.loads(outs[n].read_text(encoding="utf-8")) if outs[n].exists() else None
            if found and found.get("ok"):
                results.append({"line": line, "ok": True, "new": new_line(line, found), "plain": found.get("plain", ""),
                                "how": found.get("how", "app")})
            else:
                why = (found or {}).get("why") or ""
                if not found:
                    why = ("The test stopped before this line: " + executor.diagnose(res.get("error") or "", "")["plain"]
                           + (f" ({res['error'].splitlines()[0][:200]})" if res.get("error") else ""))
                results.append({"line": line, "ok": False, "why": why})
                first_bad = first_bad or why
        job["results"] = results
        if all(r["ok"] for r in results):
            job["state"] = "done"
        else:
            if any(r["ok"] for r in results):        # some fixed: the reason for the rest is a note, not an error
                job.update(state="partial", note=first_bad)
            else:
                job.update(state="failed", error=first_bad)
    except executor.Stopped:
        job.update(state="failed", error="Stopped.")
    except Exception as e:  # noqa: BLE001
        executor._log(job, traceback.format_exc()[-900:])
        job.update(state="failed", error=str(e)[:300] or "Could not open the app to look at these fields.")


def start(code: str, line: str, owner: dict | None = None) -> str:
    conv = script.to_steps(code)
    steps = conv["steps"]
    want = line.strip()
    i = next((k for k, s in enumerate(steps) if (s.get("note") or "").strip() == want), -1)
    if i < 0:
        raise ValueError("That line is not in the script any more. Verify the script again.")
    if "target" not in steps[i]:
        raise ValueError("This line does not find a field or button, so it cannot be fixed this way.")
    jid = executor._new_id("lf")
    job = {"id": jid, "kind": "livefix", "state": "queued", "line": line.rstrip(), "result": None, "error": "",
           "log": "", "_owner": owner, "created": time.time(), "_stop": threading.Event(),
           "dir": str(executor.RUNS_DIR / f"livefix_{jid}")}
    executor.JOBS[jid] = job
    executor._prune_jobs()
    threading.Thread(target=_run, args=(jid, steps[:i], steps[i]), daemon=True).start()
    return jid


def _run(jid: str, before: list[dict], bad: dict, play=None):
    from pathlib import Path
    job = executor.JOBS[jid]
    play = play or executor._player(job)
    out = Path(job["dir"]) / "stable.json"
    try:
        out.parent.mkdir(parents=True, exist_ok=True)
        inspect = {"action": "inspect_locator", "target": look_for(bad["target"]), "value": str(out),
                   "note": "Look at the field the recording found by its position"}
        case = {"id": "LIVEFIX", "name": "Fix it for me", "steps": [dict(s) for s in before] + [inspect],
                "destructive": executor._writes(before)}
        job["state"] = "running"
        with executor._slot(job, case):
            res = play([case], {"dir": job["dir"], "label": "fix " + jid, "video": False, "shots": False,
                                "trace": False}, lambda *a: None, lambda m: executor._log(job, m), job["_stop"])[0]
        if out.exists():
            found = json.loads(out.read_text(encoding="utf-8"))
            if found.get("ok"):
                job.update(state="done", result={**found, "new": new_line(job["line"], found)})
                return
            job.update(state="failed", error=found.get("why") or "No stable way was found.")
            return
        job.update(state="failed", error=executor.diagnose(res.get("error") or "", "")["plain"]
                   + (f" ({res['error'].splitlines()[0][:200]})" if res.get("error") else ""))
    except executor.Stopped:
        job.update(state="failed", error="Stopped.")
    except Exception as e:  # noqa: BLE001
        executor._log(job, traceback.format_exc()[-900:])
        job.update(state="failed", error=str(e)[:300] or "Could not open the app to look at this field.")


def status(jid: str) -> dict:
    j = executor.JOBS.get(jid)
    if not j or j.get("kind") != "livefix":
        raise KeyError("not found")
    out = {"state": j["state"], "error": j.get("error", ""), "result": j.get("result"), "results": j.get("results"), "note": j.get("note", ""),
           "waiting": j.get("waiting", "")}
    if out["waiting"] and out["state"] == "running":
        out["state"] = "queued"
    return out
