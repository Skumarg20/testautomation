"""
The test companies, one per trade, and the guard that keeps writes inside them.

Every company here was created for testing by this project (2026-11-18) on the user's approval. Saves,
deletes and Control Room changes are allowed ONLY when the header shows one of these companies; the user's
real companies stay read-only even when "Allow writes" is on.
"""
from __future__ import annotations

from framework import timing as _timing
import json
import os
import re
import time
from pathlib import Path

from config.settings import settings

# business type id -> (trade, test company)
TRADES: dict[int, tuple[str, str]] = {
    5: ("chemist", "QA Chemist"),
    13: ("pharma", "QA Pharma Distribution"),
    3: ("billing", "QA Billing General"),
    17: ("grocery", "QA Grocery"),
    8: ("garment", "QA Garment"),
    12: ("mobile", "QA Mobile Trade"),
    19: ("computer", "QA Computer Hardware"),
    2: ("automobile", "QA Automobile"),
}
BY_TRADE = {t: c for t, c in TRADES.values()}
# GST-registered twins (UP, GSTIN given by the user on 2026-11-18): the companies above are GST Unregistered
# (locked), so tax is always 0 there; GST cases run in these.
GST_BY_TRADE = {t: c.replace("QA ", "QA GST ", 1) for t, c in BY_TRADE.items()}
TEST_COMPANIES = set(BY_TRADE.values()) | set(GST_BY_TRADE.values())


# Companies a QA added by typing their name on the Record screen (decided by the owner on 2026-12-08: anyone may add
# one, and tests may then save and delete data in it). Kept next to the Studio database, so the server keeps them
# across deploys and the run worker (its own process) reads the same list.
def extra_file() -> Path:
    if os.environ.get("STUDIO_EXTRA_COMPANIES"):
        return Path(os.environ["STUDIO_EXTRA_COMPANIES"])
    if os.environ.get("STUDIO_DB"):
        return Path(os.environ["STUDIO_DB"]).parent / "extra_companies.json"
    return Path(__file__).resolve().parents[2] / "backend" / "config" / "extra_companies.json"


_extra_cache: dict = {"sig": None, "items": []}
_extra_lock = __import__("threading").Lock()     # two QAs adding at once must not lose one of them


def extra_companies() -> list[dict]:
    """[{name, by, at}] added on the Record screen; [] when none (or the file cannot be read)."""
    f = extra_file()
    try:
        st = f.stat()
    except OSError:
        return []
    sig = (str(f), st.st_mtime_ns, st.st_size)
    if _extra_cache["sig"] != sig:
        try:
            items = json.loads(f.read_text(encoding="utf-8"))
            items = [i for i in items if isinstance(i, dict) and str(i.get("name") or "").strip()]
        except (OSError, ValueError):
            items = []
        _extra_cache.update(sig=sig, items=items)
    return list(_extra_cache["items"])


def all_test_companies() -> set[str]:
    return set(TEST_COMPANIES) | {str(i["name"]).strip() for i in extra_companies()}


def add_extra_company(name: str, by: str = "") -> tuple[str, bool]:
    """Add a company typed by a QA. Returns (the name as kept, True when it is new). A name that differs only in
    upper / lower case or spaces from one in the list is that one (MargBooks matches the exact name)."""
    name = " ".join(str(name or "").split())
    if not 2 <= len(name) <= 80 or re.search(r"[\x00-\x1f<>]", name):
        raise ValueError("Type the company name as MargBooks shows it in the company list (2 to 80 characters).")
    with _extra_lock:
        return _add_locked(name, by)


def _add_locked(name: str, by: str) -> tuple[str, bool]:
    for have in sorted(all_test_companies()):
        if have.lower() == name.lower():
            return have, False
    f = extra_file()
    items = extra_companies() + [{"name": name, "by": by or "", "at": time.strftime("%d-%b-%Y %H:%M")}]
    f.parent.mkdir(parents=True, exist_ok=True)
    tmp = f.with_suffix(".tmp")
    tmp.write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, f)
    return name, True


class NotATestCompany(RuntimeError):
    """A write was about to happen in a company that is not one of the QA test companies."""


def current(page) -> str:
    """Company name shown in the app header ('' when no company is open)."""
    try:
        txt = page.locator("#dropdownMenuLink, #txtheadercompname").first.inner_text(timeout=4000)
    except Exception:  # noqa: BLE001
        return ""
    name = " ".join(str(txt).split())
    m = re.match(r"(.+?)\s*\([^()]*\)\s*Books\b", name)        # "QA Chemist (QACH) Books From ..."
    return (m.group(1) if m else name).strip()


def is_test_company(name: str) -> bool:
    return name.strip() in all_test_companies()


def require_test_company(page, what: str = "write") -> str:
    name = current(page)
    for _ in range(5):                      # the header is briefly empty while a screen loads: look again
        if name:
            break
        page.wait_for_timeout(1500)
        name = current(page)
    if not is_test_company(name):
        raise NotATestCompany(
            f"Refused to {what}: the open company is {name or '(none)'!r}, not a QA test company "
            f"({', '.join(sorted(all_test_companies()))}). Real companies are read-only.")
    return name


def same_company(header: str, listed: str) -> bool:
    """The header names the company the list row shows. The company list adds the row's branch kind after the name
    ("Generak Fhndf Primary" in the list is "Generak Fhndf (GEFH) Books From ..." in the header, books1 24-Dec-2026),
    so one extra last word in the list still is the same company."""
    h, l = " ".join(header.split()), " ".join(listed.split())
    if not h or not l:
        return False
    if h == l:
        return True
    return l.startswith(h + " ") and len(l[len(h):].split()) == 1


class WrongCompanyOpened(RuntimeError):
    """The app opened another company than the one double-clicked (the list moved under the click)."""


class CompanyNotOpened(RuntimeError):
    """The company could not be opened, with the reason in plain words. The message starts with "Company not opened:"
    so the Studio shows it as it is (executor.diagnose), in the Record popup and in run results."""

    def __init__(self, why: str):
        super().__init__("Company not opened: " + why)


_APP_MESSAGE = ".swal2-popup, ngb-modal-window, .modal.show, .toast-message, .toast-body"
NOTHING_HAPPENED_S = 25      # on the list this long after the double-click, no loader, no message: it did not react


def _no_delete_dialog(page) -> None:
    """Safety net on the Organisation List: a "Delete Your Organisation?" window must never stay open. If one shows
    (a stray Delete key opens it for the selected row), press No and stop: nothing is deleted."""
    try:
        dlg = page.get_by_text(re.compile(r"Delete Your Organisation", re.I)).first
        if dlg.is_visible(timeout=300):
            page.get_by_role("button", name=re.compile(r"^\s*No\s*$")).first.click(timeout=5000)
            raise CompanyNotOpened("MargBooks opened its “Delete Your Organisation?” window on the company list. "
                                   "The Studio pressed No, so nothing was deleted, and stopped. Please report this.")
    except CompanyNotOpened:
        raise
    except Exception:  # noqa: BLE001  (no such window)
        pass


def _wait_opened(page, name: str, is_group: bool, limit: float = 120) -> None:
    """After the double-click: wait for the dashboard (a slow server takes up to `limit` s, with its loader showing).
    The app showing a message, or nothing happening at all for NOTHING_HAPPENED_S s, ends it at once with the reason,
    instead of a bare 2-minute timeout (Record 29-Dec-2026: a main company with branches is not opened by
    double-click; the QA saw "element not found" after 120 s)."""
    t0, quiet_since = time.time(), time.time()
    while time.time() - t0 < limit:
        if "/dashboard" in page.url:
            return
        _no_delete_dialog(page)
        try:
            said = [" ".join(t.split()) for t in page.locator(_APP_MESSAGE).all_inner_texts() if t.strip()]
        except Exception:  # noqa: BLE001
            said = []
        if said and "/user-company" in page.url and time.time() - t0 > 2:
            raise CompanyNotOpened(f"MargBooks did not open “{name}” and said: “{said[0][:300]}”.")
        try:
            busy = page.locator("app-loader .cssloader").first.is_visible(timeout=300)
        except Exception:  # noqa: BLE001
            busy = False
        if busy or "/user-company" not in page.url:
            quiet_since = time.time()                     # loading or moving on: give it the full time
        elif time.time() - quiet_since > NOTHING_HAPPENED_S:
            raise CompanyNotOpened(
                f"“{name}” is in the company list, but MargBooks did not open it: after the double-click it stayed "
                f"on the company list for {NOTHING_HAPPENED_S} s without loading or showing a message."
                + (" It is a main company with branches under it (the › arrow on its row), and MargBooks does not "
                   "open such a row by double-click. Choose one of its branches, or tell the Studio team how you "
                   "open it by hand so the Studio does the same." if is_group else " Try again; if it happens again, "
                   "open it by hand in MargBooks to see what the app says."))
        page.wait_for_timeout(500)
    raise CompanyNotOpened(f"MargBooks was still loading “{name}” after {int(limit)} s. The MargBooks server may be "
                           f"slow right now; try again in a few minutes.")


@_timing.timed("company")
def switch(page, name: str, force: bool = False) -> None:
    """Open company `name` from the company list (exact, trimmed match) and check the header.
    force: open it again even when it is the one open (the app then loads its settings afresh from the server).
    If the app opens another company (the list moved under the click: a group's branches showed above it), it is
    opened once more; a second wrong one fails, so a test never goes on in the wrong company."""
    name = BY_TRADE.get(name.strip().lower(), name.strip())
    if same_company(current(page), name) and not force:
        return
    try:
        _open_from_list(page, name)
    except WrongCompanyOpened:
        _open_from_list(page, name)


def _open_from_list(page, name: str) -> None:
    before = current(page)
    page.goto(settings.BASE_URL + "/user-company", wait_until="domcontentloaded")
    cells = page.locator('[role=row] [col-id="compname"]')
    cells.first.wait_for(timeout=90000)
    # the grid fills its first rows: go on once the row count stops changing (at most the 700 ms waited before;
    # scrolling before the rows are there could jump past the company)
    last, t_end = -1, time.time() + 0.7
    while time.time() < t_end:
        n = cells.count()
        if n == last and n > 0:
            break
        last = n
        page.wait_for_timeout(150)
    # Narrow the list with its search box: the company is then near the top, no scrolling (scrolling makes the
    # grid redraw its rows, and a row found while scrolling can be gone or moved at the click).
    # The list shows a branch row with its branch kind after the name ("Sharma Kirana Store Primary"), but the
    # search box matches only the name itself and answers "... Not Found!" for the full row text (Record 29-Dec-2026:
    # 24 s lost and the company never opened). So: the full name first, then the name without its last word; the row
    # clicked is still the one whose text is exactly `name`. Nothing found: the box is cleared and the list scrolled.
    try:
        box = page.locator('input[placeholder^="Search here"]').first
        if box.is_visible(timeout=3000):
            words = name.split()
            tries = [name] + ([" ".join(words[:-1])] if len(words) > 1 else [])
            found = False
            for term in tries:
                box.fill(term)
                t_s = time.time()
                while time.time() - t_s < 8:              # until the list shows the name (a filtered grid)
                    page.wait_for_timeout(200)
                    if any(" ".join(t.split()) == name for t in cells.all_inner_texts()):
                        found = True
                        break
                    if time.time() - t_s > 1.5 and page.get_by_text(re.compile(r"Not Found!?\s*$")).count():
                        break                             # the app said it has no such name: next search at once
                if found:
                    break
            if not found:
                # The whole list again, for the scroll below, by loading the page afresh. NEVER box.fill(""): for an
                # empty value Playwright presses the Delete key, and the Organisation List answers Delete with
                # "Delete Your Organisation?" for its selected row (prod 29-Dec-2026, Ajay Pharma; nothing was
                # deleted: that needs a checkbox and a second click).
                page.goto(settings.BASE_URL + "/user-company", wait_until="domcontentloaded")
                cells.first.wait_for(timeout=90000)
                page.wait_for_timeout(700)
    except Exception:  # noqa: BLE001  (no search box: the scroll below finds it as before)
        pass
    _no_delete_dialog(page)
    # The company list is an ag-Grid: only the rows in view exist in the page, so scroll until the name shows.
    hits, texts = [], []
    for _ in range(40):
        texts = [" ".join(t.split()) for t in cells.all_inner_texts()]
        hits = [i for i, t in enumerate(texts) if t == name]
        if hits:
            break
        try:
            page.locator(".ag-body-viewport, .ag-center-cols-viewport").first.evaluate("e => e.scrollBy(0, 250)")
        except Exception:  # noqa: BLE001
            page.mouse.wheel(0, 250)
        page.wait_for_timeout(350)
    if not hits:
        _no_delete_dialog(page)
        raise CompanyNotOpened(
            f"“{name}” is not in the company list of this MargBooks login (looked for it by search and by scrolling "
            f"the whole list). Check the company name, or that this login can see the company; Settings > My "
            f"MargBooks login > Prepare again creates the missing QA companies.")
    if len(hits) > 1:
        raise CompanyNotOpened(f"{len(hits)} companies in the list are named exactly “{name}”, so the Studio cannot "
                               f"tell which one to open. Rename one of them in MargBooks.")
    # Click the very cell that shows the name, checked just before the click: rows can move between reading the
    # list and the click (a group's branch rows show above it), and a place in the list then points at another
    # company. A held element moves with its row; its text is read again right before the double-click.
    clicked, is_group = False, False
    for _ in range(10):
        texts = [" ".join(t.split()) for t in cells.all_inner_texts()]
        hits = [i for i, t in enumerate(texts) if t == name]
        if len(hits) > 1:
            raise CompanyNotOpened(f"{len(hits)} companies in the list are named exactly “{name}”, so the Studio "
                                   f"cannot tell which one to open. Rename one of them in MargBooks.")
        if hits:
            try:
                h = cells.nth(hits[0]).element_handle(timeout=3000)
                same = bool(h) and " ".join((h.inner_text() or "").split()) == name
            except Exception:  # noqa: BLE001  (the row re-rendered: one more turn)
                h, same = None, False
            if h and same:
                try:                                      # a main company with branches under it (the › arrow)
                    is_group = bool(h.evaluate("e => /ag-row-group-(expanded|contracted)/.test("
                                               "(e.closest('[role=row]') || {}).className || '')"))
                except Exception:  # noqa: BLE001
                    is_group = False
                # the list's loader covers the rows while it redraws them: wait until it is gone
                try:
                    page.locator("app-loader .cssloader").first.wait_for(state="hidden", timeout=30000)
                except Exception:  # noqa: BLE001
                    pass
                try:
                    h.dblclick(timeout=20000)
                    clicked = True
                    break
                except Exception as e:  # noqa: BLE001
                    # the row was redrawn under the loader between the read and the double click ("Element is not
                    # attached to the DOM", Run 27-Dec-2026): read the cells again. A click that got through already
                    # opens the company.
                    if "/dashboard" in page.url:
                        clicked = True
                        break
                    if not re.search(r"not attached|detached|Timeout", str(e), re.I):
                        raise
        page.wait_for_timeout(200)                        # the grid was redrawing: read it again
    if not clicked:
        raise CompanyNotOpened(f"“{name}” was in the company list but the list kept redrawing, so it could not be "
                               f"double-clicked. Try again.")
    _wait_opened(page, name, is_group)
    got = ""
    t_sw = time.time()
    while time.time() - t_sw < 60:                        # the header fills in late on a slow server (up to 60 s)
        page.wait_for_timeout(250)                        # looked every 1 s before; the same 60 s at most
        got = current(page)
        if same_company(got, name) or (got and got != before and time.time() - t_sw > 3):   # another company really opened
            break
        if got and time.time() - t_sw > 9:                # an old header from before the switch: look again a while
            break
    if not same_company(got, name):
        if got and got != before:
            raise WrongCompanyOpened(f"the app opened {got!r} instead of {name!r}")
        raise CompanyNotOpened(f"MargBooks went to the dashboard but its header shows “{got or '(nothing)'}” "
                               f"instead of “{name}” after 60 s. Try again.")
