"""Reuse a MargBooks sign-in between runs: one saved session per login and host.

A sign-in takes 15-20 s here and 60-90 s on a busy server. After a good sign-in the browser's cookies and
storage are saved (Playwright storage_state); the next run of the same login opens the app with them and checks
that it really is signed in (the app's header shows). If not - expired, signed out by a login test, another
place signed in - the saved state is cleared and the normal sign-in runs, exactly as before.

The file holds sign-in tokens: it is kept beside the Studio's database (/data on the server), readable by the
owner only, never in artifacts or traces, and not used after MAX_AGE_H hours. Off with STUDIO_REUSE_SESSION=0.
"""
from __future__ import annotations

import hashlib
import json
import os
import time
from pathlib import Path

from config.settings import ROOT

MAX_AGE_H = 8


def enabled() -> bool:
    return os.environ.get("STUDIO_REUSE_SESSION", "1").strip().lower() not in ("0", "false", "no", "off")


def _dir() -> Path:
    db = os.environ.get("STUDIO_DB")
    return (Path(db).parent if db else ROOT / "backend" / "config") / "sessions"


def path_for(user: str, host: str) -> Path:
    key = hashlib.sha256(f"{str(user).strip().lower()}|{str(host).strip().lower().rstrip('/')}".encode()).hexdigest()[:20]
    return _dir() / f"mb_{key}.json"


def load(user: str, host: str) -> str | None:
    """The saved state file to open the browser with, or None (none, too old, unreadable)."""
    if not enabled() or not user:
        return None
    p = path_for(user, host)
    try:
        if not p.exists() or time.time() - p.stat().st_mtime > MAX_AGE_H * 3600:
            return None
        json.loads(p.read_text(encoding="utf-8"))          # a half-written file is not used
        return str(p)
    except Exception:  # noqa: BLE001
        return None


TAB_LOCK = "app-tab-lock"


def _without_tab_lock(state: dict) -> dict:
    """MargBooks allows one tab per login: a live tab keeps writing 'app-tab-lock' in localStorage. A state saved
    while the tab is open carries that lock, and a browser opened with it a few seconds later (the recording, right
    after Record's company opening saved it, 2-Jan-2027) can read it as "open in another tab". The saved sign-in
    never keeps it."""
    for o in state.get("origins") or []:
        if isinstance(o, dict) and isinstance(o.get("localStorage"), list):
            o["localStorage"] = [kv for kv in o["localStorage"] if not (isinstance(kv, dict) and kv.get("name") == TAB_LOCK)]
    return state


def save(context, user: str, host: str) -> bool:
    """Save the signed-in state (written to a temp file, then moved, so two runs never leave half a file)."""
    if not enabled() or not user:
        return False
    p = path_for(user, host)
    try:
        p.parent.mkdir(parents=True, exist_ok=True)
        tmp = p.with_suffix(f".{os.getpid()}.tmp")
        context.storage_state(path=str(tmp))
        try:
            tmp.write_text(json.dumps(_without_tab_lock(json.loads(tmp.read_text(encoding="utf-8")))), encoding="utf-8")
        except (OSError, ValueError, AttributeError):
            pass                                   # kept as Playwright wrote it
        try:
            os.chmod(tmp, 0o600)
        except OSError:
            pass
        os.replace(tmp, p)
        return True
    except Exception:  # noqa: BLE001
        return False


def forget(user: str, host: str) -> None:
    try:
        path_for(user, host).unlink()
    except Exception:  # noqa: BLE001
        pass
