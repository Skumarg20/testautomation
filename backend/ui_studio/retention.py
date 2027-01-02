"""
How long the server Studio keeps run files (2-Jan-2027). The server calls it once a day (server._cleanup_old_runs,
server mode only), and the disk guard once an hour. A local Studio never runs it.

The rules (decided 2-Jan-2027):
  * The files of the last 2 runs of each test case are kept, counted per test in total, whoever ran it. An older
    run's case folder (video, trace, screenshots, reports) is deleted, but its row in the runs table stays: the
    one-line result history (pass/fail, date, who ran it) is kept. A run whose folder is gone shows "files removed".
  * A run attached to a bug report (a feedback entry names it) is never deleted, however old, so the developer's
    video and trace links keep working.
  * Folders that are not test runs (company openings prepare_*, tools tool_*, replays replay_*, live fixes
    livefix_*, script runs script_*, recordings/) are kept 7 days.
  * The 30-day limit (STUDIO_KEEP_RUN_DAYS, expire) still applies to everything else.
  * trace.zip is kept only for failed tests: a passed test's trace is removed (STUDIO_TRACE_KEEP=always keeps it).
  * Disk guard: when the disk holding the run files is over 90% full, the oldest passed-test videos go first, and
    /healthz shows a warning.
  * logs/studio_access.log rotates at 20 MB (3 old files kept); click-tracking day folders (artifacts/track) older
    than 30 days are deleted.

Safety: it deletes only inside the folder it is given (artifacts/studio, artifacts/track, logs). Every path, and every
folder the runs table names, is resolved first and must lie inside that folder, so a row that points elsewhere
(another machine's path, "..", a link) is never followed. The folder of a run, replay or company opening still going
and the file of a recording still going are never touched. When the database cannot be read, no run folder is
deleted (a bug report's run could not be told apart).
"""
from __future__ import annotations

import os
import re
import shutil
import time
from pathlib import Path

from config.settings import ROOT

RUNS = ROOT / "artifacts" / "studio"
TRACK = ROOT / "artifacts" / "track"
LOGS = ROOT / "logs"

KEEP_PER_TEST = 2
OTHER_DAYS = 7
OTHER_PREFIXES = ("prepare_", "tool_", "replay_", "livefix_", "script_")
RECORDINGS = "recordings"
DISK_LIMIT = 90.0            # percent used
LOG_MAX = 20 * 1024 * 1024
LOG_KEEP = 3
TRACK_DAYS = 30
ACCESS_LOG = "studio_access.log"
_REF = re.compile(r"\bR-[0-9A-Za-z]{3,}\b")     # a run row (R-0012) or a whole run (R-3fa9c1) named in a bug report
_DAY = re.compile(r"^\d{4}-\d{2}-\d{2}$")


# ------------------------------------------------------------------ paths

def _sane(root) -> Path | None:
    """The folder to clean, resolved. None when it is missing, a link, or too near the top of the disk."""
    if root is None:
        return None
    try:
        p = Path(root)
        if p.is_symlink() or not p.is_dir():
            return None
        r = p.resolve()
    except (OSError, RuntimeError, ValueError):
        return None
    return r if len(r.parts) >= 3 else None


def _inside(p, base: Path) -> Path | None:
    """p resolved, when it lies strictly inside base (resolved already); else None."""
    if p is None or not str(p).strip():
        return None
    try:
        r = Path(p).resolve()
    except (OSError, RuntimeError, ValueError):
        return None
    return r if base in r.parents else None


def _resolved(paths) -> set[Path]:
    out = set()
    for p in paths or ():
        try:
            if p and str(p).strip():
                out.add(Path(p).resolve())
        except (OSError, RuntimeError, ValueError):
            pass
    return out


def _touches(p: Path, live: set[Path]) -> bool:
    """p is, holds, or lies inside something in use now."""
    return any(p == x or x in p.parents or p in x.parents for x in live)


def _size(p: Path) -> int:
    try:
        if p.is_symlink():
            return 0
        if p.is_file():
            return p.stat().st_size
    except OSError:
        return 0
    n = 0
    for dp, _dn, fn in os.walk(p):                     # does not follow links
        for f in fn:
            try:
                n += os.lstat(os.path.join(dp, f)).st_size
            except OSError:
                pass
    return n


def _rm(p, base: Path) -> int | None:
    """Delete p (a folder or a file) when it lies inside base. The parent folder keeps its time, so deleting one case
    folder does not restart the 30-day count of its run folder. Returns the bytes freed, None when nothing went."""
    if p is None or Path(p).is_symlink():
        return None
    q = _inside(p, base)
    if q is None or not q.exists():
        return None
    size, parent = _size(q), q.parent
    try:
        st = parent.stat()
    except OSError:
        st = None
    try:
        if q.is_dir():
            shutil.rmtree(q, ignore_errors=True)
        else:
            q.unlink()
    except OSError:
        pass
    if q.exists():
        return None
    if st is not None:
        try:
            os.utime(parent, ns=(st.st_atime_ns, st.st_mtime_ns))
        except OSError:
            pass
    return size


# ------------------------------------------------------------------ the runs table

def _runs() -> list[dict]:
    from ui_studio import state
    with state.db() as c:
        return [dict(r) for r in c.execute("SELECT id, test_id, dir, ts, result FROM runs")]


def _bug_refs() -> set[str]:
    """What bug reports (feedback) point at: the run they were sent from, and any run id in their text or context."""
    from ui_studio import feedback, state  # noqa: F401  (feedback: its table exists)
    out: set[str] = set()
    with state.db() as c:
        rows = c.execute("SELECT run, text, context, error FROM feedback").fetchall()
    for r in rows:
        run = str(r["run"] or "").strip()
        if run:
            out.add(run)
        for col in ("run", "text", "context", "error"):
            out.update(_REF.findall(str(r[col] or "")))
    return out


def _rows(base: Path) -> list[dict]:
    """Every run row with its folder resolved (None when the folder is not inside base), the first folder under base it
    lies in (run_<job>, script_<job>), and whether a bug report names the row or that whole run."""
    refs = _bug_refs()
    out = []
    for r in _runs():
        p = _inside(r.get("dir"), base)
        top = p.relative_to(base).parts[0] if p else ""
        job = top.split("_", 1)[1] if "_" in top else ""
        out.append({**r, "path": p, "top": top,
                    "protected": str(r.get("id") or "") in refs or bool(top and (top in refs or (job and job in refs)))})
    return out


def _kept(rows: list[dict], per_test: int = KEEP_PER_TEST) -> set[int]:
    """Indexes of the rows whose files stay: the newest `per_test` of each test, and every bug report's run."""
    by: dict[str, list[int]] = {}
    for i, r in enumerate(rows):
        by.setdefault(str(r.get("test_id") or "") or "#" + str(r.get("id")), []).append(i)
    keep: set[int] = set()
    for idx in by.values():
        idx.sort(key=lambda i: (float(rows[i].get("ts") or 0), str(rows[i].get("id") or "")), reverse=True)
        keep.update(idx[:per_test])
    keep.update(i for i, r in enumerate(rows) if r["protected"])
    return keep


def _passed(r: dict) -> bool:
    return str(r.get("result") or "") == "Pass"


def _protected_dirs(base: Path) -> set[Path]:
    return {r["path"] for r in _rows(base) if r["protected"] and r["path"]}


# ------------------------------------------------------------------ the rules

def expire(root, days: int, live=(), now: float | None = None) -> list[str]:
    """The 30-day limit (STUDIO_KEEP_RUN_DAYS): folders in root older than `days` are deleted; 0 or less keeps all.
    Never a folder younger than a day, never one in use, and never a run attached to a bug report: in a run folder
    that holds one, only the other tests' folders go. Returns the folders deleted whole."""
    if days <= 0:
        return []
    base = _sane(root)
    if base is None:
        return []
    now = time.time() if now is None else now
    cut = min(now - days * 86400, now - 86400)
    held_all = _protected_dirs(base)              # the database cannot be read: raises, and nothing is deleted
    live = _resolved(live)
    gone = []
    for d in sorted(base.iterdir()):
        try:
            if d.is_symlink() or not d.is_dir() or d.stat().st_mtime >= cut:
                continue
        except OSError:
            continue
        r = d.resolve()
        if _touches(r, live):
            continue
        held = {k for k in held_all if k == r or r in k.parents}
        if not held:
            if _rm(r, base) is not None:
                gone.append(d.name)
            continue
        if r in held:
            continue
        for c in sorted(r.iterdir()):              # a run with a bug report in it: the other tests' folders go
            if c.is_dir() and not c.is_symlink() and not any(c == k or c in k.parents for k in held):
                _rm(c, base)
    return gone


def prune(root=None, *, track=None, logs=None, live=(), now: float | None = None) -> dict:
    """The daily clean-up after the 30-day limit. Returns what it deleted, for the server log."""
    now = time.time() if now is None else now
    out: dict = {"old_runs": [], "traces": [], "other": [], "recordings": [], "track": [], "logs": [], "freed": 0}
    live = _resolved(live)

    def gone(key: str, name: str, n: int | None):
        if n is not None:
            out[key].append(name)
            out["freed"] += n

    base = _sane(root if root is not None else RUNS)
    if base is not None:
        rows = _rows(base)
        keep = _kept(rows)
        held = {r["path"] for i, r in enumerate(rows) if i in keep and r["path"]}
        # 1. only the last 2 runs of each test keep their files (the rows stay)
        for i, r in enumerate(rows):
            p = r["path"]
            if i in keep or p is None or p in held or any(p in k.parents for k in held) or _touches(p, live):
                continue
            if p.exists():
                gone("old_runs", str(r["id"]), _rm(p, base))
        # 2. a trace only for a failed test
        if os.environ.get("STUDIO_TRACE_KEEP", "failed").strip().lower() != "always":
            for r in rows:
                p = r["path"]
                if p is None or r["protected"] or not _passed(r) or _touches(p, live):
                    continue
                t = p / "trace.zip"
                if t.is_file() and not t.is_symlink():
                    gone("traces", str(r["id"]), _rm(t, base))
        # 3. folders that are not test runs: 7 days (a bug report's script run stays)
        cut = now - OTHER_DAYS * 86400
        bugs = {r["path"] for r in rows if r["protected"] and r["path"]}
        for d in sorted(base.iterdir()):
            try:
                if not d.name.startswith(OTHER_PREFIXES) or d.is_symlink() or not d.is_dir() or d.stat().st_mtime >= cut:
                    continue
            except OSError:
                continue
            r = d.resolve()
            if _touches(r, live) or any(k == r or r in k.parents for k in bugs):
                continue
            gone("other", d.name, _rm(r, base))
        # 4. recordings' code files: 7 days (the folder stays: recordings in progress write into it)
        rec = base / RECORDINGS
        if rec.is_dir() and not rec.is_symlink():
            for f in sorted(rec.iterdir()):
                try:
                    if f.is_symlink() or not f.is_file() or f.stat().st_mtime >= cut or _touches(f.resolve(), live):
                        continue
                except OSError:
                    continue
                gone("recordings", f.name, _rm(f, base))
    # 5. click tracking: day folders older than 30 days
    tb = _sane(track if track is not None else TRACK)
    if tb is not None:
        last = time.strftime("%Y-%m-%d", time.localtime(now - TRACK_DAYS * 86400))
        for d in sorted(tb.iterdir()):
            if _DAY.match(d.name) and d.name < last and d.is_dir() and not d.is_symlink():
                gone("track", d.name, _rm(d, tb))
    # 6. the access log (it also rotates as it is written: server._access_log)
    lb = _sane(logs if logs is not None else LOGS)
    if lb is not None and rotate(lb / ACCESS_LOG):
        out["logs"].append(ACCESS_LOG)
    return out


def rotate(f: Path, max_bytes: int | None = None, keep: int | None = None) -> bool:
    """A log over max_bytes (LOG_MAX) moves to <name>.1 (.1 to .2 ...); `keep` (LOG_KEEP) old files stay, the oldest
    goes."""
    max_bytes = LOG_MAX if max_bytes is None else max_bytes
    keep = LOG_KEEP if keep is None else keep
    try:
        if f.is_symlink() or not f.is_file() or f.stat().st_size <= max_bytes:
            return False
        old = [f.with_name(f"{f.name}.{n}") for n in range(1, keep + 1)]
        if old[-1].exists():
            old[-1].unlink()
        for n in range(keep - 1, 0, -1):
            if old[n - 1].exists():
                old[n - 1].replace(old[n])
        f.replace(old[0])
        return True
    except (OSError, IndexError):
        return False


# ------------------------------------------------------------------ the disk

def disk_status(root=None, usage=None) -> dict:
    """How full the disk holding the run files is (percent as df shows it), with a warning over DISK_LIMIT."""
    try:
        u = (usage or shutil.disk_usage)(str(root if root is not None else RUNS))
    except OSError:
        return {"used_pct": None, "free_gb": None, "warning": ""}
    pct = round(u.used / (u.used + u.free) * 100, 1) if (u.used + u.free) else 0.0
    free = round(u.free / 2 ** 30, 1)
    warn = (f"The disk of the run files is {pct:.0f}% full ({free} GB free): the oldest videos of passed tests are "
            "being deleted. Free space on the server.") if pct > DISK_LIMIT else ""
    return {"used_pct": pct, "free_gb": free, "warning": warn}


def disk_guard(root=None, live=(), limit: float = DISK_LIMIT, usage=None) -> dict:
    """Over `limit`% full: delete the videos of passed tests, oldest first, until the disk is under it again. Never a
    bug report's run, never a run in use. Returns the runs whose video went and the disk after."""
    base = _sane(root if root is not None else RUNS)
    st = disk_status(base if base is not None else root, usage)
    out = {"videos": [], "freed": 0, "disk": st}
    if base is None or st["used_pct"] is None or st["used_pct"] <= limit:
        return out
    live = _resolved(live)
    rows = sorted((r for r in _rows(base) if r["path"] and not r["protected"] and _passed(r)),
                  key=lambda r: (float(r.get("ts") or 0), str(r.get("id") or "")))
    for r in rows:
        v = r["path"] / "run.webm"
        if _touches(r["path"], live) or v.is_symlink() or not v.is_file():
            continue
        n = _rm(v, base)
        if n is None:
            continue
        out["videos"].append(str(r["id"]))
        out["freed"] += n
        st = disk_status(base, usage)
        if st["used_pct"] is None or st["used_pct"] <= limit:
            break
    out["disk"] = st
    return out
