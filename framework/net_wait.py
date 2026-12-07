"""
API ka jawab aane tak ruko -- fixed sleep ki jagah.

MargBooks har search par server ko call karta hai. Ab tak hum "2 second ruko"
jaisa andaza laga rahe the. Wo do tarah se galat hai:
  - internet dheema ho to 2 second kam pad jate hain -> jhootha FAIL
  - jawab 200ms me aa jaye to 1.8 second bekaar jaate hain -> suite dheemi

Ab hum chalti hui request ginte hain aur zero hone ka intezaar karte hain.
"""
from __future__ import annotations

import time

TRACK_JS = r"""
(() => {
  if (window.__mbNet) return;
  window.__mbNet = {inflight: 0, last: Date.now(), total: 0};

  const done = () => { window.__mbNet.inflight = Math.max(0, window.__mbNet.inflight - 1);
                       window.__mbNet.last = Date.now(); };
  const start = () => { window.__mbNet.inflight++; window.__mbNet.total++;
                        window.__mbNet.last = Date.now(); };

  const of = window.fetch;
  window.fetch = function (...a) {
    start();
    return of.apply(this, a).finally(done);
  };

  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (...a) {
    this.addEventListener('loadstart', start);
    this.addEventListener('loadend', done);
    return open.apply(this, a);
  };
  // when the page last changed (elements added / removed, text changed): "the app is still drawing"
  window.__mbNet.dom = Date.now();
  const watchDom = () => {
    try {
      // ui: a counter of changes outside the top bar (its network speed and clock change every second), used to
      // tell whether the screen changed since the last screenshot
      window.__mbNet.ui = 0;
      const top = n => { const e = n && (n.nodeType === 1 ? n : n.parentElement);
        return !!(e && e.closest && e.closest('header, nav, .navbar, .header, app-header, [class*="topbar"], [class*="header-"]')); };
      const ticker = n => { const e = n && (n.nodeType === 1 ? n : n.parentElement);
        const t = ((e && e.textContent) || '').trim();
        return t.length < 24 && /\d\s*[KMG]?b\/s|\b\d{1,2}:\d{2}\b/i.test(t); };
      new MutationObserver(recs => {
        if (recs.some(r => !top(r.target) && !ticker(r.target))) { window.__mbNet.ui++; window.__mbNet.dom = Date.now(); }
      }).observe(document.documentElement, {childList: true, subtree: true, characterData: true});
    } catch (e) {}
  };
  if (document.documentElement) watchDom(); else document.addEventListener('DOMContentLoaded', watchDom);
})();
"""

# Resolves in the page (one call, no polling from Python) when the app is idle: no request running and none
# finished for `net` ms, the page unchanged for `dom` ms, no loader on screen - and at least `min` ms passed.
# Gives up at `max` ms (the caller's full wait), so it never waits longer than the fixed wait it replaces.
IDLE_JS = r"""(a) => new Promise(res => {
  const t0 = Date.now();
  const spin = () => a.sels.some(s => { try { return [...document.querySelectorAll(s)].some(e => {
      const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
    } catch (e) { return false; } });
  const tick = () => {
    const n = window.__mbNet || {inflight: 0, last: 0, dom: 0}, now = Date.now();
    const idle = !n.inflight && now - (n.last || 0) >= a.net && now - (n.dom || 0) >= a.dom && !spin();
    if ((idle && now - t0 >= a.min) || now - t0 >= a.max) { res({idle: idle, waited: now - t0}); return; }
    setTimeout(tick, 50);
  };
  tick();
})"""


def wait_idle(page, max_ms: int, min_ms: int = 400, net_quiet_ms: int = 400, dom_quiet_ms: int = 300) -> dict:
    """Wait until the app is idle (see IDLE_JS), at least min_ms and at most max_ms. {'idle', 'waited'}.
    If the page navigates while waiting (the check is lost with the old page), the rest of the time is waited for
    the new page to go quiet, so this never ends early because of an error."""
    from framework.page_ready import SPINNER_SEL
    t0 = time.time()
    try:
        r = page.evaluate(IDLE_JS, {"max": int(max_ms), "min": int(min(min_ms, max_ms)), "net": net_quiet_ms,
                                    "dom": dom_quiet_ms, "sels": list(SPINNER_SEL)})
        return {"idle": bool(r.get("idle")), "waited": int(r.get("waited", 0))}
    except Exception:  # noqa: BLE001  (navigation, closed popup window)
        left = int(max_ms - (time.time() - t0) * 1000)
        if left > 50:
            wait_quiet(page, net_quiet_ms, left, min_wait_ms=min(left, 300))
        return {"idle": False, "waited": int((time.time() - t0) * 1000)}


def arm(context):
    """Har page pe request counter laga do."""
    context.add_init_script(TRACK_JS)


def state(page) -> dict:
    try:
        return page.evaluate("() => window.__mbNet || {inflight:0,last:0,total:0}")
    except Exception:  # noqa: BLE001
        return {"inflight": 0, "last": 0, "total": 0}


def wait_quiet(page, quiet_ms: int = 500, timeout_ms: int = 15000,
               min_wait_ms: int = 150) -> dict:
    """
    Ruko jab tak koi API chal rahi ho, phir thoda aur (quiet_ms) taaki Angular
    grid dobara render kar le.

    Wapas deta hai: {'waited': ms, 'requests': kitni calls hui, 'timeout': bool}
    """
    t0 = time.time()
    page.wait_for_timeout(min_wait_ms)      # request shuru hone ka mauka do
    start_total = state(page).get("total", 0)

    while (time.time() - t0) * 1000 < timeout_ms:
        st = state(page)
        if st.get("inflight", 0) == 0:
            # aakhri jawab ko quiet_ms hue?
            try:
                idle = page.evaluate(
                    "() => Date.now() - (window.__mbNet ? window.__mbNet.last : 0)")
            except Exception:  # noqa: BLE001
                idle = quiet_ms
            if idle >= quiet_ms:
                return {"waited": int((time.time() - t0) * 1000),
                        "requests": st.get("total", 0) - start_total,
                        "timeout": False}
        page.wait_for_timeout(120)

    return {"waited": int((time.time() - t0) * 1000),
            "requests": state(page).get("total", 0) - start_total,
            "timeout": True}
