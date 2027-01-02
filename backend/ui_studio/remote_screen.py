"""
Record in the browser, team mode: the recording window runs on the server, on a screen of its own, and the QA sees
and uses it inside the Studio page (noVNC). Nothing to install on the QA's PC.

For each recording:  Xvfb :N (a screen in memory)  ->  openbox (so windows take focus / can be moved)  ->
Playwright codegen with DISPLAY=:N  ->  x11vnc on 127.0.0.1 only  ->  the Studio bridges the page's WebSocket to it
(api/record/screen, only for the QA who started the recording). Nothing listens outside the container.

On when STUDIO_REMOTE_RECORD=1 and Xvfb + x11vnc are installed (the Docker image has them).

Test runs use it too (31-Dec-2026, kind="run"): the run's browser opens on a screen of its own and the Run screen
shows it live (watch only), so signing in, company creation and every step are seen as they happen. Run screens
have their own limit (STUDIO_MAX_RUN_SCREENS) and size (the tests' 1440 px wide page), and are closed by the run.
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


def _max_run_screens(env=os.environ) -> int:
    """Every run gets a live screen (2-Jan-2027): without STUDIO_MAX_RUN_SCREENS the limit follows STUDIO_MAX_BROWSERS
    (the runs that can go at once), so raising the browsers (3 -> 6 -> 10) raises the run screens with them."""
    return int(env.get("STUDIO_MAX_RUN_SCREENS") or env.get("STUDIO_MAX_BROWSERS") or 3)


MAX_RUN_SCREENS = _max_run_screens()
RUN_W, RUN_H = 1440, 1000            # a run's screen: the maximized browser shows a page about 1440 x 900
IDLE_LIMIT = 90 * 60                 # a forgotten recording is closed after 90 minutes
PAGE_GONE = 10 * 60                  # ... or when its page has been gone this long (no live screen, no status poll)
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


def open_screen(owner: str, kind: str = "record") -> dict:
    """A new screen for one recording / replay (kind "record") or one test run (kind "run"). Each kind has its own
    limit, so runs never take the screens recordings need. Raises ValueError when all of that kind are busy."""
    run = kind == "run"
    with _LOCK:
        _reap()
        mine = [s for s in SCREENS.values() if (s.get("kind") == "run") == run]
        if run and len(mine) >= MAX_RUN_SCREENS:
            raise ValueError(f"{MAX_RUN_SCREENS} runs are shown live right now (the most this server allows)")
        if not run and len(mine) >= MAX_SCREENS:
            raise ValueError(f"{MAX_SCREENS} recordings are running right now (the most this server allows). "
                             "Try again in a few minutes.")
        n = next(i for i in range(90, 190) if i not in SCREENS and not Path(f"/tmp/.X11-unix/X{i}").exists())
        scr = {"display": n, "port": 5900 + n, "owner": owner, "t0": time.time(), "procs": [], "arranged": set(),
               "closed": False, "kind": kind}
        SCREENS[n] = scr
    env = dict(os.environ, DISPLAY=f":{n}")
    w, h = (RUN_W, RUN_H) if run else (W, H)
    try:
        scr["procs"].append(subprocess.Popen(["Xvfb", f":{n}", "-screen", "0", f"{w}x{h}x24", "-nolisten", "tcp"],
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


def _reap(now: float | None = None):
    """Close screens whose recording was forgotten (the tab was closed without Stop). A run's screen is closed by
    its run (a run may take hours)."""
    now = time.time() if now is None else now
    for scr in list(SCREENS.values()):
        if scr.get("kind") != "run" and now - scr["t0"] > IDLE_LIMIT:
            threading.Thread(target=close_screen, args=(scr,), daemon=True).start()
            SCREENS.pop(scr["display"], None)


def reap(now: float | None = None):
    """The 90-minute check on a timer (2-Jan-2027, server._sweep_screens, every minute). Before, it ran only when a new
    screen opened, so a forgotten screen stayed as long as nobody opened another."""
    with _LOCK:
        _reap(now)


# ---- is the page of a screen still open? (2-Jan-2027) A recording whose tab was closed without Stop kept its
# MargBooks login and one of the recording places for up to 90 minutes. The live-screen WebSocket (server
# _screen_socket) counts the pages connected now, and it and the Record screen's status poll leave the time they last
# saw the page. server.sweep_screens_once closes a recording whose page has been gone for PAGE_GONE.

def touch(scr: dict | None):
    """A page showed it is still open (the Record screen's status poll)."""
    if scr:
        scr["seen"] = time.time()


def attach(scr: dict):
    """A live-screen WebSocket connected to this screen."""
    with _LOCK:
        scr["pages"] = int(scr.get("pages") or 0) + 1
        scr["seen"] = time.time()


def detach(scr: dict):
    """That WebSocket ended."""
    with _LOCK:
        scr["pages"] = max(0, int(scr.get("pages") or 0) - 1)
        scr["seen"] = time.time()


def page_idle(scr: dict, now: float | None = None) -> float:
    """Seconds since a page last showed this screen is open: 0 while a live-screen WebSocket is connected. A screen
    nobody has looked at yet counts from when it opened."""
    if int(scr.get("pages") or 0) > 0:
        return 0.0
    now = time.time() if now is None else now
    return max(0.0, now - max(float(scr.get("seen") or 0), float(scr.get("t0") or now)))


def counts() -> dict:
    """The live screens open now, for /healthz: recording screens (recordings, replays, a company created by hand) and
    run screens, with their limits."""
    with _LOCK:
        kinds = [s.get("kind") for s in SCREENS.values()]
    return {"recording": sum(1 for k in kinds if k != "run"), "run": sum(1 for k in kinds if k == "run"),
            "max_recording": MAX_SCREENS, "max_run": MAX_RUN_SCREENS}


def count_zombies(proc: Path = Path("/proc")) -> int:
    """Finished processes nobody collected (state Z in /proc/<pid>/stat), for /healthz. In the container they pile up
    when the Studio is process 1 and no init collects them (193 after 90 minutes on 2-Jan-2027; docker-compose.yml
    has init: true since). 0 where there is no /proc (Windows, a local Studio)."""
    n = 0
    try:
        if not proc.is_dir():
            return 0
        pids = [p for p in proc.iterdir() if p.name.isdigit()]
    except OSError:
        return 0
    for p in pids:
        try:
            st = (p / "stat").read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue                        # the process ended meanwhile
        # "<pid> (<name>) <state> ...": the name may hold spaces and brackets, so read after the last ")"
        if st[st.rfind(")") + 1:].split()[:1] == ["Z"]:
            n += 1
    return n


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
            if scr.get("kind") == "run":         # a test run: its browser fills the whole screen
                _xdo(scr, "windowsize", wid, str(RUN_W), str(RUN_H))
                _xdo(scr, "windowmove", wid, "0", "0")
            elif "Playwright Inspector" in name:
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
