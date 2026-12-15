"""
Script Fixer agent: a recorded script failed on replay -> the agent fixes it end to end and learns from every fix.

HOW IT WORKS
------------
1. Learned fixes first (free, no AI). Every fix that ever made a replay pass is kept as a pattern with a score:
   wins (the replay got past that line / passed, the QA accepted it) and losses (it did not help, the QA rejected
   it). For a new failure the patterns that match the error kind and the failing line are tried, best first, picked
   by Thompson sampling (a reward-based choice: a pattern that keeps working is tried first, a new one still gets a
   chance, one that keeps failing is retired). So an issue fixed once does not need the AI again.
2. When no learned fix helps, Claude works on the script like a developer would: looks at the FAIL screenshot and
   the elements on the screen, reads the script and what the MargBooks code says, changes lines, replays, reads the
   new error, and so on until the replay passes (or it says why it cannot: test data, the company, a real bug).
3. Every change goes through guard rails: a typed value, a party / item and what a check expects are never
   changed; only how a field is found, a stray line removed, or a wait / key / popup close added.
4. When the replay passes, each change becomes a new pattern (reward +1). The QA then accepts or rejects the
   change; accept = +1 more, reject = -2 (the pattern sinks and is soon retired).

The agent has no monthly token limit (its tokens are logged as feature "fixer" and not counted against the limit).
A run stops after MAX_REPLAYS replays or MAX_TURNS model turns, so it never loops for ever.
"""
from __future__ import annotations

import base64
import difflib
import json
import os
import random
import re
import threading
import time
import traceback
import uuid
from pathlib import Path

from ui_studio import state

MODEL = os.environ.get("FIXER_MODEL", "claude-opus-5-5")
MAX_REPLAYS = int(os.environ.get("FIXER_MAX_REPLAYS", "8"))
MAX_TURNS = int(os.environ.get("FIXER_MAX_TURNS", "40"))
MAX_CHANGED = 10            # lines one run may change in all
LEARNED_TRIES = 3           # learned patterns tried before Claude is asked

RUNS: dict[str, dict] = {}

# ================================================================== learning store

_DDL = """CREATE TABLE IF NOT EXISTS fix_patterns(
  id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, sig TEXT, line_re TEXT, repl TEXT, why TEXT, source TEXT,
  wins INTEGER DEFAULT 0, losses INTEGER DEFAULT 0, created REAL, last REAL, example TEXT,
  UNIQUE(kind, sig, line_re, repl))"""


def _ensure() -> None:
    with state.db() as c:
        c.execute(_DDL)


# error kinds: a learned fix is tried only for the kind of error it fixed
_SIGS = [("strict", r"strict mode violation"),
         ("covered", r"intercepts pointer|covered by"),
         ("disabled", r"not enabled|is disabled|readonly"),
         ("detached", r"detached|not attached"),
         ("expect", r"expect\(|toHave|toBe[A-Z]|toContain"),
         ("hidden", r"not visible|is hidden"),
         ("timeout", r"Timeout|waiting for|timed out")]


def sig(err: str) -> str:
    e = err or ""
    return next((k for k, rx in _SIGS if re.search(rx, e, re.I)), "other")


def _gen(s: str) -> str:
    """Literal text -> a regex where a run of 2+ digits (a number MargBooks changes: txtRemark68, an amount 87.000)
    matches any number, captured so the replacement can put the same number back (_tmpl)."""
    return "".join(r"(\d+)" if p.isdigit() and len(p) >= 2 else re.escape(p) for p in re.split(r"(\d{2,})", s))


def _tmpl(old: str, new: str) -> str:
    """The replacement for a pattern made by _gen(old): a number of the old text that is also in the new text is put
    back from the line it is used on (\\g<k>), never copied as it was: a fix learned on an amount of 87.000 must
    keep 150.000 on another script."""
    runs = re.findall(r"\d{2,}", old)
    parts = re.split(r"(\d{2,})", new)
    out = []
    for p in parts:
        if p.isdigit() and len(p) >= 2 and p in runs:
            out.append(f"\\g<{runs.index(p) + 1}>")
        else:
            out.append(p.replace("\\", "\\\\"))
    return "".join(out)


def _mean(p: dict) -> float:
    return (p["wins"] + 1) / (p["wins"] + p["losses"] + 2)


def retired(p: dict) -> bool:
    return p["losses"] >= 3 and _mean(p) < 0.3


def patterns(include_retired: bool = False) -> list[dict]:
    _ensure()
    with state.db() as c:
        rows = [dict(r) for r in c.execute("SELECT * FROM fix_patterns ORDER BY wins DESC, losses ASC")]
    for r in rows:
        r["score"] = round(_mean(r), 2)
        r["retired"] = retired(r)
    return rows if include_retired else [r for r in rows if not r["retired"]]


def reward(pid: int, win: bool, n: int = 1) -> None:
    _ensure()
    col = "wins" if win else "losses"
    with state.db() as c:
        c.execute(f"UPDATE fix_patterns SET {col}={col}+?, last=? WHERE id=?", (n, time.time(), pid))


def add_pattern(kind: str, sg: str, line_re: str, repl: str, why: str, source: str, example: str) -> int:
    """A new pattern (or the same one again: then it gets a win). Returns its id."""
    _ensure()
    try:
        re.compile(line_re)
    except re.error:
        return 0
    with state.db() as c:
        row = c.execute("SELECT id FROM fix_patterns WHERE kind=? AND sig=? AND line_re=? AND repl=?",
                        (kind, sg, line_re, repl)).fetchone()
        if row:
            c.execute("UPDATE fix_patterns SET wins=wins+1, last=? WHERE id=?", (time.time(), row["id"]))
            return int(row["id"])
        cur = c.execute("INSERT INTO fix_patterns(kind,sig,line_re,repl,why,source,wins,losses,created,last,example) "
                        "VALUES(?,?,?,?,?,?,1,0,?,?,?)",
                        (kind, sg, line_re, repl, why[:300], source, time.time(), time.time(), example[:400]))
        return int(cur.lastrowid)


def _apply_pattern(p: dict, lines: list[str], at: int) -> list[str] | None:
    """The script with pattern p used on line `at`, or None when it does not fit there."""
    if not (0 <= at < len(lines)):
        return None
    ln = lines[at]
    try:
        rx = re.compile(p["line_re"])
    except re.error:
        return None
    if p["kind"] == "sub":
        if not rx.search(ln):
            return None
        try:
            new = rx.sub(lambda m: m.expand(p["repl"]), ln, count=1)
        except (re.error, IndexError):
            return None
        return None if new == ln else lines[:at] + [new] + lines[at + 1:]
    if p["kind"] == "delete":
        return lines[:at] + lines[at + 1:] if rx.fullmatch(ln) else None
    if p["kind"] == "insert":
        if not rx.search(ln):
            return None
        ind = re.match(r"\s*", ln).group(0)
        if at and lines[at - 1].strip() == p["repl"].strip():
            return None
        return lines[:at] + [ind + p["repl"].strip()] + lines[at:]
    return None


def candidates(lines: list[str], at: int, err: str) -> list[tuple[dict, list[str]]]:
    """Learned patterns that fit this failure, in the order to try them (Thompson sampling on wins / losses)."""
    sg = sig(err)
    out = []
    for p in patterns():
        if p["sig"] not in ("", sg):
            continue
        new = _apply_pattern(p, lines, at)
        if new is not None:
            out.append((random.betavariate(p["wins"] + 1, p["losses"] + 1), p, new))
    out.sort(key=lambda x: -x[0])
    return [(p, new) for _, p, new in out]


def learn_edit(old: str, new: str | None, op: str, err: str, why: str, nxt: str = "") -> int:
    """One change that made a replay pass -> a pattern. op: replace | delete | insert (new = the added line, nxt =
    the line it was added before)."""
    sg = sig(err) if err else ""
    if op == "delete":
        return add_pattern("delete", "", r"\s*" + _gen(old.strip()) + r"\s*", "", why, "agent", old.strip())
    if op == "insert":
        target = _locator_part(nxt) or nxt.strip()
        return add_pattern("insert", sg, _gen(target), (new or "").strip(), why, "agent",
                           f"before: {nxt.strip()}\nadd: {(new or '').strip()}")
    a, b = old.strip(), (new or "").strip()
    if not a or not b:
        return 0
    # The whole locator is the key: how the field was found -> how it is found now. A pattern made from a few
    # changed characters (' page.') matched every line (seen live 14-Dec-2026).
    la, lb = _locator_part(a), _locator_part(b)
    if la and lb and a.replace(la, "", 1) == b.replace(lb, "", 1):
        return add_pattern("sub", sg, _gen(la), _tmpl(la, lb), why, "agent", f"{a}\n-> {b}")
    return add_pattern("sub", sg, _gen(a), _tmpl(a, b), why, "agent", f"{a}\n-> {b}")     # the action changed too: whole line


def _locator_part(line: str) -> str:
    """await page.locator('#a').getByRole('x').press('Enter');  ->  page.locator('#a').getByRole('x')"""
    t = line.strip()
    if not t.startswith("await page.") or _is_check(t):
        return ""
    m = _TAIL.search(t)
    loc = t[len("await "):m.start()] if m else ""
    return loc if loc.startswith("page.") and ("locator(" in loc or "getBy" in loc) else ""


def verify_fixes(code: str) -> tuple[list[str], list[str], str]:
    """For Verify: learned delete / replace patterns that have proved themselves (2+ wins, score 0.75+), used on every
    line before any replay. Returns (old lines, new lines, fixed code)."""
    try:
        good = [p for p in patterns() if p["kind"] in ("sub", "delete") and p["wins"] >= 2 and _mean(p) >= 0.75]
    except Exception:  # noqa: BLE001  (a missing table is no reason for Verify to fail)
        return [], [], code
    if not good:
        return [], [], code
    lines, old, neu, out = code.split("\n"), [], [], []
    for ln in lines:
        cur = ln
        if cur.strip().startswith("await"):
            for p in good:
                got = _apply_pattern(p, [cur], 0)
                if got is not None:
                    cur = got[0] if got else None
                    if cur is None:
                        break
        if cur != ln:
            old.append(ln)
            if cur is not None:
                neu.append(cur)
        if cur is not None:
            out.append(cur)
    return old, neu, "\n".join(out)


# ================================================================== guard rails

_TAIL = re.compile(r"\.(\w+)\(((?:[^()]|\([^()]*\))*)\)\s*;\s*$")
_NL_FILL = re.compile(r"""\.fill\((['"])(?:\\n|\\r\\n)+\1\)""")
_STRAY = re.compile(r"""^\s*await page\.getByRole\((['"])(dialog|document|main|region|presentation)\1\)\.click\(\);\s*$""")
_DYN = re.compile(r"""#[A-Za-z][\w-]*[A-Za-z]\d{2,}(?![\w-])|\[id=[\\"']*[A-Za-z][\w-]*[A-Za-z]\d{2,}[\\"']*\]""")
_LOGIN = re.compile(r"#password|#txtPassword|#username|#txtUserName|#loginId|[Pp]assword", re.I)
_DATA_ACTIONS = ("fill", "type", "pressSequentially", "selectOption", "check", "uncheck", "setInputFiles")
_INSERT_OK = ("click", "press", "dblclick", "hover", "waitFor", "waitForTimeout", "waitForLoadState", "focus",
              "scrollIntoViewIfNeeded", "toBeVisible", "toBeHidden", "toBeEnabled")


def _is_check(x: str) -> bool:
    return "expect(" in x


def _matcher(x: str) -> tuple[str, str]:
    m = re.search(r"\)\.(?:not\.)?(to\w+)\((.*)\)\s*;\s*$", x.strip())
    return (m.group(1), m.group(2).strip()) if m else ("", "")


def check_edit(op: str, old: str, new: str, err: str, hint: bool) -> str:
    """'' when the change may be made, else why not (sent back to the agent)."""
    o, n = (old or "").strip(), (new or "").strip()
    strict = sig(err) == "strict"
    if op in ("replace", "delete") and not o.startswith("await"):
        return "only lines that start with 'await' (a step) may be changed or removed"
    if op in ("replace", "insert"):
        if not n.startswith("await ") or not n.endswith(";") or n.count(";") != 1:
            return "the new line must be ONE statement: 'await ...;'"
        if re.search(r"force\s*:\s*true", n):
            return "force: true is not allowed (it clicks through a popup and hides the real problem)"
        if re.search(r"\.(?:nth|first|last)\(", n) and not re.search(r"\.(?:nth|first|last)\(", o) and not strict:
            return "finding a field by its position (nth/first/last) is only allowed for a 'strict mode violation'"
        if _DYN.search(n):
            return "the id has a number that changes every time the screen opens: use [id^=\"<start>\"] instead"
        if re.search(r"\bgoto\(|evaluate\(|route\(|addInitScript|\.request\.", n):
            return "navigation, page scripts and network calls are not allowed"
    if op == "delete":
        if _is_check(o):
            return "a check is never removed (that would hide a bug)"
        if re.search(r"save|submit", o, re.I) and not _STRAY.match(o):
            return "a Save / Submit step is never removed"
        t = _TAIL.search(o)
        meth = t.group(1) if t else ""
        if _NL_FILL.search(o) or _STRAY.match(o) or _LOGIN.search(o):
            return ""
        if meth in _DATA_ACTIONS:
            return "a step that types or chooses data is never removed"
        if meth in ("goto",):
            return "opening a page is never removed"
        return ""
    if op == "insert":
        if _is_check(n):
            return "" if _matcher(n)[0] in _INSERT_OK else "only a wait-for-visible check may be added, not a new check"
        t = _TAIL.search(n)
        meth = t.group(1) if t else ""
        if "closePopup(" in n or "ensureSetting(" in n:
            return ""
        if meth == "waitForTimeout":
            ms = re.search(r"\d+", t.group(2) or "")
            return "" if ms and int(ms.group(0)) <= 5000 else "a wait of at most 5000 ms"
        if meth in _DATA_ACTIONS:
            return "" if hint else "a new line may not type or choose data (only the QA's note can ask for that)"
        return "" if meth in _INSERT_OK else f"'{meth or n[:40]}' may not be added; add a click, a key, a wait or a popup close"
    if op == "replace":
        if _is_check(o):
            if not _is_check(n):
                return "a check must stay a check"
            if _matcher(o) != _matcher(n):
                return "a check must keep what it expects (same matcher, same expected text)"
            return ""
        if _is_check(n):
            return "an action must stay an action (not turned into a check)"
        a, b = _TAIL.search(o), _TAIL.search(n)
        if not b:
            return "the new line is not one Playwright action"
        if a:
            if _NL_FILL.search(o) and b.group(1) == "press" and "Enter" in b.group(2):
                return ""
            if a.group(1) != b.group(1):
                return f"the step must do the same action ({a.group(1)}), only find the field another way"
            if a.group(2).strip() != b.group(2).strip() and (a.group(1) in _DATA_ACTIONS or a.group(1) == "press"):
                if not hint:
                    return "the typed value / key must stay exactly as recorded"
        return ""
    return f"unknown op {op!r}"


# ================================================================== the run

def start(job_id: str, code: str = "", hint: str = "", play=None, client=None) -> str:
    """Start the agent on a failed replay (executor.JOBS[job_id]). Returns the fixer run id."""
    from ui_studio import executor
    j = executor.JOBS.get(job_id)
    if not j:
        raise KeyError("replay not found")
    if j.get("state") not in ("failed", "stopped"):
        raise ValueError("The replay is still running: wait until it stops.")
    for r in RUNS.values():
        if r["job"] == job_id and r["state"] == "running":
            return r["id"]
    s = state.load_settings()
    if s.get("ai_mode") == "never":
        raise ValueError("AI is switched off in Settings.")
    rid = "fx" + uuid.uuid4().hex[:8]
    run = {"id": rid, "job": job_id, "state": "running", "log": [], "code": code or j["code"],
           "orig": code or j["code"], "err": dict(j.get("err") or {}), "hint": (hint or "").strip()[:800],
           "edits": [], "used": [], "learned": [], "replays": 0, "tokens": {"in": 0, "out": 0}, "why": "",
           "started": time.time(), "_stop": threading.Event(), "feedback": None, "case_id": j.get("case_id", "")}
    RUNS[rid] = run
    threading.Thread(target=_thread, args=(run, j, play, client), daemon=True).start()
    return rid


def stop(rid: str) -> None:
    r = RUNS.get(rid)
    if r:
        r["_stop"].set()


def status(rid: str) -> dict:
    r = RUNS.get(rid)
    if not r:
        raise KeyError("fixer run not found")
    from ui_studio import executor
    j = executor.JOBS.get(r["job"]) or {}
    diff = "\n".join(difflib.unified_diff(r["orig"].split("\n"), r["code"].split("\n"), "recorded", "fixed",
                                          lineterm="", n=1))
    return {"id": r["id"], "job": r["job"], "state": r["state"], "log": r["log"][-80:], "code": r["code"],
            "diff": diff, "edits": r["edits"], "replays": r["replays"], "why": r["why"], "tokens": r["tokens"],
            "learned": r["learned"], "used": [u["id"] for u in r["used"]], "feedback": r["feedback"],
            "screen": bool(j.get("screen") and not j["screen"].get("closed")), "shot_n": j.get("shot_n", 0),
            "steps": r.get("steps", [])}


def feedback(rid: str, accepted: bool) -> dict:
    """The QA accepted or rejected the fixed script: the reward for every pattern this run used or made."""
    from ui_studio import executor
    r = RUNS.get(rid)
    if not r:
        raise KeyError("fixer run not found")
    if r["state"] != "passed":
        raise ValueError("Only a fix whose replay passed can be accepted or rejected.")
    if r["feedback"] is not None:
        return {"ok": True, "already": r["feedback"]}
    ids = {u["id"] for u in r["used"]} | set(r["learned"])
    for pid in ids:
        reward(pid, accepted, 1 if accepted else 2)
    r["feedback"] = "accepted" if accepted else "rejected"
    j = executor.JOBS.get(r["job"])
    if accepted and j is not None:
        j.update(code=r["code"], orig_code=r["code"], state="passed", err=None, giveUp=False, fixedLines=[])
    _say(r, "qa", "You accepted the fix: what it learned counts as right." if accepted else
         "You rejected the fix: what it learned from this run is marked wrong and will not be used again soon.")
    return {"ok": True, "code": r["code"] if accepted else r["orig"], "patterns": sorted(ids)}


def _say(run: dict, kind: str, text: str) -> None:
    run["log"].append({"t": round(time.time() - run["started"], 1), "kind": kind, "text": str(text)[:1500]})


def _numbered(code: str, at: int = -1, lo: int = 0, hi: int | None = None) -> str:
    lines = code.split("\n")
    hi = len(lines) if hi is None else min(hi, len(lines))
    return "\n".join(f"{'>>' if k == at else '  '}{k + 1:4d}| {lines[k]}" for k in range(max(0, lo), hi))


def _fail_line(code: str, err: dict) -> int:
    want = (err.get("lineText") or "").strip()
    lines = code.split("\n")
    return next((k for k, x in enumerate(lines) if want and x.strip() == want), -1)


def _first_change(orig: str, code: str) -> int:
    a, b = orig.split("\n"), code.split("\n")
    return next((k for k in range(min(len(a), len(b))) if a[k] != b[k]), min(len(a), len(b)))


def _passed_upto(run: dict, code: str, at: int) -> None:
    """Remember the steps a replay got past (all of them when it passed)."""
    lines = code.split("\n")
    run.setdefault("ok_lines", set()).update(x.strip() for x in (lines if at < 0 else lines[:at]) if x.strip())


def _replay(run: dict, job: dict, code: str, play=None) -> dict:
    """A replay; when it fails at a step the fix never touched and that step already passed in an earlier replay,
    MargBooks was slow (seen live: the account list did not open once): it is replayed once more by itself instead
    of making the agent give up on a script that is right."""
    res = _replay_once(run, job, code, play)
    if res["passed"]:
        _passed_upto(run, code, -1)
        return res
    at = res.get("at", -1)
    line = code.split("\n")[at].strip() if 0 <= at < len(code.split("\n")) else ""
    flaky = (at >= 0 and line in run.get("ok_lines", set()) and at < _first_change(run["orig"], code)
             and not res.get("before_script") and not run["_stop"].is_set() and not run.get("_again"))
    _passed_upto(run, code, at)
    if flaky:
        run["_again"] = True
        _say(run, "replay", f"Line {at + 1} passed in an earlier replay and was not changed: MargBooks was slow. "
                            "Replaying once more…")
        try:
            res = _replay_once(run, job, code, play)
        finally:
            run["_again"] = False
        if res["passed"]:
            _passed_upto(run, code, -1)
        else:
            _passed_upto(run, code, res.get("at", -1))
    return res


def _replay_once(run: dict, job: dict, code: str, play=None) -> dict:
    """One replay of `code` as recorded, in its own folder. Returns {passed, err, at, screen, shot}."""
    from ui_studio import executor
    run["replays"] += 1
    n = run["replays"]
    sh = {"id": f"{job['id']}-{run['id']}-{n}", "kind": "replay", "state": "queued", "attempt": 0, "direct": True,
          "code": code, "orig_code": code, "dir": str(Path(job["dir"]) / "fixer" / f"{run['id']}_{n}"),
          "_owner": job.get("_owner"), "_stop": run["_stop"], "tokens": {"local": 0, "ai": 0},
          # shown inside the Studio page: on the server its live screen (noVNC), on this PC the step screenshots
          # (a separate browser window here was not part of the product)
          "live": "screen" if job.get("live") == "screen" else "",
          "steps": [], "log": "", "name": job.get("name", ""), "fixedLines": [], "triedFixes": []}
    _say(run, "replay", f"Replay {n}: running the script…")
    done = threading.Event()

    def mirror():                    # the replay job the page follows shows this replay's screen / screenshots
        while not done.wait(0.4):
            job["screen"] = sh.get("screen")
            if sh.get("shot"):
                job["shot"], job["shot_n"] = sh["shot"], job.get("shot_n", 0) + (sh.get("shot") != run.get("_shot"))
                run["_shot"] = sh["shot"]
            run["steps"] = sh.get("steps") or []
    threading.Thread(target=mirror, daemon=True).start()
    try:
        executor._replay_direct(sh, play)
    finally:
        done.set()
        job["screen"] = None
        if sh.get("shot"):
            job["shot"], job["shot_n"] = sh["shot"], job.get("shot_n", 0) + 1
    if sh.get("state") == "passed":
        _say(run, "pass", f"Replay {n} passed ✓")
        return {"passed": True}
    err = sh.get("err") or {}
    at = _fail_line(code, err)
    shot = sh.get("shot") or ""
    pngs = sorted(Path(sh["dir"]).rglob("*.png"), key=lambda f: f.stat().st_mtime) if Path(sh["dir"]).exists() else []
    fails = [p for p in pngs if "FAIL" in p.name.upper()]
    shot = str((fails or pngs)[-1]) if (fails or pngs) else shot
    _say(run, "fail", f"Replay {n} failed at line {at + 1 if at >= 0 else '?'}: "
                      f"{(err.get('lineText') or '')[:160]}\n{(err.get('err') or err.get('plain') or '')[:400]}")
    return {"passed": False, "err": err, "at": at, "screen": executor._screen(sh), "shot": shot,
            "before_script": bool(err.get("before_script"))}


def _thread(run: dict, job: dict, play=None, client=None) -> None:
    try:
        _run(run, job, play, client)
    except Exception as e:  # noqa: BLE001
        run["state"] = "error"
        run["why"] = f"The fixer stopped with an error: {e}"
        _say(run, "error", run["why"])
        import sys
        sys.stderr.write(traceback.format_exc())


def _run(run: dict, job: dict, play=None, client=None) -> None:
    err = run["err"]
    if err.get("before_script"):
        run.update(state="gave_up", why="The replay stopped before your script started (sign-in or the company), "
                                         "so there is nothing in the script to fix.")
        _say(run, "stop", run["why"])
        return
    _say(run, "start", "Script Fixer started. First the fixes it learned before (free), then Claude if needed.")
    _passed_upto(run, run["code"], _fail_line(run["code"], err))

    # ---- 1. learned fixes (no AI)
    code, at = run["code"], _fail_line(run["code"], err)
    cur_err = err.get("err") or err.get("plain") or ""
    tried = 0
    while at >= 0 and tried < LEARNED_TRIES and not run["_stop"].is_set():
        cands = [(p, new) for p, new in candidates(code.split("\n"), at, cur_err)
                 if p["id"] not in {u["id"] for u in run["used"]}]
        if not cands:
            break
        p, new = cands[0]
        tried += 1
        _say(run, "learned", f"Trying learned fix #{p['id']} (worked {p['wins']}×, failed {p['losses']}×): {p['why'][:160]}")
        res = _replay(run, job, "\n".join(new), play)
        # reward = the replay got past the line it fixed (the fixed line sits at `at`; one line less / more moves it)
        past = at + {"sub": 0, "delete": -1, "insert": 1}.get(p["kind"], 0)
        progressed = res["passed"] or res.get("at", -1) > past
        reward(p["id"], progressed)
        run["used"].append({"id": p["id"], "win": progressed})
        if not progressed:
            _say(run, "learned", f"Learned fix #{p['id']} did not help (marked down).")
            continue
        code = "\n".join(new)
        run["code"] = code
        run["edits"].append({"op": "learned", "pattern": p["id"], "why": p["why"]})
        if res["passed"]:
            run.update(state="passed", why="Fixed with what it learned before (no AI needed).")
            _say(run, "done", run["why"])
            return
        err, at, cur_err = res["err"], res["at"], res["err"].get("err") or res["err"].get("plain") or ""
        run["err"] = err
    if run["_stop"].is_set():
        run.update(state="stopped", why="Stopped.")
        return

    # ---- 2. Claude
    _agent(run, job, code, play, client)


# ---------------------------------------------------------------- Claude loop

SYSTEM = """You are the Script Fixer for MargBooks (an Indian billing / accounting web app, Angular). A QA recorded a
Playwright TypeScript test with codegen. Replayed exactly as recorded, it failed. Your job: make the replay pass by
changing as little as possible, the way a careful test engineer would, without hiding a real bug.

Work in a loop: look at the failure (screenshot + elements on the screen + error), decide the cause, edit the
script, run_replay, read the new result, repeat. A passed replay ends your work.

Typical causes in recorded MargBooks scripts:
- an id with a number MargBooks changes each time a screen opens (#txtRemark68): use [id^="txtRemark"] or the
  field's label / role / formcontrolname;
- a locator that matches 2+ elements (strict mode violation): name the one that is meant (a row, a column id,
  exact: true, the popup it is in); .first()/.nth() only when nothing else names it;
- Enter recorded as fill('\\n'): it must be press('Enter');
- a stray click on a whole popup or page area recorded by accident: remove it;
- a popup / batch window / list opens and covers the next field: press Enter / Escape or close it first;
- the screen is slow: wait for the element (expect(...).toBeVisible()) rather than a long fixed wait;
- a grid cell typed as text: find it by its row / col-id.

HARD RULES (an edit breaking one is rejected and the reason sent back):
- never change a typed value, a key pressed, the party / item / account chosen, or what a check expects;
- never remove a check or a Save / Submit step; never turn an action into a check or back;
- one statement per line; no force: true, no page.goto / evaluate / network calls;
- no id with a changing number.

If the cause is not the script (test data missing in the company, a setting switched off, the app shows a real
error, the step before did not do its job because of the app), call give_up and say in plain words what the QA must
do. Do not keep trying the same idea: each replay takes a minute or more. Keep your notes short and plain: the QA
reads them live."""


TOOLS = [
    {"name": "look_at_screen", "description": "The screenshot and the elements (tag, text, id, fcn = formcontrolname, "
     "placeholder, col = grid column id, row = grid row, disabled, behind = behind a popup) of the screen when the "
     "last replay failed, and the popups that were open.",
     "input_schema": {"type": "object", "properties": {}, "additionalProperties": False}},
    {"name": "read_script", "description": "The whole script with line numbers (>> marks the line that failed).",
     "input_schema": {"type": "object", "properties": {}, "additionalProperties": False}},
    {"name": "app_knowledge", "description": "What the MargBooks code and the Studio's app memory say about fields or "
     "a screen: give words from the failing line (an id, a label) or a screen name.",
     "input_schema": {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"],
                      "additionalProperties": False}},
    {"name": "edit_script", "description": "Change the script. Line numbers are those of read_script BEFORE this "
     "call; edits are applied bottom-up so they do not shift each other. op: replace (text = the full new line), "
     "insert_before (text = one new line added before `line`), delete.",
     "input_schema": {"type": "object", "properties": {
         "edits": {"type": "array", "items": {"type": "object", "properties": {
             "op": {"type": "string", "enum": ["replace", "insert_before", "delete"]},
             "line": {"type": "integer"}, "text": {"type": "string"}},
             "required": ["op", "line"], "additionalProperties": False}},
         "why": {"type": "string", "description": "one short plain sentence for the QA"}},
         "required": ["edits", "why"], "additionalProperties": False}},
    {"name": "run_replay", "description": "Replay the current script in MargBooks (takes a minute or more). Returns "
     "passed, or where and why it failed now (with the new screenshot).",
     "input_schema": {"type": "object", "properties": {}, "additionalProperties": False}},
    {"name": "give_up", "description": "Stop: the cause is not in the script. Say what the QA must do.",
     "input_schema": {"type": "object", "properties": {"reason": {"type": "string"}}, "required": ["reason"],
                      "additionalProperties": False}},
]


def _img(path: str) -> list[dict]:
    p = Path(path or "")
    if not p.is_file() or p.suffix.lower() != ".png" or p.stat().st_size > 4_500_000:
        return []
    return [{"type": "image", "source": {"type": "base64", "media_type": "image/png",
                                         "data": base64.standard_b64encode(p.read_bytes()).decode()}}]


def _client(client=None):
    if client is not None:
        return client
    import anthropic
    from framework import ai
    key = ai.anthropic_key()
    if not key:
        raise RuntimeError("No Anthropic key is set (Settings > AI). The Script Fixer uses Claude.")
    return anthropic.Anthropic(api_key=key)


def _log_tokens(run: dict, usage) -> None:
    tin = int(getattr(usage, "input_tokens", 0) or 0) + int(getattr(usage, "cache_read_input_tokens", 0) or 0) \
        + int(getattr(usage, "cache_creation_input_tokens", 0) or 0)
    tout = int(getattr(usage, "output_tokens", 0) or 0)
    run["tokens"]["in"] += tin
    run["tokens"]["out"] += tout
    try:
        with state.db() as c:
            c.execute("INSERT INTO ai_usage VALUES(?,?,?,?,?,?,?)",
                      (time.time(), state.month(), "fixer", MODEL, tin, tout, run.get("case_id", "")))
    except Exception:  # noqa: BLE001
        pass


def _knowledge(query: str, screen: dict) -> str:
    out = []
    try:
        from ui_studio import memory
        words = [w.lower() for w in re.findall(r"[A-Za-z]{3,}", query)]
        for sname, s in memory.build()["screens"].items():
            for f in s["fields"]:
                if any(w in f["name"].lower() or w in f["sel"].lower() for w in words):
                    out.append(f"{sname} / {f['name']}: {f['sel']}")
    except Exception:  # noqa: BLE001
        pass
    kb = ""
    try:
        from ui_studio import kb_fields
        kb = kb_fields.context_for(query, "", str(screen.get("path") or ""), [])
    except Exception:  # noqa: BLE001
        pass
    txt = ("App memory fields:\n" + "\n".join(out[:20]) if out else "App memory: nothing for these words.")
    return txt + ("\n\nMargBooks code (knowledge base; the screen wins when they differ):\n" + kb if kb else "")


def _do_edits(run: dict, code: str, edits: list, why: str, err: str, at: int = -1) -> tuple[str, str]:
    """Apply the agent's edits with the guard rails. Returns (new code, message for the agent)."""
    lines = code.split("\n")
    bad, ok = [], []
    for e in edits:
        op, ln, text = str(e.get("op", "")), int(e.get("line") or 0) - 1, str(e.get("text") or "")
        if not (0 <= ln < len(lines)):
            bad.append(f"line {ln + 1}: no such line")
            continue
        if lines[ln].lstrip().startswith("// studio:"):
            bad.append(f"line {ln + 1}: the studio comment lines are never changed")
            continue
        g = check_edit("insert" if op == "insert_before" else op, lines[ln], text, err, bool(run["hint"]))
        if g:
            bad.append(f"line {ln + 1} ({op}): {g}")
            continue
        ok.append((op, ln, text))
    if bad:
        return code, "REJECTED, nothing changed:\n" + "\n".join(bad)
    if sum(1 for x in run["edits"] if x["op"] != "learned") + len(ok) > MAX_CHANGED:
        return code, f"REJECTED: a fix may change at most {MAX_CHANGED} lines in all."
    for op, ln, text in sorted(ok, key=lambda x: -x[1]):
        ind = re.match(r"\s*", lines[ln]).group(0)
        e_at = err if ln == at else ""     # the error kind belongs only to the change made at the failing line
        if op == "replace":
            run["edits"].append({"op": "replace", "old": lines[ln], "new": ind + text.strip(), "why": why, "err": e_at})
            lines[ln] = ind + text.strip()
        elif op == "delete":
            run["edits"].append({"op": "delete", "old": lines[ln], "why": why, "err": e_at})
            del lines[ln]
        else:
            run["edits"].append({"op": "insert", "new": ind + text.strip(), "next": lines[ln], "why": why, "err": e_at})
            lines.insert(ln, ind + text.strip())
    _say(run, "edit", f"{why}\n" + "\n".join(f"{op} line {ln + 1}" + (f": {t.strip()}" if t else "")
                                            for op, ln, t in ok))
    return "\n".join(lines), "Done. The script now:\n" + _numbered("\n".join(lines))


def _learned_hint(lines: list[str], at: int, err: str) -> str:
    try:
        ps = [p for p in patterns() if p["sig"] in ("", sig(err))][:8]
    except Exception:  # noqa: BLE001
        return ""
    if not ps:
        return ""
    return "\nFixes that worked before for this kind of error (wins/losses):\n" + "\n".join(
        f"- {p['example'][:200]} ({p['wins']}/{p['losses']}): {p['why'][:120]}" for p in ps)


def _agent(run: dict, job: dict, code: str, play=None, client=None) -> None:
    cl = _client(client)
    err = run["err"]
    at = _fail_line(code, err)
    from ui_studio import executor
    screen = executor._screen(job)
    shot = job.get("shot") or ""
    jd = Path(job.get("dir") or ".")
    if jd.exists():
        pngs = sorted((p for p in jd.glob("**/*.png") if "fixer" not in p.parts), key=lambda f: f.stat().st_mtime)
        fails = [p for p in pngs if "FAIL" in p.name.upper()]
        shot = str((fails or pngs)[-1]) if (fails or pngs) else shot
    cur = {"code": code, "err": err, "at": at, "screen": screen, "shot": shot}
    e_txt = err.get("err") or err.get("plain") or ""
    first = (f"The replay failed at line {at + 1 if at >= 0 else '?'}.\nError:\n{e_txt[:1500]}\n\n"
             f"Script (>> = failing line):\n{_numbered(code, at)}\n"
             + _learned_hint(code.split("\n"), at, e_txt)
             + (f"\n\nTHE QA'S NOTE (they watched the replay; follow it): {run['hint']}" if run["hint"] else "")
             + "\n\nStart with look_at_screen.")
    msgs: list = [{"role": "user", "content": first}]
    _say(run, "agent", "Claude is looking at the failure…")
    for turn in range(MAX_TURNS):
        if run["_stop"].is_set():
            run.update(state="stopped", why="Stopped.")
            return
        resp = cl.beta.messages.create(
            model=MODEL, max_tokens=16000, system=[{"type": "text", "text": SYSTEM, "cache_control": {"type": "ephemeral"}}],
            tools=TOOLS, messages=msgs, output_config={"effort": "high"},
            betas=["server-side-fallback-2026-07-01"], fallbacks="default",
            cache_control={"type": "ephemeral"})
        _log_tokens(run, resp.usage)
        if resp.stop_reason == "refusal":
            run.update(state="gave_up", why="Claude declined this request.")
            _say(run, "stop", run["why"])
            return
        msgs.append({"role": "assistant", "content": resp.content})
        for b in resp.content:
            if b.type == "text" and b.text.strip():
                _say(run, "agent", b.text.strip())
        uses = [b for b in resp.content if b.type == "tool_use"]
        if not uses:
            if resp.stop_reason == "max_tokens":
                msgs.append({"role": "user", "content": "Your answer was cut off. Continue with one tool call."})
                continue
            msgs.append({"role": "user", "content": "Use a tool: edit_script + run_replay, or give_up."})
            continue
        results = []
        done = False
        for u in uses:
            inp = u.input if isinstance(u.input, dict) else {}
            content: list | str
            if u.name == "look_at_screen":
                sc = cur["screen"] or {}
                content = _img(cur["shot"]) + [{"type": "text", "text":
                    f"page: {sc.get('title') or ''} {sc.get('path') or ''}\npopups open: "
                    f"{', '.join(sc.get('popups') or []) or sc.get('popup') or 'none'}\nelements: "
                    + json.dumps(sc.get("elements") or [], ensure_ascii=False)[:14000]}]
                _say(run, "tool", "Looking at the screen and the screenshot")
            elif u.name == "read_script":
                content = _numbered(cur["code"], cur["at"])
            elif u.name == "app_knowledge":
                q = str(inp.get("query") or "")
                content = _knowledge(q, cur["screen"] or {})
                _say(run, "tool", f"Reading what the app knows about: {q[:80]}")
            elif u.name == "edit_script":
                new, msg = _do_edits(run, cur["code"], list(inp.get("edits") or []), str(inp.get("why") or ""),
                                     cur["err"].get("err") or "", cur["at"])
                if new != cur["code"]:
                    cur["code"] = new
                    run["code"] = new
                    cur["at"] = _fail_line(new, cur["err"])
                else:
                    _say(run, "reject", msg[:600])
                content = msg
            elif u.name == "run_replay":
                if run["replays"] >= MAX_REPLAYS:
                    content = f"No replays left ({MAX_REPLAYS} used). Call give_up with what you found."
                else:
                    res = _replay(run, job, cur["code"], play)
                    if res["passed"]:
                        content, done = "PASSED.", True
                    else:
                        cur.update(err=res["err"], at=res["at"], screen=res["screen"], shot=res["shot"])
                        ee = res["err"].get("err") or res["err"].get("plain") or ""
                        content = _img(res["shot"]) + [{"type": "text", "text":
                            f"FAILED at line {res['at'] + 1 if res['at'] >= 0 else '?'}: "
                            f"{res['err'].get('lineText') or ''}\nError:\n{ee[:1500]}\n"
                            f"({MAX_REPLAYS - run['replays']} replays left)"}]
            elif u.name == "give_up":
                run.update(state="gave_up", why=str(inp.get("reason") or "")[:800])
                _say(run, "stop", "Claude: " + run["why"])
                return
            else:
                content = f"unknown tool {u.name}"
            results.append({"type": "tool_result", "tool_use_id": u.id, "content": content})
        msgs.append({"role": "user", "content": results})
        if done:
            _finish(run)
            return
    run.update(state="gave_up", why=f"No passing fix after {MAX_TURNS} steps.")
    _say(run, "stop", run["why"])


def _finish(run: dict) -> None:
    """Passed: every change of this run becomes a learned pattern (reward +1)."""
    for e in run["edits"]:
        if e["op"] == "learned":
            continue
        pid = learn_edit(e.get("old", ""), e.get("new"), e["op"], e.get("err", ""), e.get("why", ""), e.get("next", ""))
        if pid:
            run["learned"].append(pid)
    run.update(state="passed", why="The replay passed. Check the change, then Accept or Reject it.")
    _say(run, "done", run["why"] + (f" Learned {len(run['learned'])} fix(es) for next time." if run["learned"] else ""))
