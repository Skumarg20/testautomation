"""Where a run's time goes: sign in, opening the company, Control Room settings, the test's own sleeps, screenshots,
saving the trace, and the steps themselves (the rest).

    with timing.phase("settings"):
        ...

Phases nest: time spent in an inner phase counts only to the inner one (a quick save opens the company again:
that part is "company", the save itself "settings"), so the parts add up to the whole. One run per process
(the server's worker) or per thread (local): the totals are kept per thread.
"""
from __future__ import annotations

import threading
import time
from contextlib import contextmanager

PHASES = ("sign_in", "company", "settings", "sleep", "evidence", "trace_video")
LABELS = {"sign_in": "sign in", "company": "opening the company", "settings": "Control Room settings",
          "sleep": "sleep steps", "evidence": "screenshots", "trace_video": "saving trace and video",
          "steps": "steps (clicks, typing, checks, waiting for the app)"}
_local = threading.local()


def _st():
    if not hasattr(_local, "tot"):
        _local.tot, _local.stack = {}, []
    return _local


@contextmanager
def phase(key: str):
    st = _st()
    t = time.perf_counter()
    st.stack.append([key, 0.0])
    try:
        yield
    finally:
        _, child = st.stack.pop()
        d = time.perf_counter() - t
        st.tot[key] = st.tot.get(key, 0.0) + max(0.0, d - child)
        if st.stack:
            st.stack[-1][1] += d


def snapshot() -> dict:
    return dict(_st().tot)


def since(snap: dict) -> dict:
    now = _st().tot
    return {k: round(now.get(k, 0.0) - snap.get(k, 0.0), 1) for k in now if now.get(k, 0.0) - snap.get(k, 0.0) >= 0.05}


def split(total: float, parts: dict) -> dict:
    """The phases of one test plus 'steps' = the rest of its time, rounded; total kept as given."""
    out = {k: round(float(v), 1) for k, v in parts.items() if k in PHASES and float(v) >= 0.05}
    out["steps"] = round(max(0.0, float(total) - sum(v for k, v in out.items() if k not in ("sign_in", "trace_video"))), 1)
    out["total"] = round(float(total) + out.get("sign_in", 0.0) + out.get("trace_video", 0.0), 1)
    return out


def line(t: dict) -> str:
    """'224 s: steps 120 s, settings 60 s, ...' biggest first."""
    if not t:
        return ""
    parts = sorted(((k, v) for k, v in t.items() if k != "total" and v >= 0.5), key=lambda x: -x[1])
    return f"{t.get('total', 0):.0f} s: " + ", ".join(f"{LABELS.get(k, k)} {v:.0f} s" for k, v in parts)


def timed(key: str):
    """Decorator form of phase()."""
    import functools

    def deco(fn):
        @functools.wraps(fn)
        def w(*a, **k):
            with phase(key):
                return fn(*a, **k)
        return w
    return deco
