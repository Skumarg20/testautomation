"""
The company id (MargBooks `linkid`, sent by the app as the `complinkid` header) of every QA test company, per
environment host. The Python scripts' QA guard (e2e_scripts/fixtures/studio_guard.py) lets a write through only
when its complinkid is one of these, so the ids must be the real ones of the environment chosen in Settings.

Read once from the app's own company list (/v4.2/Company/List, loaded by the Organisation List screen) with the
Settings login, and cached in config/qa_company_ids.json. Only names in framework.qa_company.TEST_COMPANIES count.
"""
from __future__ import annotations

import json
import threading
import time
from pathlib import Path
from urllib.parse import urlparse

CACHE = Path(__file__).resolve().parents[2] / "backend" / "config" / "qa_company_ids.json"
_lock = threading.Lock()


def _host(url: str) -> str:
    return (urlparse(url or "").hostname or "").lower()


def _load() -> dict:
    try:
        return json.loads(CACHE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def cached(app_url: str) -> dict[str, str]:
    return dict((_load().get(_host(app_url)) or {}).get("ids") or {})


def login_page(app_url: str) -> str:
    """The page the login URL really ends on (books6.margbooks.com/login moves to margbooks.com/login/ in the
    browser); '' until discover() has run for this environment."""
    return str((_load().get(_host(app_url)) or {}).get("login_page") or "")


def ids_from_company_list(payload) -> dict[str, str]:
    """{QA company name: linkid} from a /Company/List reply ({"Data": [{"compname", "linkid", ...}]})."""
    from framework.qa_company import TEST_COMPANIES, is_test_company as _is_test
    rows = (payload or {}).get("Data") if isinstance(payload, dict) else None
    if isinstance(rows, dict):                       # {"Data": {"<list name>": [...]}} on some app versions
        rows = next((v for v in rows.values() if isinstance(v, list)), [])
    out: dict[str, str] = {}
    for r in rows if isinstance(rows, list) else []:
        name = str((r or {}).get("compname") or "").strip()
        lid = str((r or {}).get("linkid") or "").strip()
        if (name in TEST_COMPANIES or _is_test(name)) and lid.isdigit() and lid != "0":
            out[name] = lid
    return out


def discover(app_url: str) -> dict[str, str]:
    """Log in with the Settings login, open the Organisation List and read the QA companies' ids. Cached."""
    from playwright.sync_api import sync_playwright
    from config.settings import settings
    from framework.auth import login
    from framework.browser import launch
    found: dict[str, str] = {}
    landed = ""

    def on_response(r):
        if r.url.split("?", 1)[0].rstrip("/").endswith("/Company/List"):
            try:
                found.update(ids_from_company_list(r.json()))
            except Exception:  # noqa: BLE001
                pass

    with _lock, sync_playwright() as pw:
        browser, ctx = launch(pw, record_video=False)
        try:
            probe = ctx.new_page()
            probe.goto(settings.LOGIN_URL, wait_until="domcontentloaded")
            probe.wait_for_timeout(4000)                      # the login app moves itself to its own host
            landed = probe.url.split("?", 1)[0].split("#", 1)[0]
            probe.close()
            bp = login(ctx.new_page())
            bp.page.on("response", on_response)
            bp.page.goto(settings.BASE_URL.rstrip("/") + "/user-company", wait_until="domcontentloaded")
            for _ in range(40):
                if found:
                    break
                bp.page.wait_for_timeout(500)
        finally:
            browser.close()
    if not found:
        raise RuntimeError("Could not read the QA test companies' ids from the company list. Check the login in "
                           "Settings > App under test (Test login), then run the script again.")
    data = _load()
    data[_host(app_url)] = {"ids": found, "login_page": landed, "updated": time.strftime("%d-%b-%Y %H:%M")}
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    CACHE.write_text(json.dumps(data, indent=1) + "\n", encoding="utf-8")
    return found


def get(app_url: str) -> dict[str, str]:
    return cached(app_url) if cached(app_url) and login_page(app_url) else discover(app_url)


# ------------------------------------------------------------------ company ids per login (2-Jan-2027)
# The Studio's "one run per company" lock is keyed by (MargBooks server, company ID): ten QAs in "QA GST Chemist", each
# in their own MargBooks account, have ten companies with ten IDs and run at the same time; two runs in one company
# (the same ID) still wait. The cache above holds the IDs of the Settings login only; every QA's own login learns its
# IDs here, from its company list (Record > Load my companies) and from each company a run opens
# (LoggedInUserInfo.SelectedCompany.linkid). Kept beside the Studio database, so the run workers (their own
# processes) write the same file. A cache only: a missing or broken file means "ID not known yet".

_login_lock = threading.Lock()


def login_ids_file() -> Path:
    import os
    if os.environ.get("STUDIO_DB"):
        return Path(os.environ["STUDIO_DB"]).parent / "company_ids.json"
    return CACHE.parent / "company_ids.json"


def _lkey(app_url: str, login: str) -> str:
    return f"{_host(app_url)}|{str(login or '').strip().lower()}"


def _load_logins() -> dict:
    try:
        d = json.loads(login_ids_file().read_text(encoding="utf-8"))
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}


def _clean_row(r) -> dict | None:
    if not isinstance(r, dict):
        return None
    lid = str(r.get("id") or "").strip()
    if not lid.isdigit() or lid == "0":
        return None
    return {"name": " ".join(str(r.get("name") or "").split())[:120],
            "code": " ".join(str(r.get("branch_code") or r.get("code") or "").split())[:40], "id": lid}


def _write_rows(app_url: str, login: str, rows: list[dict]) -> None:
    import os
    f = login_ids_file()
    with _login_lock:
        d = _load_logins()
        d[_lkey(app_url, login)] = {"rows": rows[:2000], "updated": time.strftime("%d-%b-%Y %H:%M")}
        f.parent.mkdir(parents=True, exist_ok=True)
        tmp = f.with_suffix(f".{os.getpid()}.tmp")
        tmp.write_text(json.dumps(d, indent=1, ensure_ascii=False), encoding="utf-8")
        os.replace(tmp, f)


def learn(app_url: str, login: str, rows: list) -> int:
    """The whole company list of a login was read ([{name, branch_code, id}]): its IDs replace the old ones."""
    if not str(login or "").strip() or not _host(app_url):
        return 0
    got = [c for c in (_clean_row(r) for r in rows or []) if c]
    if got:
        _write_rows(app_url, login, got)
    return len(got)


def learn_one(app_url: str, login: str, name: str, code: str, cid: str) -> None:
    """A run opened this company and read its ID: remember it (or correct it) for this login."""
    row = _clean_row({"name": name, "branch_code": code, "id": cid})
    if not row or not str(login or "").strip() or not _host(app_url):
        return
    rows = list((_load_logins().get(_lkey(app_url, login)) or {}).get("rows") or [])
    if any(r.get("id") == row["id"] and r.get("name") == row["name"] and r.get("code") == row["code"] for r in rows):
        return                                            # known already: no write
    rows = [r for r in rows if r.get("id") != row["id"] and not (row["code"] and r.get("code", "").lower() == row["code"].lower())]
    _write_rows(app_url, login, rows + [row])


def company_id(app_url: str, login: str, name: str, code: str = "") -> str:
    """The MargBooks ID of the company (name, branch code) of this login on this server, '' when not known.
    By branch code when given (unique); by name only when exactly one company of the login has it. The Settings
    login's own cache (above) counts only for the Settings login: another account's company of the same name has
    another ID."""
    from framework.qa_company import same_company
    rows = list((_load_logins().get(_lkey(app_url, login)) or {}).get("rows") or [])
    code = " ".join(str(code or "").split()).lower()
    name = " ".join(str(name or "").split())
    if code:
        hit = [r for r in rows if str(r.get("code") or "").lower() == code]
        return str(hit[0]["id"]) if len(hit) == 1 else ""
    if not name:
        return ""
    hit = [r for r in rows if same_company(name, str(r.get("name") or "")) or same_company(str(r.get("name") or ""), name)]
    if len(hit) == 1:
        return str(hit[0]["id"])
    if hit:
        return ""                                         # the same name twice: only a branch code tells them apart
    try:
        from config.settings import settings
        shared = str(settings.USER or "").strip().lower()
    except Exception:  # noqa: BLE001
        shared = ""
    if shared and str(login or "").strip().lower() == shared:
        return str(cached(app_url).get(name) or "")
    return ""
