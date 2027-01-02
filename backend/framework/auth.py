"""
MargBooks auto-login -- TEEN step hain (ye asli flow hai, dump se confirm kiya):

  Screen 1  accounts.margbooks.com  -> Mobile/Email ID  -> SIGN IN
  Screen 2  Password                -> CONTINUE
  Screen 3  Organisation List       -> company pe CLICK   <-- ye step miss ho raha tha
  Screen 4  books<N>.margbooks.com/dashboard -- ab app asli me khulta hai

Screen 3 kiye bina koi bhi page khaali grey aata hai.
"""
from __future__ import annotations

import threading
import os
import time as _time
from contextlib import contextmanager

from playwright.sync_api import Page

from config.settings import settings
from framework import safety
from framework.browser import launch
from framework.base_page import BasePage

# Header pe ye text tab hi aata hai jab company chun li gayi ho -- yahi asli
# "app ready" ka pakka signal hai.
READY_MARKER = "Books From"

# Organisation List ka apna URL hai -- text dhoondhne se kahin zyada pakka.
# Pehle sirf "Organisation List" text dekhta tha, aur page dheere load hone par
# robot "anjaan screen" keh kar ruk jata tha.
ORG_URL_MARK = "user-company"
ORG_TEXTS = ("Organisation List", "Organisation Name")


class LoginBlocked(RuntimeError):
    pass


class LoginStopped(LoginBlocked):
    """The run was stopped by the user while it was signing in."""


# A time limit (and a stop signal) for one sign-in. Every wait inside login() asks _budget_ms() first, so a hanging
# MargBooks (hand-off page, Organisation List) ends the sign-in within the limit instead of adding up its many
# 60 s waits (a run was seen holding the shared login for 14 minutes). Thread-local: only the thread that called
# login() under time_limit() is limited; app_ready() elsewhere keeps its own timeout.
_limit = threading.local()


@contextmanager
def time_limit(seconds: float, stop=None):
    """Limit the login() calls in this block to `seconds` in all; `stop` (a threading.Event) ends them early."""
    old = getattr(_limit, "v", None)
    _limit.v = (_time.time() + float(seconds), float(seconds), stop)
    try:
        yield
    finally:
        _limit.v = old


def _budget_ms(want: int) -> int:
    """`want` ms, cut to what is left of the sign-in time limit. Raises when the limit is over or Stop was pressed."""
    v = getattr(_limit, "v", None)
    if not v:
        return want
    deadline, secs, stop = v
    if stop is not None and stop.is_set():
        raise LoginStopped("Stopped by the user while signing in.")
    left = int((deadline - _time.time()) * 1000)
    if left <= 0:
        raise LoginBlocked(f"Sign-in did not finish within {int(secs)} s (MargBooks did not open the company).")
    return max(1, min(int(want), left))


def _pause(page: Page, ms: int) -> None:
    page.wait_for_timeout(_budget_ms(ms))


def on_org_page(page: Page) -> bool:
    """Abhi Organisation List pe hain?"""
    if ORG_URL_MARK in (page.url or "").lower():
        return True
    try:
        body = page.inner_text("body") or ""
    except Exception:  # noqa: BLE001
        return False
    return any(t.lower() in body.lower() for t in ORG_TEXTS)


def wait_for_next_screen(page: Page, timeout_ms: int = 30000) -> str:
    """
    Password ke baad kya aaya, iska intezaar karo -- 'app' ya 'org' ya 'unknown'.

    Pehle main ek fixed wait ke baad turant faisla kar leta tha. Page dheere
    load ho to robot 'anjaan screen' keh kar ruk jata tha, jabki wo Organisation
    List par hi khada hota tha. Ab poll karte hain.
    """
    import time as _t
    deadline = _t.time() + timeout_ms / 1000
    while _t.time() < deadline:
        if app_ready(page, 1200):
            return "app"
        if on_org_page(page):
            # list ki rows aane do
            try:
                page.wait_for_selector("tr, [role='row']", timeout=6000)
            except Exception:  # noqa: BLE001
                pass
            return "org"
        _pause(page, 700)
    return "unknown"


class _HostWatch:
    """MargBooks servers that did not answer during the sign-in (a request still open after `slow_s`, or one
    that failed to connect). The app hides this behind a loader or a page that never moves on; the QA should
    read "gateway4.margbooks.com did not answer" instead of a click timeout."""

    BAD = ("ERR_CONNECTION", "ERR_TIMED_OUT", "ERR_NAME_NOT_RESOLVED", "ERR_ADDRESS_UNREACHABLE", "ERR_NETWORK")

    def __init__(self, page: Page):
        self.open: dict[int, tuple[str, float]] = {}
        self.failed: set[str] = set()
        self.answered: set[str] = set()      # hosts that answered at least once: reachable (long polls stay open)
        self.nav: list[str] = []             # hosts the main page was sent to, in order
        self.nav_urls: list[str] = []
        try:
            page.on("request", self._start)
            page.on("requestfinished", self._end)
            page.on("requestfailed", self._fail)
        except Exception:  # noqa: BLE001
            pass

    @staticmethod
    def _host(req) -> str:
        from urllib.parse import urlsplit
        from framework.app_hosts import is_app_host
        h = urlsplit(req.url).netloc.lower()
        return h if (h.endswith("margbooks.com") or is_app_host(h)) else ""   # any host of the environment

    def _start(self, req):
        h = self._host(req)
        if h:
            self.open[id(req)] = (h, _time.time())
            try:
                if req.is_navigation_request() and req.frame == req.frame.page.main_frame:
                    self.nav.append(h)          # where MargBooks sends the page, known before that page answers
                    self.nav_urls.append(req.url)   # kept in memory only: a hand-off URL carries the sign-in
            except Exception:  # noqa: BLE001
                pass

    def _end(self, req):
        self.open.pop(id(req), None)
        h = self._host(req)
        if h:
            self.answered.add(h)

    def _fail(self, req):
        self.open.pop(id(req), None)
        h, why = self._host(req), str(req.failure or "")
        if h and any(b in why for b in self.BAD):
            self.failed.add(h)

    def stuck(self, slow_s: float = 10) -> list[str]:
        now = _time.time()
        slow = {h for h, t in self.open.values() if now - t >= slow_s and h not in self.answered}
        return sorted((self.failed - self.answered) | slow)

    def forget(self, host: str) -> None:
        """A server the sign-in left on purpose (opened on the App URL instead): its open requests do not count."""
        self.open = {k: v for k, v in self.open.items() if v[0] != host}
        self.failed.discard(host)

    def waiting(self, after_s: float = 5) -> str:
        """What the sign-in waits for now: MargBooks servers with a request open for more than after_s."""
        now, by = _time.time(), {}
        for h, t in self.open.values():
            if now - t >= after_s:
                by[h] = max(by.get(h, 0), now - t)
        return ", ".join(f"{h} (no answer for {int(s)} s)" for h, s in sorted(by.items(), key=lambda x: -x[1])[:3])

    def words(self) -> str:
        hs = self.stuck()
        return ("MargBooks server(s) not answering: " + ", ".join(hs)
                + " (network: this machine cannot reach them; not the test or the app)") if hs else ""


def _safe_url(url: str) -> str:
    """The URL without its query string: the app's hand-off URL (login?c=...) carries the user's
    credentials Base64-encoded, and error messages end up in logs and on screen."""
    return str(url).split("?", 1)[0] + ("?..." if "?" in str(url) else "")


def _settle(page: Page, timeout_ms: int = 15000) -> None:
    """Wait for the network to go quiet, but do not fail when it never does.

    The live app (books6) keeps polling in the background, so "networkidle" sometimes never comes and the
    login died with a TimeoutError although it had worked. What decides success is checked right after
    (app_ready / the Organisation List), so a quiet network is only a nicety here."""
    timeout_ms = _budget_ms(timeout_ms)
    try:
        page.wait_for_load_state("networkidle", timeout=timeout_ms)
    except Exception:  # noqa: BLE001
        page.wait_for_load_state("domcontentloaded", timeout=_budget_ms(30000))


def _next_login_screen(bp: BasePage, timeout_ms: int) -> None:
    """After the user id: wait until the password box or an OTP screen shows (at most timeout_ms)."""
    end = _time.time() + _budget_ms(timeout_ms) / 1000
    _pause(bp.page, 600)
    while _time.time() < end:
        if bp.is_visible("login.password", timeout_ms=400):
            return
        try:
            if "OTP" in (bp.page.inner_text("body") or ""):
                return
        except Exception:  # noqa: BLE001  (the page is changing)
            pass
        _pause(bp.page, 300)


def _left_password(page: Page, before: str, timeout_ms: int, check=None) -> None:
    """After CONTINUE: wait until the page leaves the password screen (new address, the app, or the Organisation
    List), then a short settle. A wrong password stays: then this ends after timeout_ms, as the fixed wait did."""
    end = _time.time() + _budget_ms(timeout_ms) / 1000
    _pause(page, 500)
    while _time.time() < end:
        if check:
            check()                       # raises at once when MargBooks sends the page to another server
        if (page.url or "") != before or app_ready(page, 300) or on_org_page(page):
            break
        _pause(page, 300)
    if check:
        check()
    _settle(page, 3000)


def app_ready(page: Page, timeout_ms: int = 20000) -> bool:
    """Company chuni ja chuki hai aur app poora load ho gaya hai?"""
    timeout_ms = _budget_ms(timeout_ms)
    try:
        page.get_by_text(READY_MARKER, exact=False).first.wait_for(
            state="visible", timeout=timeout_ms)
        return True
    except Exception:  # noqa: BLE001
        return False


def _arm_safety(page):
    """
    Organisation List pe har khatarnaak click rok do. Chaar layer:
      1. Har confirm/alert popup -> Cancel
      2. Delete/edit icons -> pointer-events: none
      3. Capture-phase listener -> table ke andar kisi bhi button/icon pe
         click ho to usko wahin nigal jao (page tak pahunchne hi mat do)
      4. Action column ke saare cells -> pointer-events: none
    """
    try:
        page.evaluate("""
          () => {
            if (window.__qaGuard) return;
            window.__qaGuard = true;

            // 3. sabse zaroori: koi bhi button/icon click capture phase me hi block
            document.addEventListener('click', (e) => {
              const t = e.target;
              if (!t || !t.closest) return;
              if (t.closest('[class*="del"], [class*="trash"], [id*="delete"], [id*="Griddelete"]')) {
                e.stopImmediatePropagation();
                e.preventDefault();
                console.warn('[QA GUARD] button click blocked');
              }
            }, true);

            const kill = () => {
              document.querySelectorAll(
                '[class*="del"], [class*="trash"], [id*="delete"], [id*="Griddelete"], button.mksBtn'
              ).forEach(el => { el.style.pointerEvents = 'none'; });
              // 4. har row ka AAKHRI cell (Action column) bhi band
              document.querySelectorAll('tr').forEach(tr => {
                const tds = tr.querySelectorAll('td');
                if (tds.length > 1) tds[tds.length - 1].style.pointerEvents = 'none';
              });
            };
            kill();
            new MutationObserver(kill).observe(document.body, {childList: true, subtree: true});
          }
        """)
    except Exception:  # noqa: BLE001
        pass


def _org_rows(page) -> list[str]:
    """Organisation List ke naam. Table-based aur div-based dono grid handle karta hai."""
    for sel in ("tr td:first-child", "tr th:first-child",
                '[role="row"] [role="cell"]:first-child',
                ".ag-row .ag-cell:first-child", "tbody tr > *:first-child"):
        try:
            vals = [t.strip() for t in page.locator(sel).all_inner_texts() if t.strip()]
            if vals:
                return vals
        except Exception:  # noqa: BLE001
            continue
    return []


def _dump_org_page(page):
    """Fail hone pe org page ka dhaancha file me likh do -- taki structure dikhe."""
    try:
        info = page.evaluate("""
          () => {
            const rows = [...document.querySelectorAll('tr, [role="row"], .ag-row')]
              .slice(0, 50)
              .map(r => [...r.children].slice(0,4).map(c => (c.innerText||'').trim()).join(' | '));
            const inputs = [...document.querySelectorAll('input,button')]
              .slice(0, 40)
              .map(e => `<${e.tagName.toLowerCase()}> id=${e.id} ph=${e.getAttribute('placeholder')||''} text=${(e.innerText||'').trim().slice(0,30)}`);
            return `URL: ${location.href}\n\n--- ROWS (${rows.length}) ---\n` +
                   rows.join('\n') + `\n\n--- CONTROLS ---\n` + inputs.join('\n');
          }
        """)
        (settings.ARTIFACTS / "org_list.txt").write_text(info, encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass


def _org_opened(bp: BasePage, ms: int) -> bool:
    """Did the click open the company? On a busy MargBooks the click works but the app takes longer than `ms` to
    load: once the page is no longer the Organisation List, give it up to a minute (like the hand-off page)."""
    page = bp.page
    if app_ready(page, ms):
        return True
    try:
        on_list = bp.page_has_text("Organisation List") or bp.page_has_text("Organisation Name")
    except Exception:  # noqa: BLE001  (page navigating)
        on_list = False
    return (not on_list) and app_ready(page, 60000)


def _pick_organisation(bp: BasePage, verbose: bool) -> bool:
    """
    Organisation List se company chuno.

    SAFETY:
      - Search box me kuch TYPE nahi karte (filter list khali kar deta tha).
      - Poori <tr> row pe kabhi click nahi karte.
      - Sirf pehle column ke cell pe click, aur wo bhi naam match hone par.
      - Click se pehle _arm_safety har button ko bekaar kar chuka hota hai.
    """
    page = bp.page
    company = settings.COMPANY.strip()
    if not company:
        raise LoginBlocked("Organisation List aa gayi par .env me MARGBOOKS_COMPANY khali hai.")

    _arm_safety(page)
    # rows render hone do -- turant padhne se list khali milti thi
    for _ in range(10):
        if _org_rows(page):
            break
        _pause(page, 700)
    _pause(page, 500)

    names = _org_rows(page)
    if verbose:
        print(f"  [login] list me {len(names)} organisations mile")
        print(f"  [login] dhoondh rahe hain: {company}")

    target = company.strip().lower()

    def matches(n: str) -> bool:
        a = n.strip().lower()
        return a == target or a.replace(" ", "") == target.replace(" ", "")

    cells = page.locator("tr td:first-child")
    for i in range(min(cells.count(), 60)):
        cell = cells.nth(i)
        try:
            txt = cell.inner_text()
            if not matches(txt):
                continue
            if verbose:
                print(f"  [login] row {i} match -> click (Organisation Name cell)")
            cell.scroll_into_view_if_needed()

            # (a) seedha cell pe click
            safety.guarded_click(cell, "org.name_cell", timeout=5000)
            _pause(page, 3500)
            if _org_opened(bp, 12000):
                return True

            # (b) double click -- kai ERP grids me row double-click se khulti hai
            if verbose:
                print("      single click se nahi khula, double click try...")
            safety.assert_safe(cell, "org.dblclick")
            safety.audit_click(cell, "org.dblclick")
            cell.dblclick(timeout=4000)
            _pause(page, 3500)
            if _org_opened(bp, 12000):
                return True

            # (c) row ka apna click handler seedha JS se chalao.
            #     Ye coordinates use nahi karta, isliye delete button chhoo hi
            #     nahi sakta -- sirf <tr> element ka handler fire hota hai.
            if verbose:
                print("      double click se bhi nahi, row handler JS se fire kar rahe hain...")
            cell.evaluate("""
              c => {
                const tr = c.closest('tr') || c.parentElement;
                const ev = new MouseEvent('click', {bubbles: true, cancelable: true, view: window});
                tr.dispatchEvent(ev);
                c.dispatchEvent(ev);
              }
            """)
            _pause(page, 4000)
            if _org_opened(bp, 12000):
                return True

            # (d) cell ke andar koi link/span ho to uspe
            try:
                inner = cell.locator("a, span, div").first
                safety.guarded_click(inner, "org.name_inner", timeout=3000)
                _pause(page, 3500)
                if _org_opened(bp, 12000):
                    return True
            except Exception:  # noqa: BLE001
                pass

            if verbose:
                print(f"      row {i}: chaar tareeke fail. URL abhi: {_safe_url(page.url)}")
                bp.screenshot(f"org_click_try_{i}")
        except Exception:  # noqa: BLE001
            # the cell went away mid-try: usually the company started to open (the list was replaced)
            if _org_opened(bp, 5000):
                return True
            continue

    # --- fallback: kisi bhi element pe jiska text bilkul company name ho ---
    if verbose:
        print("  [login] table me nahi mila, text se dhoondh rahe hain...")
    try:
        loc = page.get_by_text(company, exact=True)
        for i in range(min(loc.count(), 10)):
            el = loc.nth(i)
            try:
                # button/icon ke andar ho to chhod do
                bad = el.evaluate("e => !!e.closest('button, [class*=\"mksBtn\"], [class*=\"del\"]')")
                if bad:
                    continue
                el.scroll_into_view_if_needed()
                safety.guarded_click(el, "org.by_text", timeout=4000)
                _pause(page, 4000)
                if app_ready(page):
                    return True
            except Exception:  # noqa: BLE001
                continue
    except Exception:  # noqa: BLE001
        pass

    # a slow MargBooks may still be opening the company after the last try
    if app_ready(page, 20000):
        return True
    # failure -> diagnosis ke liye poora page dump kar do
    bp.screenshot("login_org_pick_failed")
    _dump_org_page(page)
    raise LoginBlocked(
        f"'{company}' Organisation List me nahi mila (ya click kaam nahi kiya).\n"
        f"List me ye {len(names)} naam dikhe:\n  " + "\n  ".join(names[:30]) +
        f"\n\nIn me se EXACT naam .env ke MARGBOOKS_COMPANY me daalo.\n"
        f"Dekho: artifacts/login_org_pick_failed.png aur artifacts/org_list.txt"
    )


class WrongAppHost(LoginBlocked):
    """MargBooks opened the login on another books server than the environment's App URL. Tests run only on the
    App URL (decided with the user, 2026-12-07): the run stops with this message, it never moves elsewhere."""


class _SentElsewhere(Exception):
    """MargBooks is sending the page to another books server than the App URL (inside the sign-in only)."""

    def __init__(self, url: str, host: str):
        super().__init__(host)
        self.url, self.host = url, host


def on_app_url(url: str) -> str:
    """The same address on the App URL's server (scheme and host of settings.BASE_URL, path and query kept)."""
    from urllib.parse import urlsplit, urlunsplit
    u, a = urlsplit(url), urlsplit(settings.BASE_URL)
    return urlunsplit((a.scheme or u.scheme, a.netloc, u.path, u.query, u.fragment))


def strict_app_host() -> bool:
    """OFF by default since 31-Dec-2026 (user decision): MargBooks is load-balanced and sends a login to many servers,
    and pre-production hands off from accounts.premargbooks.com to premargbooks.com; the run follows MargBooks to
    whatever server it opens (sync_app_host makes that the BASE_URL). STUDIO_STRICT_APP_HOST=1 brings back the old
    rule: stay on the App URL and stop on any other MargBooks server."""
    return os.environ.get("STUDIO_STRICT_APP_HOST", "0").strip().lower() in ("1", "true", "yes", "on")


def check_app_host(page: Page) -> None:
    """Raise WrongAppHost when the page is on a MargBooks app server other than the App URL. The sign-in pages
    (accounts..., the login host) and non-MargBooks pages are not app servers and pass."""
    from urllib.parse import urlparse
    check_host(urlparse(page.url or "").netloc)


def check_host(here: str) -> None:
    """check_app_host for a host name (also used for the server MargBooks is sending the page to)."""
    if not strict_app_host():
        return
    from urllib.parse import urlparse
    here = str(here or "").lower()
    want = urlparse(settings.BASE_URL or "").netloc.lower()
    login_host = urlparse(settings.LOGIN_URL or "").netloc.lower()
    if not here or not want or here == want or not here.endswith("margbooks.com"):
        return
    if here == login_host or here.startswith("accounts") or here in ("margbooks.com", "www.margbooks.com"):
        return
    raise WrongAppHost(
        f"MargBooks opened this login on {here}, not on {want} (the App URL of this environment). "
        f"Tests run only on the App URL, so the run stops here and nothing ran on {here}. "
        f"Fix: use a MargBooks login whose companies are on {want}, or (admin) set the environment's App URL "
        f"to https://{here} in Settings.")


def sync_app_host(page: Page, verbose: bool = False) -> str | None:
    """
    Login ke baad app jis host pe khuli hai, wahi BASE_URL bana do.

    ASLI BUG: .env me books5 likha tha, par company login ke baad books4 pe
    khulti thi. Session cookie books4 ki hoti hai, isliye jab bhi koi code
    `bp.goto("/dashboard")` karta tha (crawler har page ke baad karta tha) wo
    books5 pe jaata tha -- wahan login nahi hota, aur Sign In page aa jata tha.
    Crawler ko laga "app mar gayi", dobara login kiya, aur wahi chakkar chalta
    raha.

    MargBooks ka host account/company ke hisaab se badalta hai
    (books<N>), isliye .env ke bharose rehna galat hai. Jahan login ne asli me
    pahunchaya, wahi sach hai.

    Wapas: naya BASE_URL, ya None agar kuch badla nahi.
    """
    from urllib.parse import urlparse
    check_app_host(page)                   # strict (the default): another server stops the run, no switching
    u = urlparse(page.url or "")
    if u.scheme not in ("http", "https") or not u.netloc:
        return None
    # login domain ko app ka domain na maan lo
    if u.netloc == urlparse(settings.LOGIN_URL).netloc:
        return None
    origin = f"{u.scheme}://{u.netloc}"
    old = settings.BASE_URL
    if origin.rstrip("/") == (old or "").rstrip("/"):
        return None
    # class aur instance dono par -- warna instance ki purani value dhak leti hai
    type(settings).BASE_URL = origin
    settings.BASE_URL = origin
    from framework import logbook
    logbook.write("execution", "app_host_fixed", "warn", was=old, now=origin)
    if verbose:
        print(f"  [login] app host alag nikla: {old} -> {origin} "
              f"(.env ki value galat thi, asli wala use ho raha hai)")
    return origin


def on_dialog(d):
    """Dialog handling: delete/remove wale popup CANCEL, baaki ACCEPT.
    (Pehle sab cancel karte the -- usse "company kholein?" wala confirm bhi cancel ho jata tha aur login aage nahi
    badhta tha.)"""
    msg = (d.message or "").lower()
    danger = any(w in msg for w in ("delete", "remove", "permanently", "hata", "mita"))
    print(f"  [dialog] {'CANCEL' if danger else 'OK'}: {d.message[:90]}")
    d.dismiss() if danger else d.accept()


def new_tab(context, url: str, timeout_ms: int = 30000) -> BasePage | None:
    """A new tab of the SAME signed-in browser (cookies and local storage are shared: no second login), opened
    AFTER the old tab was closed. Gives each test of a run its own video while the run signs in once.

    MargBooks allows one tab at a time: a tab writes 'app-tab-lock' every few seconds and a new tab that finds it
    shows "MargBooks is open in another tab/window". The closed tab cannot remove it, so the new tab removes it
    before the app starts (there is no other tab: the old one is closed). None when the app does not come up
    (the caller signs in again)."""
    page = context.new_page()
    try:
        page.add_init_script("try { localStorage.removeItem('app-tab-lock') } catch (e) {}")
        page.on("dialog", on_dialog)
        page.goto(url if url.startswith("http") else settings.BASE_URL, wait_until="domcontentloaded",
                  timeout=timeout_ms)
        if app_ready(page, timeout_ms):
            return BasePage(page)
    except Exception:  # noqa: BLE001
        pass
    try:
        page.close()
    except Exception:  # noqa: BLE001
        pass
    return None


def login(page: Page, verbose: bool = False, try_saved: bool = False, log=None) -> BasePage:
    """log: a callback for the run log the QA sees (plain words; never a password or the hand-off URL)."""
    bp = BasePage(page)
    watch = _HostWatch(page)

    def note(m: str) -> None:
        if log:
            try:
                log(m)
            except Exception:  # noqa: BLE001
                pass

    # a line every 10 s while the sign-in waits, so the QA never looks at a silent box
    beat_stop = threading.Event()

    def beat():
        t0 = _time.time()
        while not beat_stop.wait(10):
            w = watch.waiting()
            note(f"Still signing in ({int(_time.time() - t0)} s)" + (f": waiting for {w}" if w else ""))

    threading.Thread(target=beat, daemon=True, name="login-beat").start()
    try:
        return _login_steps(page, bp, verbose, try_saved, watch, note, beat_stop)
    finally:
        beat_stop.set()


def _login_steps(page, bp, verbose, try_saved, watch, note, beat_stop):
    def say(m):
        if verbose:
            print(f"  [login] {m}")

    def blocked(msg: str) -> LoginBlocked:
        w = watch.words()
        if w:
            note(w)
        return LoginBlocked((w + chr(10) + msg) if w else msg)

    # Window screen me fit hai? Nahi to theek karo. Ye har flow me hota hai
    # kyunki har flow login se guzarta hai.
    try:
        from framework.browser import fit_window
        fit_window(page, verbose=True)     # hamesha dikhao, artifacts/window.txt me bhi
    except Exception:  # noqa: BLE001
        pass
    page.on("dialog", on_dialog)
    try:
        from framework import cr_api
        cr_api.watch(page)                 # the headers a quick Control Room save copies (framework/cr_api)
    except Exception:  # noqa: BLE001
        pass

    # optional saved session (the Studio's per-login one: framework/session_store.py)
    if settings.USE_SAVED_SESSION or try_saved:
        try:
            bp.goto(f"{settings.BASE_URL}/dashboard")
            _pause(page, 2500)
            ok = app_ready(page, 6000)
        except Exception:  # noqa: BLE001
            ok = False
        if ok:
            say("saved session chal gaya")
            note("Signed in with the saved sign-in of this login")
            sync_app_host(page, verbose=verbose)
            page._mb_reused_session = True
            return bp
        if try_saved:
            # not signed in any more: start clean, so nothing of the old session reaches the normal sign-in
            say("saved session did not open the app: signing in normally")
            try:
                page.context.clear_cookies()
                page.evaluate("() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} }")
            except Exception:  # noqa: BLE001
                pass

    # --- 1. Mobile / Email ---
    say(f"opening {settings.LOGIN_URL}")
    note("Opening the MargBooks sign-in page")
    bp.goto(settings.LOGIN_URL)
    # the login box is what we need, not a quiet network: MargBooks keeps polling, so "networkidle" waited its
    # full 15 s on every sign-in (every Record, Replay and Run)
    if not bp.is_visible("login.username", timeout_ms=_budget_ms(15000)):
        _settle(page)
    if verbose:
        bp.screenshot("login_1_signin")

    say(f"user = {settings.USER}")
    note("Entering the user id and pressing SIGN IN")
    bp.fill("login.username", settings.USER)
    bp.click("login.submit")
    _next_login_screen(bp, 8000)          # was a fixed 3.5 s: go on as soon as the password (or OTP) screen shows
    if verbose:
        bp.screenshot("login_2_password")

    # --- 2. Password / PIN ---
    if bp.is_visible("login.password", timeout_ms=6000):
        secret = settings.PIN or settings.PASSWORD
        if not secret:
            raise LoginBlocked("Password screen aa gayi par .env me PASS/PIN nahi hai")
        say("password bhar rahe hain -> CONTINUE")
        note("Entering the password and pressing CONTINUE")
        bp.fill("login.password", secret)
        before = page.url
        # no waiting for the next page inside the click: MargBooks sends the page to the account's server, and when
        # that server cannot be reached the click itself hung for 30+ s with nothing to show
        safety.guarded_click(bp.find("login.continue", want="click"), "login.continue", no_wait_after=True)

        def to_other_server():
            for h, u in zip(list(watch.nav), list(watch.nav_urls)):
                try:
                    check_host(h)
                except WrongAppHost:
                    raise _SentElsewhere(u, h)
            check_app_host(page)
        try:
            _left_password(page, before, 15000, to_other_server)   # goes on once the page moved on
        except _SentElsewhere as e:
            # MargBooks spreads logins over its books servers (books1, books4 ...); every one serves the same account
            # and companies (checked live 2026-12-08: the hand-off opened on books6 showed the dashboard and the
            # Organisation List). The test stays on the App URL: the same hand-off is opened there.
            want = on_app_url(e.url)
            from urllib.parse import urlsplit as _us
            note(f"MargBooks sent this login to {e.host}; opening it on {_us(want).netloc} (the App URL) instead")
            watch.forget(e.host)
            watch.nav.clear()
            watch.nav_urls.clear()
            try:
                page.goto(want, wait_until="domcontentloaded", timeout=_budget_ms(60000))
            except Exception:  # noqa: BLE001  (the app goes on loading; the checks below decide)
                pass
            _settle(page, 3000)
            try:
                check_app_host(page)           # the App URL sent it away again: stop with the plain message
                for h in list(watch.nav):
                    check_host(h)
            except WrongAppHost as e2:
                note(str(e2))
                raise
        except WrongAppHost as e:
            note(str(e))
            raise
        if (page.url or "") == before and bp.is_visible("login.password", timeout_ms=500):
            w = watch.words()
            note("MargBooks has not answered CONTINUE yet (still on the password screen)" + (". " + w if w else ""))
        else:
            note("Password accepted; waiting for MargBooks to open the app")
    elif bp.page_has_text("OTP") and not bp.page_has_text("Login With OTP"):
        bp.screenshot("login_otp_blocked")
        raise LoginBlocked(
            "MargBooks OTP maang raha hai -- SMS ka code robot padh nahi sakta.\n"
            "Fix: 'Set My PIN' se PIN banao, phir .env me MARGBOOKS_PIN=xxxx daalo."
        )

    if verbose:
        bp.screenshot("login_3_org_list")   # fail ho to bhi rukega nahi

    # --- 3. Organisation List (ye step pehle miss ho raha tha) ---
    # After sign-in the app passes through its own hand-off page (<app>/login?c=...) before the dashboard.
    # On a slow server it stays there for a while; that is not an unknown screen, so wait for the app.
    if not app_ready(page, 6000) and "/login?c=" in page.url and "accounts." not in page.url:
        note("MargBooks is handing over to the app (this page can take up to a minute on a busy server)")
        app_ready(page, 60000)
        # Busy server (several logins at the same moment): the hand-off page can hang. Loading it again
        # usually finishes the sign-in; seen when 8 Studio runs logged in together.
        for _ in range(2):
            if app_ready(page, 3000) or "/login" not in page.url:
                break
            say("hand-off page hangs -> loading it again")
            note("The hand-off page hangs: loading it again" + (". " + watch.words() if watch.words() else ""))
            try:
                page.reload(wait_until="domcontentloaded", timeout=_budget_ms(60000))
            except Exception:  # noqa: BLE001
                pass
            _settle(page)
            app_ready(page, 60000)
    if not app_ready(page, 6000):
        if bp.page_has_text("Organisation List") or bp.page_has_text("Organisation Name"):
            note("Organisation List: picking the company")
            _pick_organisation(bp, verbose)
        else:
            bp.screenshot("login_unknown_screen")
            raise blocked(
                f"Anjaan screen pe atke hain: {_safe_url(page.url)}\n"
                f"artifacts/login_unknown_screen.png dekho."
            )

    if not app_ready(page):
        bp.screenshot("login_not_ready")
        raise blocked(
            f"Company chun li par app load nahi hua ('{READY_MARKER}' nahi mila).\n"
            f"URL: {_safe_url(page.url)} -- artifacts/login_not_ready.png dekho."
        )

    # Asli host pakdo -- is se PEHLE koi bhi bp.goto("/...") galat host pe jayega
    sync_app_host(page, verbose=True)

    if verbose:
        bp.screenshot("login_4_ready")
        say(f"READY -> {_safe_url(page.url)}")

    if settings.USE_SAVED_SESSION:
        page.context.storage_state(path=str(settings.STORAGE_STATE))
    return bp


def check():
    """python -m framework.auth --check"""
    from playwright.sync_api import sync_playwright

    settings.validate()
    settings.init_run("login check")
    print(f"\nLogin URL : {settings.LOGIN_URL}")
    print(f"App URL   : {settings.BASE_URL}")
    print(f"User      : {settings.USER}")
    print(f"Company   : {settings.COMPANY or '(KHALI -- ye zaroori hai!)'}\n")

    with sync_playwright() as pw:
        browser, ctx = launch(pw)
        page = ctx.new_page()
        try:
            login(page, verbose=True)
            print(f"\n*** LOGIN + COMPANY SELECT SUCCESS ***\n{_safe_url(page.url)}")
        except Exception as e:
            print(f"\n*** FAIL ***\n{e}")
        finally:
            page.wait_for_timeout(3000)
            print(f"\nScreenshots: {settings.ARTIFACTS}")
            browser.close()


if __name__ == "__main__":
    check()
