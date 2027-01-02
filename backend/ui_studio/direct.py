"""Replay a recorded script AS RECORDED, in Playwright (pw/lib/studioDirect.ts).

Before, a recorded codegen script was turned into the Studio's own steps (script.to_steps) and played by the Python
runner. That added steps nobody recorded (company switches, "again" clicks, Enter presses), and its own party pick
chose another party than the script's. Here the script itself runs; the only changes (build()):

  - the imports come from pw/lib/studioDirect.ts (same names: test, expect, login, the Studio helpers);
  - the recorded login is taken out: the runner signs in with the QA's own login and MargBooks URL;
  - a goto to the recorded MargBooks server goes to the QA's server; a goto to a login page is dropped;
  - a typed value with a Studio placeholder ({now}, {today}, {{config_user}}) is filled in at run time (__v);
  - every action line gets `await __step(page, <line>);` in front, ON THE SAME LINE: line numbers stay the same,
    so the live step list, the failing line and an AI fix all point at the QA's own line.

play() has the same contract as executor._play_isolated (cases, opts, on_step, on_log, owner, stop, on_case), so
the replay loop and Run use it like the other runner. The Studio's tools (list the companies of a login, create a
company) run the same way (run_tool).
"""
from __future__ import annotations

import json
import os
import re
import shutil
import signal
import subprocess
import threading
import time
import uuid
from pathlib import Path
from urllib.parse import urlparse

from ui_studio import script

ROOT = Path(__file__).resolve().parents[2]
PW = ROOT / "test-scripts"
RUNS = PW / "studio_runs"
CONFIG = "studio.config.ts"
IMPORT = ("import { test, expect, __step, __v, login, openScreen, setParty, saveForm, closeForm, ensureSetting, "
          "closePopup, today } from '../lib/studioDirect';")

_LOGIN_URL = re.compile(r"accounts\.margbooks\.com|/login\b|/signin\b|/sign-in\b", re.I)
_GOTO = re.compile(r"""^(\s*await\s+\w+\.goto\()(['"`])([^'"`]*)\2(.*)$""")
_PLACEHOLDER = re.compile(r"""'((?:[^'\\]|\\.)*(?:\{now\}|\{today[+-]?\d*\}|\{\{\w+\}\}|\{month(?:_start)?\})(?:[^'\\]|\\.)*)'""")
_ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
# reporter lines the QA's run log does not need (the error itself is shown in the failure box)
_NOISE = re.compile(r"^\s*(at |Running \d|\[\d+/\d+\]|>?\s*\d+\s*\||\|\s|attachment #|Error Context:|[─-]{6,}|"
                    r"\d+\) studio_|studio_(runs|tools)[\\/]|\d+ (failed|passed|flaky|skipped)\b|Call log:|- )")


def can_direct(code: str) -> bool:
    """A recorded Playwright test that can run as it is: a test( ... async ({ page }) ...) that is not a login test
    (a login test signs in itself, in the Studio's own runner)."""
    code = code or ""
    return (not script.is_login_test(code) and re.search(r"\btest\(", code) is not None
            and re.search(r"async\s*\(\s*\{[^}]*\bpage\b[^}]*\}\s*\)", code) is not None)


def steps_of(code: str) -> list[dict]:
    """The lines the live step list shows: every action line of the script, in order ({"line": 1-based, "text"})."""
    out = []
    login_idx = script.login_block(code) if not script.is_login_test(code) else set()
    for n, raw in enumerate((code or "").split("\n"), 1):
        ln = raw.strip()
        if not ln.startswith("await ") or (n - 1) in login_idx:
            continue
        g = _GOTO.match(raw)
        if g and _LOGIN_URL.search(g.group(3)):
            continue
        out.append({"line": n, "text": ln})
    return out


def _app_origin(url: str) -> str:
    u = urlparse(url or "")
    return f"{u.scheme}://{u.netloc}" if u.scheme and u.netloc else ""


def build(code: str, app_url: str = "") -> tuple[str, list[dict]]:
    """(spec text, steps) for the recorded script. Same number of lines as the script."""
    code = (code or "").replace("\r\n", "\n")
    lines = code.split("\n")
    login_idx = script.login_block(code)
    steps = {s["line"] for s in steps_of(code)}
    origin = _app_origin(app_url)
    out: list[str] = []
    imported = False
    for n, raw in enumerate(lines, 1):
        ln = raw
        st = raw.strip()
        if re.match(r"^import\s.*from\s+['\"](@playwright/test|\.\./helpers/mb)['\"];?\s*$", st):
            out.append("" if imported else IMPORT)
            imported = True
            continue
        if (n - 1) in login_idx:
            out.append("  // (recorded login: the runner signed in with your MargBooks login)")
            continue
        g = _GOTO.match(raw)
        if g:
            url = g.group(3)
            if _LOGIN_URL.search(url):
                out.append("  // (start page: the runner signed in and opened the company)")
                continue
            host = (urlparse(url).hostname or "").lower()
            if origin and host.endswith("margbooks.com"):
                u = urlparse(url)
                url = origin + (u.path or "/") + (f"?{u.query}" if u.query else "") + (f"#{u.fragment}" if u.fragment else "")
                ln = f"{g.group(1)}{g.group(2)}{url}{g.group(2)}{g.group(4)}"
        if st.startswith("await ") or st.startswith("const ") or st.startswith("let "):
            ln = _PLACEHOLDER.sub(lambda m: f"__v('{m.group(1)}')", ln)
        if n in steps:
            ind = re.match(r"^\s*", ln).group(0)
            ln = f"{ind}await __step(page, {n}); {ln.strip()}"
        out.append(ln)
    if not imported:
        out[0] = IMPORT + " " + out[0] if out else IMPORT
    return "\n".join(out), steps_of(code)


# ------------------------------------------------------------------------------------------------- running

def _node() -> str:
    exe = shutil.which("node") or shutil.which("node.exe")
    if not exe:
        raise RuntimeError("Node.js is not installed on the Studio machine, so a recorded script cannot run as "
                           "recorded. Install Node.js (and run 'npm ci' in the pw folder).")
    cli = PW / "node_modules" / "@playwright" / "test" / "cli.js"
    if not cli.exists():
        raise RuntimeError("Playwright is not installed in the pw folder: run 'npm ci' there once.")
    return exe


def _env(owner: dict | None, out: Path, opts: dict, extra: dict | None = None) -> dict:
    env = dict(os.environ, STUDIO_DIRECT_OUT=str(out), PYTHONIOENCODING="utf-8", FORCE_COLOR="0",
               PLAYWRIGHT_JSON_OUTPUT_NAME=str(out / "report.json"))
    if owner:
        env.update(STUDIO_RUN_CREDS="1", MARGBOOKS_USER=owner.get("mb_user", ""),
                   MARGBOOKS_PASS=owner.get("mb_password", ""), STUDIO_RUN_URL=owner.get("mb_url") or "")
    if opts.get("display"):
        env.update(DISPLAY=opts["display"], HEADLESS="false")
    elif opts.get("headed"):
        env["HEADLESS"] = "false"
    else:
        env["HEADLESS"] = "true"
    env.update(extra or {})
    return env


def _kill(proc: subprocess.Popen) -> None:
    """Stop at once: the whole process group (node, the Playwright worker, the browser). SIGTERM let Playwright
    run its teardown first, so a Stop on the server took a minute or more. A setting the test changed is in the
    undo journal (pw/lib/undoJournal.ts) and the next run puts it back before its first test."""
    try:
        if os.name == "nt":
            subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True, timeout=30)
        else:
            os.killpg(proc.pid, signal.SIGKILL)
    except Exception:  # noqa: BLE001
        try:
            proc.kill()
        except Exception:  # noqa: BLE001
            pass


def _run_pw(spec_rel: str, env: dict, out: Path, on_log, stop: threading.Event | None, on_event=None,
            limit_s: float | None = None) -> dict:
    """Run one spec in pw/ with the Studio config. Calls on_event(ev) for each line of events.jsonl as it comes.
    {"code": exit code, "report": the JSON report or {}, "stopped": bool, "log": [...]}"""
    exe = _node()
    out.mkdir(parents=True, exist_ok=True)
    ev_file = out / "events.jsonl"
    ev_file.unlink(missing_ok=True)
    args = [exe, str(PW / "node_modules" / "@playwright" / "test" / "cli.js"), "test", spec_rel, "-c", CONFIG,
            "--reporter=line,json"]
    kw = {"start_new_session": True} if os.name != "nt" else {"creationflags": getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)}
    proc = subprocess.Popen(args, cwd=str(PW), env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                            stdin=subprocess.DEVNULL, text=True, encoding="utf-8", errors="replace", **kw)
    log: list[str] = []

    def reader():
        for line in proc.stdout:
            t = _ANSI.sub("", line.rstrip())
            if t.strip():
                log.append(t)
                if not _NOISE.search(t):
                    on_log(t[:400])
    th = threading.Thread(target=reader, daemon=True)
    th.start()
    pos, stopped, t0 = 0, False, time.time()

    def drain():
        nonlocal pos
        if not ev_file.exists():
            return
        with ev_file.open("r", encoding="utf-8", errors="replace") as f:
            f.seek(pos)
            chunk = f.read()
        keep = chunk.rfind("\n") + 1
        pos += len(chunk[:keep].encode("utf-8")) if keep else 0
        for ln in chunk[:keep].splitlines():
            try:
                ev = json.loads(ln)
            except ValueError:
                continue
            if on_event:
                on_event(ev)
    while proc.poll() is None:
        drain()
        if stop is not None and stop.is_set() and not stopped:
            stopped = True
            on_log("Stopping the replay…")
            _kill(proc)
        if limit_s and time.time() - t0 > limit_s and not stopped:
            stopped = True
            on_log(f"No result after {round(limit_s / 60)} minutes: stopped.")
            _kill(proc)
        time.sleep(0.25)
    th.join(timeout=2 if stopped else 10)       # stopped: nothing more to read
    drain()
    report = {}
    try:
        report = json.loads((out / "report.json").read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        pass
    return {"code": proc.returncode, "report": report, "stopped": stopped, "log": log}


def _spec_lines(errs: list, spec_file: str) -> list[int]:
    """The lines of the spec itself in a Playwright error, innermost frame first (2-Jan-2027). A failed app.* call
    throws inside lib/app.ts, so Playwright's own error location is a library line (app.ts:310), not the spec's:
    the spec's lines are read from the stack ("...\\TC_X.spec.ts:17:16"). [] when the spec is not in it."""
    base = Path(str(spec_file or "").replace("\\", "/")).name
    if not base:
        return []
    frame = re.compile(r"(?:^|[\s(\\/])" + re.escape(base) + r":(\d+):\d+")
    out: list[int] = []
    for e in errs or []:
        if not isinstance(e, dict):
            continue
        loc = e.get("location") or {}
        if Path(str(loc.get("file") or "").replace("\\", "/")).name == base and loc.get("line"):
            out.append(int(loc["line"]))
        for text in (e.get("stack"), e.get("message")):
            out += [int(n) for n in frame.findall(_ANSI.sub("", str(text or "")))]
    return list(dict.fromkeys(out))


def _first_error(report: dict) -> tuple[str, int]:
    """(message, line in the spec) of the first failed test in a Playwright JSON report. The line is the spec's own
    (2-Jan-2027: before, a failed app.* call gave lib/app.ts's line, so "(line 310 of TC_X.spec.ts)" pointed at a
    line of the library); 0 when no line of the spec is in the error."""
    def walk(suites):
        for s in suites or []:
            for sp in s.get("specs") or []:
                for t in sp.get("tests") or []:
                    for r in t.get("results") or []:
                        errs = r.get("errors") or ([r["error"]] if r.get("error") else [])
                        if r.get("status") not in ("passed", "skipped") and errs:
                            e = errs[0]
                            msg = _ANSI.sub("", str(e.get("message") or ""))
                            spec = sp.get("file") or s.get("file") or ""
                            if not spec:                  # a report without file names: its location, as before
                                return msg, int((e.get("location") or {}).get("line") or 0)
                            lines = _spec_lines(errs + ([r["error"]] if r.get("error") else []), spec)
                            return msg, lines[0] if lines else 0
            got = walk(s.get("suites"))
            if got:
                return got
        return None
    got = walk(report.get("suites"))
    if got:
        return got
    errs = report.get("errors") or []
    if errs:
        return _ANSI.sub("", str(errs[0].get("message") or "")), 0
    return "", 0


def spec_outcome(report: dict) -> tuple[str, str]:
    """What the framework itself said about the test in a Playwright JSON report (1-Jan-2027): ("blocked", why) when it
    marked it BLOCKED (annotation "blocked": the company could not be set up / lacks setup data - lib/app.ts,
    lib/fixtures.ts), ("skipped", why) when the test was skipped (another trade, module off...), else ("", "").
    Playwright's exit code alone says 0 for a skipped test and 1 for a blocked one."""
    def walk(suites):
        for s in suites or []:
            for sp in s.get("specs") or []:
                for t in sp.get("tests") or []:
                    results = t.get("results") or []
                    notes = list(t.get("annotations") or [])
                    for r in results:
                        notes += list(r.get("annotations") or [])
                    blocked = next((a for a in notes if a.get("type") == "blocked"), None)
                    last = (results[-1].get("status") if results else "") or ""
                    if blocked and last != "passed":
                        return "blocked", _ANSI.sub("", str(blocked.get("description") or ""))
                    if last == "skipped" or (not results and t.get("expectedStatus") == "skipped"):
                        skip = next((a for a in notes if a.get("type") == "skip"), None)
                        return "skipped", _ANSI.sub("", str((skip or {}).get("description") or ""))
            got = walk(s.get("suites"))
            if got:
                return got
        return None
    return walk((report or {}).get("suites")) or ("", "")


def _plain(msg: str) -> str:
    """The Playwright error without its call log (kept short for the QA; the full one stays in the log)."""
    msg = msg.strip()
    cut = msg.find("Call log:")
    return (msg[:cut] if cut > 0 else msg).strip()[:1500]


# ------------------------------------------------------------------ the script's own steps (2-Jan-2027)
# A reviewed Playwright script was saved as ONE step ("Run the Playwright script ..."), so every report said that
# line whichever step really failed. After the run its real steps are read back, with pass / fail / not run:
#   - the test.step entries of report.json (about 2,070 of the 3,482 specs name their steps);
#   - else the `// comment` groups of the spec's test body (the ~1,400 specs converted from YAML are app.* calls,
#     each group under a comment): the group holding the failing line is the failed step.
# Nothing in test-scripts changes for this. The step dicts are the run's own ({"text", "status", "secs"}).

# the line that opens the test: test( / test.only( ..., also after a loop ("for (...) test(`...`"), not in a comment
_TEST_START = re.compile(r"^(?!\s*//).*?(?<![\w.$])test(?:\.(?:only|fixme|fail|slow))?\s*\(")
_STEP_CALL = re.compile(r"""\btest\.step\(\s*(['"`])((?:\\.|(?!\1).)*)\1""", re.S)
_PLACE = re.compile(r"\$\{[^}]*\}")
_COMPANY = re.compile(r"""\buseCompany\(\s*(['"`])([^'"`]+)\1""")


def _test_result(report: dict) -> tuple[dict, str]:
    """(the last result of the first test, its spec file) in a Playwright JSON report; ({}, '') when there is none."""
    def walk(suites):
        for s in suites or []:
            for sp in s.get("specs") or []:
                for t in sp.get("tests") or []:
                    rs = t.get("results") or []
                    if rs:
                        return rs[-1], str(sp.get("file") or s.get("file") or "")
            got = walk(s.get("suites"))
            if got:
                return got
        return None
    return walk((report or {}).get("suites")) or ({}, "")


def _body(lines: list[str]) -> tuple[int, int]:
    """(first, last) line, 1-based, of the spec's test body: after the line that opens `test(... => {` up to the
    `});` that closes it at the start of a line. (0, -1) without a test( line. The comments above it (the case's
    header, helper functions) are not the test's steps."""
    for i, ln in enumerate(lines):
        if not _TEST_START.match(ln):
            continue
        j = next((k for k in range(i, min(i + 8, len(lines))) if re.search(r"(=>|\))\s*\{\s*$", lines[k])), i)
        end = next((k for k in range(j + 1, len(lines)) if re.match(r"^\}\s*\)\s*;?\s*$", lines[k])), len(lines))
        return j + 2, end
    return 0, -1


def _plan(src: str) -> list[dict]:
    """The test.step calls of the test body in the order they are written: {"line", "text", "rx"}. A title with
    ${...} in it matches any value there (rx); its text shows "…" for it."""
    lines = src.split("\n")
    start, end = _body(lines)
    if start <= 0:
        return []
    body = "\n".join(lines[start - 1:end])
    out = []
    for m in _STEP_CALL.finditer(body):
        raw = m.group(2)
        parts = _PLACE.split(raw) if m.group(1) == "`" else [raw]
        rx = re.compile(".*?".join(re.escape(re.sub(r"\\(.)", r"\1", p)) for p in parts) + r"\Z", re.S)
        text = re.sub(r"\\(.)", r"\1", _PLACE.sub("…", raw) if m.group(1) == "`" else raw)
        out.append({"line": start + body.count("\n", 0, m.start()), "text": " ".join(text.split())[:300], "rx": rx})
    return out


def _inner_failed(step: dict, depth: int = 0) -> str:
    """The title of the innermost failed test.step inside this one ('' when the failure is in the step itself)."""
    for s in step.get("steps") or []:
        if isinstance(s, dict) and s.get("error") and depth < 20:
            return _inner_failed(s, depth + 1) or str(s.get("title") or "")
    return ""


def _first_line(err) -> str:
    return next((x.strip() for x in _ANSI.sub("", str((err or {}).get("message") or "")).split("\n") if x.strip()), "")


def _steps_from_report(res: dict, plan: list[dict], body_line: int, outcome: str) -> tuple[list[dict], int]:
    """A2: the test.step entries of the result, each with its time. Failed run: a step with an error is "bad" (the
    first whose error is the test's own error is the one it stopped at), the written steps it never reached are
    "skip". A failure outside every named step gets a step of its own, so the red mark is never on a passed step."""
    failed = outcome in ("failed", "blocked")
    rep = []
    for s in (x for x in res.get("steps") or [] if isinstance(x, dict)):
        st = {"text": " ".join(_ANSI.sub("", str(s.get("title") or "")).split())[:300] or f"Step {len(rep) + 1}",
              "status": "bad" if failed and s.get("error") else "ok",
              "secs": round(float(s.get("duration") or 0) / 1000, 1), "_err": _first_line(s.get("error"))}
        inner = _inner_failed(s) if st["status"] == "bad" else ""
        if inner:
            st["why"] = f"failed in: {' '.join(inner.split())[:200]}"
        rep.append(st)
    if failed and rep and res.get("status") == "timedOut" and not any(s["status"] == "bad" for s in rep):
        rep[-1]["status"] = "bad"                 # the step that was running when the test ran out of time
        rep[-1]["why"] = "the test ran out of time in this step"
    # where each reported step is in the script (a step in a loop may repeat its entry). When they follow the
    # script, the written steps the run never reached are listed too, as not run; else only the reported ones.
    at: list[int] | None = []
    pos = 0
    for s in rep:
        j = next((k for k in range(max(pos - 1, 0), len(plan)) if plan[k]["rx"].match(s["text"])), -1)
        if j < 0:
            at = None
            break
        at.append(j)
        pos = j + 1
    out: list[dict] = []
    if at is not None and plan and outcome != "passed":
        ri = 0
        for k, p in enumerate(plan):
            while ri < len(rep) and at[ri] == k:
                out.append(dict(rep[ri], _line=p["line"]))
                ri += 1
            if k not in at:
                out.append({"text": p["text"], "status": "skip", "secs": None, "_line": p["line"]})
    elif at is not None:
        out = [dict(s, _line=plan[j]["line"]) for s, j in zip(rep, at)]
    else:
        out = [dict(s, _line=0) for s in rep]
    fail = -1
    if failed:
        err0 = _first_line((res.get("errors") or [None])[0] or res.get("error"))
        bad = [i for i, s in enumerate(out) if s["status"] == "bad"]
        own = [i for i in bad if err0 and out[i].get("_err") == err0]
        fail = (own or bad or [-1])[0]
        if fail < 0:
            # the error came from the script's own code around the named steps (or from signing in / clean-up):
            # placed by the failing line of the test body when it is known, else after the steps that ran
            if body_line and out and all(s["_line"] for s in out):
                k = next((i for i, s in enumerate(out) if s["_line"] > body_line), len(out))
            else:
                k = max((i + 1 for i, s in enumerate(out) if s["status"] != "skip"), default=0)
            text = ("Before the first step (sign in, open the company, test data)" if k == 0 else
                    "After the last step (the script's own checks or clean-up)" if k >= len(out) else
                    "Between the named steps (the script's own code)")
            out.insert(k, {"text": text, "status": "bad", "secs": None})
            fail = k
    for s in out:
        s.pop("_line", None)
        s.pop("_err", None)
    return out, fail


def _comment_steps(src: str) -> list[dict]:
    """A3: the steps of a spec without test.step, from its test body: every `// comment` line starts a step named
    by it (comment lines in a row are one step), up to the next comment. The code before the first comment (the
    company, test data) is a step of its own. {"text", "start", "end"} with 1-based lines; [] when the body has no
    comment with code under it (then there is nothing to name the steps by)."""
    lines = src.split("\n")
    start, end = _body(lines)
    if start <= 0:
        return []
    lead = {"text": "", "start": start, "end": start - 1, "code": 0}
    steps = [lead]
    cur, prev_comment, company = lead, False, ""
    for n in range(start, end + 1):
        t = lines[n - 1].strip()
        if t.startswith("//"):
            txt = " ".join(t.lstrip("/").split())
            if not txt:
                continue
            if prev_comment and cur is not lead and not cur["code"]:
                cur["text"] = f"{cur['text']} {txt}"[:300]
                cur["end"] = n
            else:
                cur = {"text": txt[:300], "start": n, "end": n, "code": 0}
                steps.append(cur)
            prev_comment = True
            continue
        prev_comment = False
        cur["end"] = n
        if t and not t.startswith(("/*", "*", "app.meta(")) and t not in ("{", "}", "};", "});", "})"):
            cur["code"] += 1
            if cur is lead and "useCompany(" in t and not company:
                m = _COMPANY.search(t)
                company = m.group(2) if m else "-"
    kept: list[dict] = []
    for s in steps:
        if s["code"]:
            kept.append(s)
        elif kept:                                # a comment with no code under it: its lines go to the step before
            kept[-1]["end"] = s["end"]
    if not any(s is not lead for s in kept):
        return []
    if kept[0] is lead:
        lead["text"] = (f"Open the company {company}" if company and company != "-" else
                        "Open the company and get ready" if company else "Get ready (company, test data)")
    return [{"text": s["text"], "start": s["start"], "end": s["end"]} for s in kept]


def _steps_from_comments(src: str, body_line: int, outcome: str) -> tuple[list[dict], int] | None:
    """A3 with statuses: passed, all ok; failed, the step holding the failing line is bad, the ones before ok, the
    ones after not run; skipped, none ran. None when a failure's line is not in any step (it is not guessed)."""
    steps = _comment_steps(src)
    if not steps:
        return None
    if outcome == "passed":
        return [{"text": s["text"], "status": "ok", "secs": None} for s in steps], -1
    if outcome == "skipped":
        return [{"text": s["text"], "status": "skip", "secs": None} for s in steps], -1
    k = next((i for i, s in enumerate(steps) if s["start"] <= body_line <= s["end"]), -1) if body_line else -1
    if k < 0:
        return None
    return [{"text": s["text"], "status": "ok" if i < k else "bad" if i == k else "skip", "secs": None}
            for i, s in enumerate(steps)], k


def script_steps(report: dict, src: str, outcome: str) -> tuple[list[dict], int] | None:
    """The script's real steps after a run: (steps, index of the step it stopped at or -1), or None when they
    cannot be told (no report, or a failure that is in no step): then the run keeps its one "Run the script" step.
    From report.json when it has test.step entries (A2), else from the spec's comments (A3)."""
    res, spec_file = _test_result(report)
    if not res:
        return None
    src = (src or "").replace("\r\n", "\n")
    lines = src.split("\n")
    start, end = _body(lines)
    errs = list(res.get("errors") or []) + ([res["error"]] if res.get("error") else [])
    # the failing statement of the test body: the outermost frame of the spec inside the body (a helper function
    # or closure the body calls is the statement that called it)
    inside = [n for n in _spec_lines(errs, spec_file) if start > 0 and start <= n <= end]
    body_line = inside[-1] if inside else 0
    plan = _plan(src) if src else []
    if res.get("steps") or plan:
        steps, fail = _steps_from_report(res, plan, body_line, outcome)
        return (steps, fail) if steps else None
    return _steps_from_comments(src, body_line, outcome) if src else None


def _add_steps(res: dict, report: dict, spec: Path) -> dict:
    """res with the script's real steps (res["steps"], res["failed_step"]) when they can be told; the run's result
    itself never depends on this."""
    try:
        src = spec.read_text(encoding="utf-8", errors="replace") if spec.is_file() else ""
        got = script_steps(report, src, str(res.get("outcome") or ""))
    except Exception:  # noqa: BLE001
        got = None
    if got:
        res["steps"] = got[0]
        if res.get("outcome") in ("failed", "blocked"):
            res["failed_step"] = got[1] if got[1] >= 0 else 0
    return res


def play(cases: list[dict], opts: dict, on_step, on_log, owner: dict | None = None, stop=None, on_case=None,
         app_url: str = "") -> list[dict]:
    """Run each case's recorded script (case["direct_code"]) as recorded. Result per case like the other runners:
    {"outcome", "error", "failed_step", "shots", "seconds", "studio_problem"}."""
    from ui_studio import executor
    RUNS.mkdir(parents=True, exist_ok=True)
    url = (owner or {}).get("mb_url") or app_url
    results = []
    dirs = opts.get("case_dirs") or []
    for ci, case in enumerate(cases):
        if stop is not None and stop.is_set():
            break
        out = Path(dirs[ci] if ci < len(dirs) else opts["dir"]).resolve()
        out.mkdir(parents=True, exist_ok=True)
        if case.get("pw_spec"):
            res = _play_spec(case, ci, out, opts, on_step, on_log, owner, stop, url)
            results.append(res)
            if on_case is not None:
                on_case(ci, res)
            continue
        spec_text, steps = build(case["direct_code"], url)
        name = f"r_{uuid.uuid4().hex[:10]}.spec.ts"
        spec = RUNS / name
        spec.write_text(spec_text, encoding="utf-8")
        (out / "replay.spec.ts").write_text(spec_text, encoding="utf-8")      # bug pack: what really ran
        (out / "screen.js").write_text(executor.SCREEN_JS, encoding="utf-8")
        # a watched replay needs no step screenshots; a test run shown live (run_screen) keeps them for its report
        live = bool(opts.get("display") or opts.get("headed")) and not opts.get("run_screen")
        # the company with its branch code (2-Jan-2027: two companies may share a name; the script's
        # '// studio: branch CODE' line keeps the one it was recorded in)
        branch = str(case.get("branch_code") or "").strip() or executor.direct_branch(case["direct_code"])
        if "STUDIO_COMPANY" in (case.get("_env") or {}):
            branch = ""                  # a run in the QA's own company (company_mode.py): that company, by its name
        env = _env(owner, out, opts, {"STUDIO_COMPANY": case.get("company") or "", "STUDIO_BRANCH_CODE": branch,
                                       "STUDIO_DIRECT_SHOTS": "1" if opts.get("shots", True) and not live else "0",
                                       **(case.get("_env") or {})})
        idx = {s["line"]: k for k, s in enumerate(steps)}
        st = {"cur": -1, "t": time.time(), "shot": None, "ready": False, "shots": []}
        t0 = time.time()

        def on_event(ev, _ci=ci, _st=st, _idx=idx):
            k = ev.get("ev")
            if k == "step":
                si = _idx.get(int(ev.get("line") or 0), -1)
                now = time.time()
                if _st["cur"] >= 0:
                    on_step(_ci, _st["cur"], "ok", round(now - _st["t"], 1), None)
                _st["cur"], _st["t"] = si, now
                if si >= 0:
                    on_step(_ci, si, "doing", 0, None)
            elif k == "shot" and ev.get("file"):
                _st["shots"].append(Path(ev["file"]).name)
                on_step(_ci, max(_st["cur"], 0), "doing" if _st["cur"] >= 0 else "todo", None, ev["file"])
            elif k == "ready":
                _st["ready"] = True
                on_log(f"Signed in · {ev.get('company') or 'company'} is open · running your script as recorded")
            elif k == "log" and ev.get("m"):
                on_log(str(ev["m"]))
        on_log("Signing in with " + ("your MargBooks login" if owner else "the Studio's MargBooks login")
               + (f" on {urlparse(url).hostname}" if url else ""))
        try:
            r = _run_pw(f"studio_runs/{name}", env, out, on_log, stop, on_event)
        finally:
            try:
                spec.unlink(missing_ok=True)
            except OSError:
                pass
        secs = round(time.time() - t0, 1)
        if r["stopped"] and stop is not None and stop.is_set():
            res = {"outcome": "failed", "error": "Stopped.", "failed_step": max(st["cur"], 0), "shots": st["shots"],
                   "seconds": secs, "stopped": True}
        elif r["code"] == 0:
            if st["cur"] >= 0:
                on_step(ci, st["cur"], "ok", round(time.time() - st["t"], 1), None)
            res = {"outcome": "passed", "error": "", "failed_step": -1, "shots": st["shots"], "seconds": secs}
        else:
            msg, line = _first_error(r["report"])
            si = idx.get(line, st["cur"]) if line else st["cur"]
            if not msg:
                msg = "\n".join(r["log"][-12:]) or f"The replay ended with exit code {r['code']}."
            if si >= 0:
                on_step(ci, si, "bad", round(time.time() - st["t"], 1), None)
            res = {"outcome": "failed", "error": _plain(msg), "failed_step": si if si >= 0 else 0,
                   "shots": st["shots"], "seconds": secs, "direct_line": steps[si]["line"] if 0 <= si < len(steps) else 0}
            if not st["ready"]:             # sign-in or the company, before any line of the script ran
                res["studio_problem"] = True
                res["failed_step"] = 0
        results.append(res)
        if on_case is not None:
            on_case(ci, res)
    return results


def _play_spec(case: dict, ci: int, out: Path, opts: dict, on_step, on_log, owner, stop, url: str) -> dict:
    """A case's own Playwright script (test-scripts/tests/..., reviewer-verified and passed live), run as it is with the QA's
    login and MargBooks URL. It signs in and opens its company itself (lib/fixtures.ts)."""
    import shutil as _sh
    # path inside test-scripts/ (older data says pw/tests/..., from before the folder was renamed)
    rel = next((case["pw_spec"][len(p):] for p in ("test-scripts/", "pw/") if case["pw_spec"].startswith(p)), case["pw_spec"])
    from ui_studio import executor
    vdir = out / "video"
    # the run is recorded (lib/fixtures.ts); kept as run.webm when the case fails, or when it passes and the QA asked
    # for video. Not when ffmpeg is missing (Playwright cannot record then).
    rec = executor.ffmpeg_ready()
    env = _env(owner, out, opts, {"STUDIO_COMPANY": case.get("company") or "",
                                   **({"STUDIO_VIDEO_DIR": str(vdir)} if rec else {}),
                                   **(case.get("_env") or {})})   # a run in the QA's own company (company_mode.py)
    on_log(f"Running the Playwright script {case['pw_spec']} with "
           + ("your MargBooks login" if owner else "the Studio's MargBooks login")
           + (f" on {urlparse(url).hostname}" if url else ""))
    on_step(ci, 0, "doing", 0, None)
    t0 = time.time()
    r = _run_pw(rel, env, out, on_log, stop, None)
    secs = round(time.time() - t0, 1)
    _keep_video(vdir, out, keep=bool(r["code"] != 0 or opts.get("video", True)))
    shots = []
    for p in sorted((out / "pw-output").rglob("*.png")) if (out / "pw-output").exists() else []:
        name = f"pw_{len(shots) + 1:02d}_{p.name}"
        try:
            _sh.copy2(p, out / name)
            shots.append(name)
        except OSError:
            pass
    if r["stopped"] and stop is not None and stop.is_set():
        on_step(ci, 0, "bad", secs, None)
        return {"outcome": "failed", "error": "Stopped.", "failed_step": 0, "shots": shots, "seconds": secs,
                "stopped": True}
    kind, why = spec_outcome(r["report"])
    # the result carries the script's real steps from its report (2-Jan-2027: _add_steps); while it ran, the live
    # list showed one "running the script" step
    spec = PW / rel
    if kind == "skipped" and r["code"] == 0:
        on_step(ci, 0, "skip", secs, None)
        return _add_steps({"outcome": "skipped", "error": why or "The test skipped itself (not for this company or login).",
                           "failed_step": -1, "shots": shots, "seconds": secs}, r["report"], spec)
    if r["code"] == 0:
        on_step(ci, 0, "ok", secs, None)
        return _add_steps({"outcome": "passed", "error": "", "failed_step": -1, "shots": shots, "seconds": secs},
                          r["report"], spec)
    if kind == "blocked":
        # the framework could not set the company up for the test (a setting that does not save, test data or setup
        # data missing, the server not answering): not an app failure and nothing in the script to fix
        on_step(ci, 0, "bad", secs, None)
        data = why.lower().startswith("data:")
        return _add_steps({"outcome": "blocked", "seconds": secs, "shots": shots, "failed_step": 0,
                           "error": ("Blocked - setup data missing (not an app failure): " if data
                                     else "Blocked - environment (not an app failure): ")
                           + (why[5:].strip() if data else why)[:900]}, r["report"], spec)
    msg, line = _first_error(r["report"])
    if not msg:
        msg = "\n".join(r["log"][-12:]) or f"The script ended with exit code {r['code']}."
    on_step(ci, 0, "bad", secs, None)
    return _add_steps({"outcome": "failed", "error": _plain(msg) + (f" (line {line} of {case['pw_spec']})" if line else ""),
                       "failed_step": 0, "shots": shots, "seconds": secs}, r["report"], spec)


def _keep_video(vdir: Path, out: Path, keep: bool) -> None:
    """The run's video (the longest file: a first sign-in try that failed leaves a short one) becomes out/run.webm,
    which the run page plays and the bug pack carries. The folder goes either way."""
    import shutil as _sh
    try:
        vids = sorted(vdir.glob("*.webm"), key=lambda v: v.stat().st_size) if vdir.exists() else []
        if keep and vids and vids[-1].stat().st_size > 0:
            _sh.move(str(vids[-1]), str(out / "run.webm"))
    except OSError:
        pass
    _sh.rmtree(vdir, ignore_errors=True)


def run_tool(tool: str, owner: dict | None, out: Path, opts: dict, on_log, stop=None, extra: dict | None = None,
             limit_s: float | None = None) -> dict:
    """Run a Studio tool (pw/studio_tools/<tool>.spec.ts). {"ok", "error", "out": the folder}"""
    env = _env(owner, Path(out).resolve(), opts, extra)
    r = _run_pw(f"studio_tools/{tool}.spec.ts", env, Path(out).resolve(), on_log, stop, None, limit_s)
    if r["code"] == 0:
        return {"ok": True, "error": "", "out": str(out)}
    msg, _ = _first_error(r["report"])
    return {"ok": False, "error": _plain(msg) or "\n".join(r["log"][-8:]) or "The tool did not finish.",
            "stopped": r["stopped"], "out": str(out)}
