"""
Session tracker: what a QA did in the Studio page and what the Studio answered, so real problems found while
testing by hand can be looked at and fixed afterwards.

The page sends small batches of events (button pressed, stage changed, message shown, server call failed or
slow, replay result, page error ...). They are kept per person and per day as JSON lines in
artifacts/track/<YYYY-MM-DD>/<user>.jsonl. Typed text and passwords are never sent: for typing only the box and
the number of characters.
"""
from __future__ import annotations

import json
import re
import threading
import time
from pathlib import Path

from ui_studio import executor

DIR = executor.RUNS_DIR.parent / "track"
MAX_EVENTS, MAX_TEXT = 300, 600
_lock = threading.Lock()
_SAFE = re.compile(r"[^A-Za-z0-9._@-]")
# words that make an event a problem in the timeline
_BAD = re.compile(r"error|fail|not found|cannot|could not|timeout|refused|denied|stopped|wrong|invalid|busy|"
                  r"too many|not valid|crash", re.I)


# messages that only look like problems
_OK = re.compile(r"recording stopped – \d+ actions|replay stopped\. your script is kept|stopped\. saving", re.I)


def _file(user: str, day: str) -> Path:
    return DIR / day / (_SAFE.sub("_", user or "local") + ".jsonl")


def _clean(v, depth: int = 0):
    if isinstance(v, str):
        return v[:MAX_TEXT]
    if isinstance(v, (int, float, bool)) or v is None:
        return v
    if depth > 2:
        return str(v)[:MAX_TEXT]
    if isinstance(v, list):
        return [_clean(x, depth + 1) for x in v[:30]]
    if isinstance(v, dict):
        return {str(k)[:40]: _clean(x, depth + 1) for k, x in list(v.items())[:30]
                if not re.search(r"pass|secret|token|pw", str(k), re.I)}
    return str(v)[:MAX_TEXT]


def add(user: str, events) -> dict:
    if not isinstance(events, list):
        raise ValueError("events must be a list")
    day = time.strftime("%Y-%m-%d")
    f = _file(user, day)
    rows = []
    for e in events[:MAX_EVENTS]:
        if not isinstance(e, dict) or not isinstance(e.get("type"), str):
            continue
        row = _clean(e)
        row["user"] = user
        row["got"] = time.strftime("%H:%M:%S")
        said = " ".join(str(row.get(k) or "") for k in ("text", "error", "message"))
        row["problem"] = bool(e.get("problem")) or (e.get("type") in ("message", "server said no", "page error")
                                                    and bool(_BAD.search(said)) and not _OK.search(said))
        rows.append(json.dumps(row, ensure_ascii=False))
    if rows:
        with _lock:
            f.parent.mkdir(parents=True, exist_ok=True)
            with f.open("a", encoding="utf-8") as fh:
                fh.write("\n".join(rows) + "\n")
    return {"ok": True, "kept": len(rows)}


def read(user: str, day: str = "", only_problems: bool = False, limit: int = 3000) -> dict:
    day = day if re.fullmatch(r"\d{4}-\d{2}-\d{2}", day or "") else time.strftime("%Y-%m-%d")
    f = _file(user, day)
    events = []
    if f.exists():
        for ln in f.read_text(encoding="utf-8").splitlines()[-limit:]:
            try:
                e = json.loads(ln)
            except ValueError:
                continue
            if not only_problems or e.get("problem"):
                events.append(e)
    days = sorted((p.parent.name for p in DIR.glob(f"*/{_file(user, day).name}")), reverse=True)[:30] if DIR.exists() else []
    return {"day": day, "user": user, "events": events, "days": days,
            "problems": sum(1 for e in events if e.get("problem"))}


def users(day: str = "") -> list[str]:
    day = day if re.fullmatch(r"\d{4}-\d{2}-\d{2}", day or "") else time.strftime("%Y-%m-%d")
    d = DIR / day
    return sorted(p.stem for p in d.glob("*.jsonl")) if d.exists() else []
