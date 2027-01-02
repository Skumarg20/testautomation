"""Control Room settings without the Control Room screen: read from the app's own copy, saved with the app's own call.

Through the screen one setting is: open Control Room (dashboard, Settings, card, wait), scan 548 rows, set, Esc,
Save, Reload, wait for the app, open it again and scan again to check - 40-50 s here, 140-170 s on the server.

What the app itself does (seen on screen, QA GST Chemist, Dec 2026):
  * it keeps the company's settings in localStorage {"key":"controlRoomData","session":"mb-session"}:
    profilerModel.FieldsData[{fieldId, ActionData:[{action}]}]  - the code of a setting is
    FieldsData[FieldID].ActionData[ValueIndex].action ("T"/"F", "1"/"2", ...)
  * a Control Room row on screen is <select id="ddl<bindCode>">; its option values are those codes; the design data
    (GET ControlRoom/AllConfig -> Data.objControlRoomDesignData) gives FieldID and ValueIndex for each bindCode
  * Save = POST <gateway>/v4.2/Profiler/Save with the profilerModel's top fields, FieldsData [], version1, and only
    the changes:  changedata [{fieldId, newValue: code, index: ValueIndex}],  changeValue [{Description, oldValue,
    newValue}] (the text, for the app's own log). Answer {"status": {"status": "1"}}.

So here:
  rows(page)   the Control Room rows (same shape as the screen scan) from localStorage - no screen at all
  save(page, [(css, text)])   one POST with every change, then the app is reloaded and the values are checked

The row -> (FieldID, ValueIndex, option codes) map is config/cr_api_map.json, written by tools/cr_calibrate.py,
which checks on screen that every mapped row's localStorage value IS what the Control Room shows. A row that is
not in the map, or any surprise, makes these return None and the caller uses the screen as before.
The POST carries the headers the app's own last request carried (copied, never made up, never logged) and is
refused unless their company is the QA test company the page is in. Off with CR_FAST=0.
"""
from __future__ import annotations

from framework import timing as _timing
import base64
import json
import os
import re
import time

from config.settings import ROOT
from framework.app_hosts import gateway_base

MAP_FILE = ROOT / "backend" / "config" / "cr_api_map.json"
_HDR: dict[int, dict] = {}            # id(context) -> headers of the app's latest gateway API call
_GW: dict[int, str] = {}              # id(context) -> "https://gatewayN.margbooks.com/v4.2"
_SKIP = {"content-length", "host", "connection", "accept-encoding", "cookie", "origin", "sec-fetch-site",
         "sec-fetch-mode", "sec-fetch-dest"}
STATS = {"saves": 0, "reads": 0}
_MAP: dict | None = None

LS_GET_JS = r"""() => {
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i); let n = k;
    try { const o = JSON.parse(k); if (o && typeof o === 'object' && o.key) n = o.key; } catch (e) {}
    if (n === 'controlRoomData') return {k: k, v: localStorage.getItem(k)};
  }
  return null;
}"""


def enabled() -> bool:
    return os.environ.get("CR_FAST", "1").strip().lower() not in ("0", "false", "no", "off")


def load_map() -> dict:
    global _MAP
    if _MAP is None:
        try:
            _MAP = json.loads(MAP_FILE.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            _MAP = {}
    return _MAP


def reset_map():
    global _MAP
    _MAP = None


def watch(page) -> None:
    """Remember the headers of the app's own gateway API calls in this browser context. Once per context."""
    ctx = page.context
    if getattr(ctx, "_cr_api_watch", False):
        return

    def on_request(req):
        try:
            if req.resource_type not in ("xhr", "fetch"):
                return
            base = gateway_base(req.url)           # the environment's own gateway (framework/app_hosts.py)
            if not base:
                return
            h = req.headers
            if "complinkid" not in h or "authorization" not in h:
                return
            _HDR[id(ctx)] = {k: v for k, v in h.items() if k.lower() not in _SKIP and not k.startswith(":")}
            _GW[id(ctx)] = base
        except Exception:  # noqa: BLE001
            pass

    ctx.on("request", on_request)
    ctx._cr_api_watch = True


def _model(page) -> tuple[str, dict] | None:
    try:
        got = page.evaluate(LS_GET_JS)
        if not got or not got.get("v"):
            return None
        data = json.loads(got["v"])
        if not isinstance(((data.get("profilerModel") or {}).get("FieldsData")), list):
            return None
        return got["k"], data
    except Exception:  # noqa: BLE001
        return None


def _codes(data: dict) -> dict[int, list]:
    out = {}
    for f in (data.get("profilerModel") or {}).get("FieldsData") or []:
        try:
            out[int(f["fieldId"])] = [a.get("action") for a in (f.get("ActionData") or [])]
        except Exception:  # noqa: BLE001
            continue
    return out


def _value(entry: dict, codes: dict[int, list]) -> str | None:
    acts = codes.get(int(entry["field"]))
    if acts is None or int(entry["idx"]) >= len(acts):
        return None
    code = str(acts[int(entry["idx"])] if acts[int(entry["idx"])] is not None else "")
    for text, c in entry["codes"].items():
        if str(c) == code:
            return text
    return "" if code == "" else None


def rows(page) -> list[dict] | None:
    """Every mapped Control Room row with its value now, read from the app's own copy (no screen). None when the
    map or the app's copy is missing, so the caller opens the Control Room as before."""
    if not enabled():
        return None
    m = load_map().get("rows") or {}
    got = _model(page)
    if not m or not got:
        return None
    codes = _codes(got[1])
    out = []
    for css, e in m.items():
        v = _value(e, codes)
        if v is None:
            continue
        out.append({"label": e["label"], "css": css, "id": css.split("#")[-1], "kind": "choice", "value": v,
                    "options": list(e["codes"].keys()), "hidden": False, "_api": True})
    if len(out) < 0.8 * len(m):
        return None                       # the app's copy does not look like the map: use the screen
    for css, label in (load_map().get("labels") or {}).items():
        if css not in m:                  # on screen but not mapped: its value only the screen knows
            out.append({"label": label, "css": css, "id": css.split("#")[-1], "kind": "choice", "value": None,
                        "options": [], "hidden": False, "_api": False})
    STATS["reads"] += 1
    return out


def can_save(page, css_list) -> bool:
    m = load_map().get("rows") or {}
    return enabled() and bool(_HDR.get(id(page.context))) and all(c in m for c in css_list)


def _company_ok(page, hdr: dict, data: dict) -> bool:
    """The headers we would send are for the company the page (and its settings copy) is in."""
    try:
        h = base64.b64decode(hdr.get("complinkid", "")).decode().strip()
    except Exception:  # noqa: BLE001
        h = str(hdr.get("complinkid", "")).strip()
    return bool(h) and h == str((data.get("profilerModel") or {}).get("complinkid", "")).strip()


@_timing.timed("settings")
def save(page, changes: list[tuple[str, str]], log=None) -> dict | None:
    """changes = [(css, wanted option text)]. One POST for all, reload, check. {"ok", "changed", "seconds"} or
    None when it could not be done this way (then nothing was sent, or the check failed: the caller uses the
    screen, which also shows the truth)."""
    say = (lambda s: log.append(s)) if isinstance(log, list) else (lambda s: None)
    if not enabled() or not changes:
        return None
    t0 = time.time()
    m = load_map().get("rows") or {}
    ctx = page.context
    hdr, gw, got = _HDR.get(id(ctx)), _GW.get(id(ctx)), _model(page)
    if not hdr or not gw or not got:
        say(f"      (quick setting change not possible here: headers={bool(hdr)} copy={bool(got)}; using the screen)")
        return None
    key, data = got
    if not _company_ok(page, hdr, data):
        say("      (quick setting change: the app's last call was for another company; using the screen)")
        return None
    codes = _codes(data)
    cd, cv, want_codes = [], [], []
    for css, want in changes:
        e = m.get(css)
        code = (e or {}).get("codes", {}).get(str(want).strip())
        if e is None:
            return None
        if code is None:
            code = next((c for t, c in e["codes"].items() if t.strip().lower() == str(want).strip().lower()), None)
        if code is None:
            say(f"      (quick setting change: {e['label']!r} has no option {want!r}; using the screen)")
            return None
        old = _value(e, codes)
        if old is not None and str(old).strip().lower() == str(want).strip().lower():
            continue
        cd.append({"fieldId": int(e["field"]), "newValue": code, "index": int(e["idx"])})
        cv.append({"Description": e["label"], "oldValue": old or "", "newValue": want})
        want_codes.append((e, code))
    if not cd:
        return {"ok": True, "changed": 0, "seconds": 0.0}
    pm = data["profilerModel"]
    body = {k: pm[k] for k in pm if k not in ("FieldsData",)}
    body.update(FieldsData=[], changeValue=cv, changedata=cd)
    try:
        resp = page.request.post(f"{gw}/Profiler/Save?isShowLoader=true", data=json.dumps(body),
                                 headers={**hdr, "content-type": "application/json"}, timeout=60000)
        res = resp.json() if resp.ok else {}
    except Exception as e:  # noqa: BLE001
        say(f"      (quick setting change: the save call failed: {str(e)[:120]}; using the screen)")
        return None
    if str(((res or {}).get("status") or {}).get("status", "")) != "1":
        say(f"      (quick setting change: the app did not accept it: {str(res)[:160]}; using the screen)")
        return None
    STATS["saves"] += 1
    # The app builds what its screens use (profilerItemModel: calculationTypeForSale, VatOnMRP, ...) from the
    # server's settings only when a company is opened; editing its copy is not enough (a bill still used the old
    # calculation, TC_CHEM_123). So the company is opened again, as the app's own flow would, and the check below
    # reads what the SERVER now holds.
    from framework import qa_company
    try:
        qa_company.switch(page, qa_company.current(page), force=True)
    except Exception as e:  # noqa: BLE001
        say(f"      (quick setting change: saved, but opening the company again failed: {str(e)[:120]})")
        return None
    now = _model(page)
    nc = _codes(now[1]) if now else {}
    bad = [e["label"] for e, code in want_codes
           if str((nc.get(int(e["field"])) or [None] * (int(e["idx"]) + 1))[int(e["idx"])]) != str(code)]
    if bad:
        say(f"      (quick setting change: the server does not show the new value of {bad[:3]}; using the screen)")
        return None
    try:
        from framework import control_room as _cr
        for c in cv:
            _cr.note_setting(page, c["Description"], c["oldValue"], c["newValue"], "quick save (checked on the server)")
    except Exception:  # noqa: BLE001
        pass
    return {"ok": True, "changed": len(cd), "seconds": round(time.time() - t0, 1)}
