"""Build and check config/cr_api_map.json (framework/cr_api.py): every Control Room row -> FieldID, ValueIndex and
its option codes, kept only when the app's own settings copy gives EXACTLY what the Control Room screen shows.

    .venv\\Scripts\\python tools\\cr_calibrate.py "QA GST Chemist"              map + check every row
    .venv\\Scripts\\python tools\\cr_calibrate.py "QA GST Chemist" --try "FIFO in Sale"
        also: change that Yes/No setting with the quick save, check it on the Control Room screen AND after a
        fresh sign-in (so it is really on the server), then put it back the same way and check again.

Visible browser, QA test companies only.
"""
from __future__ import annotations

import json
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
os.environ.setdefault("HEADLESS", "false")

OPTS_JS = r"""() => [...document.querySelectorAll('select[id^="ddl"]')].map(e => ({id: e.id,
    opts: [...e.options].map(o => [o.value, (o.text || '').trim()])}))"""


def _session(pw, company):
    from framework.browser import launch
    from framework.auth import login
    from framework import qa_company, cr_api
    browser, ctx = launch(pw)
    page = ctx.new_page()
    cr_api.watch(page)
    design = {}

    def on_resp(r):
        if "ControlRoom/AllConfig" in r.url and not design:
            try:
                design["d"] = r.json()
            except Exception:  # noqa: BLE001
                pass
    page.on("response", on_resp)
    bp = login(page, verbose=False)
    qa_company.switch(page, company)
    qa_company.require_test_company(page, "calibrate the quick setting change")
    return browser, page, bp, design


def _screen_rows(bp):
    from framework import control_room as cr
    if not cr.open_control_room(bp):
        raise SystemExit("Control Room did not open")
    return cr._rows_live(bp)


def main():
    a = sys.argv[1:]
    company = a[0]
    trial = a[a.index("--try") + 1] if "--try" in a else None
    from config.settings import settings, Settings
    for t in (Settings, settings):
        t.COMPANY = company
        t.HEADLESS = False
        t.ALLOW_DESTRUCTIVE = bool(trial)
    from playwright.sync_api import sync_playwright
    from framework import control_room as cr, cr_api, safety
    settings.validate()
    settings.init_run("cr calibrate")
    cr.allow_settings_change(True)
    with sync_playwright() as pw:
        browser, page, bp, design = _session(pw, company)
        try:
            rows = _screen_rows(bp)
            opts = {o["id"]: o["opts"] for o in page.evaluate(OPTS_JS)}
            for _ in range(20):
                if design:
                    break
                page.wait_for_timeout(500)
            dd = (((design.get("d") or {}).get("Data") or {}).get("objControlRoomDesignData")) or []
            by_bind: dict[int, list] = {}
            for x in dd if isinstance(dd, list) else []:
                try:
                    by_bind.setdefault(int(x.get("bindCode")), []).append(x)
                except Exception:  # noqa: BLE001
                    pass
            got = cr_api._model(page)
            if not got or not by_bind:
                raise SystemExit(f"no settings copy ({bool(got)}) or no design data ({len(by_bind)})")
            codes = cr_api._codes(got[1])
            m, skipped = {}, {"no select": 0, "no design": 0, "two designs": 0, "differs": 0}
            differ, bad_css = [], set()
            for r in rows:
                i = str(r.get("id") or "")
                if not i.startswith("ddl") or i not in opts:
                    skipped["no select"] += 1
                    continue
                ds = by_bind.get(int(i[3:]) if i[3:].isdigit() else -1) or []
                ds = {(int(x["FieldID"]), int(x.get("ValueIndex") or 0)) for x in ds}
                if not ds:
                    skipped["no design"] += 1
                    continue
                if len(ds) > 1:
                    skipped["two designs"] += 1
                    continue
                field, idx = ds.pop()
                cmap = {}
                for val, text in opts[i]:
                    cmap.setdefault(text, val)
                e = {"label": r["label"], "field": field, "idx": idx, "codes": cmap}
                v = cr_api._value(e, codes)
                if v is None or str(v).strip() != str(r.get("value", "")).strip():
                    bad_css.add(r["css"])
                    skipped["differs"] += 1
                    differ.append(f"{r['label']}: screen {r.get('value')!r}, copy {v!r}")
                    continue
                m[r["css"]] = e
            safety.force_close_modal(page)
            print(f"{company}: {len(rows)} rows on screen, {len(m)} mapped and equal to the screen; skipped {skipped}")
            for d in differ[:10]:
                print("   differs:", d)
            old = cr_api.load_map()
            # a row stays only while it is right in EVERY company checked (one that differs here is dropped)
            allrows = {k: v for k, v in (old.get("rows") or {}).items() if k not in bad_css}
            allrows.update(m)
            labels = dict(old.get("labels") or {})
            labels.update({x["css"]: x["label"] for x in rows})
            out = {"checked": sorted(set(old.get("checked", [])) | {company}), "rows": allrows, "labels": labels,
                   "updated": time.strftime("%Y-%m-%d %H:%M")}
            cr_api.MAP_FILE.write_text(json.dumps(out, indent=1, ensure_ascii=False, sort_keys=True), encoding="utf-8")
            cr_api.reset_map()
            print(f"map: {len(allrows)} rows -> {cr_api.MAP_FILE}")
            if not trial:
                return
            r = cr._pick_row(rows, trial)
            if r["css"] not in m or set(m[r["css"]]["codes"]) != {"Yes", "No"}:
                raise SystemExit(f"{trial} is not a mapped Yes/No row")
            before = r["value"]
            other = "Yes" if before == "No" else "No"
            for want in (other, before):
                t0 = time.time()
                res = cr_api.save(page, [(r["css"], want)], log=(lg := []))
                took = time.time() - t0
                print(f"quick save {trial} -> {want}: {res} in {took:.1f}s {lg}")
                if not res:
                    raise SystemExit("quick save refused")
                sv = next(x for x in _screen_rows(bp) if x["css"] == r["css"])["value"]
                safety.force_close_modal(page)
                print(f"   Control Room screen now shows: {sv!r}")
                browser.close()                                # a fresh sign-in: what the server holds
                browser, page, bp, _ = _session(pw, company)
                fresh = next((x["value"] for x in (cr_api.rows(page) or []) if x["css"] == r["css"]), None)
                scr = next(x for x in _screen_rows(bp) if x["css"] == r["css"])["value"]
                safety.force_close_modal(page)
                print(f"   after a fresh sign-in: copy {fresh!r}, screen {scr!r}")
                if not (sv == fresh == scr == want):
                    raise SystemExit(f"MISMATCH for {want}: screen {sv!r}, fresh copy {fresh!r}, fresh screen {scr!r}")
            print("QUICK SAVE CHECKED: OK")
        finally:
            try:
                browser.close()
            except Exception:  # noqa: BLE001
                pass


if __name__ == "__main__":
    main()
