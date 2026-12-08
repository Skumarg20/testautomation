"""
Record in the browser, team mode: the recording window runs on the server, on a screen of its own, and the QA sees
and uses it inside the Studio page (noVNC). Nothing to install on the QA's PC.

For each recording:  Xvfb :N (a screen in memory)  ->  openbox (so windows take focus / can be moved)  ->
Playwright codegen with DISPLAY=:N  ->  x11vnc on 127.0.0.1 only  ->  the Studio bridges the page's WebSocket to it
(api/record/screen, only for the QA who started the recording). Nothing listens outside the container.

On when STUDIO_REMOTE_RECORD=1 and Xvfb + x11vnc are installed (the Docker image has them).
"""
from __future__ import annotations

import os
import shutil
import socket
import subprocess
import threading
import time
from pathlib import Path

W, H = 1880, 940                     # the screen; the browser gets the left part, the Inspector the right
INSPECTOR_W = 520
MAX_SCREENS = int(os.environ.get("STUDIO_MAX_RECORDINGS", "3") or 3)
IDLE_LIMIT = 90 * 60                 # a forgotten recording is closed after 90 minutes
NOVNC_DIR = Path(os.environ.get("STUDIO_NOVNC_DIR", "/usr/share/novnc"))

_LOCK = threading.Lock()
SCREENS: dict[int, dict] = {}        # display number -> screen


def available() -> bool:
    return (os.environ.get("STUDIO_REMOTE_RECORD", "") == "1" and os.name != "nt"
            and bool(shutil.which("Xvfb")) and bool(shutil.which("x11vnc")))


def _port_open(port: int) -> bool:
    try:
        with socket.create_connection(("127.0.0.1", port), 0.5):
            return True
    except OSError:
        return False


def _wait(cond, secs: float) -> bool:
    end = time.time() + secs
    while time.time() < end:
        if cond():
            return True
        time.sleep(0.15)
    return False


def open_screen(owner: str) -> dict:
    """A new screen for one recording. Raises ValueError when all are busy."""
    with _LOCK:
        _reap()
        if len(SCREENS) >= MAX_SCREENS:
            raise ValueError(f"{MAX_SCREENS} recordings are running right now (the most this server allows). "
                             "Try again in a few minutes.")
        n = next(i for i in range(90, 190) if i not in SCREENS and not Path(f"/tmp/.X11-unix/X{i}").exists())
        scr = {"display": n, "port": 5900 + n, "owner": owner, "t0": time.time(), "procs": [], "arranged": set(),
               "closed": False}
        SCREENS[n] = scr
    env = dict(os.environ, DISPLAY=f":{n}")
    try:
        scr["procs"].append(subprocess.Popen(["Xvfb", f":{n}", "-screen", "0", f"{W}x{H}x24", "-nolisten", "tcp"],
                                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
        if not _wait(lambda: Path(f"/tmp/.X11-unix/X{n}").exists(), 10):
            raise ValueError("The recording screen did not start (Xvfb).")
        if shutil.which("openbox"):
            scr["procs"].append(subprocess.Popen(["openbox"], env=env, stdout=subprocess.DEVNULL,
                                                 stderr=subprocess.DEVNULL))
        scr["procs"].append(subprocess.Popen(
            ["x11vnc", "-display", f":{n}", "-rfbport", str(scr["port"]), "-localhost", "-nopw", "-forever",
             "-shared", "-quiet", "-noxdamage", "-noxrecord", "-noxfixes"],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
        if not _wait(lambda: _port_open(scr["port"]), 10):
            raise ValueError("The recording screen did not start (x11vnc).")
        numlock_on(n)
    except Exception:
        close_screen(scr)
        raise
    scr["env"] = env
    threading.Thread(target=_arrange, args=(scr,), daemon=True).start()
    return scr


def numlock_on(display: int) -> bool:
    """Lock NumLock on the recording screen. Xvfb starts with it off, so the number keys of the QA's keypad came in
    as End / Insert / arrows (keypad 1 = End, 0 = Insert) and were recorded that way (TC-041, TC-043 on 08-Dec-2026).
    Done after x11vnc is connected: Xvfb resets its keyboard state when its last client leaves."""
    try:
        import ctypes
        import ctypes.util
        x = ctypes.cdll.LoadLibrary(ctypes.util.find_library("X11") or "libX11.so.6")
        x.XOpenDisplay.restype = ctypes.c_void_p
        d = x.XOpenDisplay(f":{display}".encode())
        if not d:
            return False
        try:
            mod2 = 0x10                                  # NumLock is Mod2 on the X server's default keymap
            x.XkbLockModifiers(ctypes.c_void_p(d), ctypes.c_uint(0x100), ctypes.c_uint(mod2), ctypes.c_uint(mod2))
            x.XSync(ctypes.c_void_p(d), 0)
        finally:
            x.XCloseDisplay(ctypes.c_void_p(d))
        return True
    except Exception:  # noqa: BLE001  (no libX11 here: recording still works, keypad digits as before)
        return False


def close_screen(scr: dict | None):
    if not scr or scr.get("closed"):
        return
    scr["closed"] = True
    for p in reversed(scr.get("procs", [])):
        try:
            p.terminate()
            p.wait(3)
        except Exception:  # noqa: BLE001
            try:
                p.kill()
            except Exception:  # noqa: BLE001
                pass
    with _LOCK:
        SCREENS.pop(scr.get("display"), None)


def _reap():
    """Close screens whose recording was forgotten (the tab was closed without Stop)."""
    for scr in list(SCREENS.values()):
        if time.time() - scr["t0"] > IDLE_LIMIT:
            threading.Thread(target=close_screen, args=(scr,), daemon=True).start()
            SCREENS.pop(scr["display"], None)


def _xdo(scr: dict, *args) -> str:
    try:
        return subprocess.run(["xdotool", *args], env=scr["env"], capture_output=True, text=True, timeout=5).stdout
    except Exception:  # noqa: BLE001
        return ""


def _arrange(scr: dict):
    """Browser on the left, Playwright Inspector on the right, each placed once (the QA may move them later)."""
    if not shutil.which("xdotool"):
        return
    while not scr.get("closed"):
        for wid in _xdo(scr, "search", "--onlyvisible", "--class", "chromium").split():
            if wid in scr["arranged"]:
                continue
            name = _xdo(scr, "getwindowname", wid)
            if not name.strip():
                continue
            scr["arranged"].add(wid)
            if "Playwright Inspector" in name:
                _xdo(scr, "windowsize", wid, str(INSPECTOR_W), str(H - 30))
                _xdo(scr, "windowmove", wid, str(W - INSPECTOR_W), "0")
            else:
                _xdo(scr, "windowsize", wid, str(W - INSPECTOR_W), str(H - 30))
                _xdo(scr, "windowmove", wid, "0", "0")
                _xdo(scr, "windowactivate", wid)
        time.sleep(1.5)


def novnc_file(rel: str) -> tuple[bytes, str]:
    """A file of the noVNC client (served to logged-in users only). No path may leave the noVNC folder."""
    base = NOVNC_DIR.resolve()
    p = (base / rel.lstrip("/")).resolve()
    if base not in p.parents or not p.is_file():
        raise KeyError("not found")
    ctype = {".js": "text/javascript", ".html": "text/html; charset=utf-8", ".css": "text/css",
             ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json"}.get(p.suffix, "application/octet-stream")
    return p.read_bytes(), ctype
