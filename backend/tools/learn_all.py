"""Learn the app trade by trade: for each QA company, a full UI crawl with every Yes/No Control Room setting ON (so
the screens show every column and field they can), then the settings put back from that crawl's own backup.

    .venv\\Scripts\\python tools\\learn_all.py                       all trade companies, 90 minutes each
    .venv\\Scripts\\python tools\\learn_all.py --minutes 60 --only "QA GST Chemist" --only "QA GST Garment"
    .venv\\Scripts\\python tools\\learn_all.py --list                the companies it would crawl

One company at a time, in a visible browser: MargBooks lets one login keep one tab open. Each company's crawl output
(pages, fields, menus, screenshots, Control Room) is kept in artifacts/learning/ui/<company>/. If putting the settings
back fails, it STOPS: it never goes on to the next company leaving one changed.
Only QA test companies (config/qa_company_ids.json) are crawled.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "crawler-output"
LEARN = ROOT / "artifacts" / "learning" / "ui"
BACKUP = ROOT / "backend" / "config" / "control_room_backup.json"
# one company per trade; the GST ones also show the GST screens (e-invoice, e-way bill, GST reports)
TRADES = ["QA GST Chemist", "QA GST Pharma Distribution", "QA GST Garment", "QA GST Grocery", "QA GST Mobile Trade",
          "QA GST Computer Hardware", "QA GST Automobile", "QA GST Billing General"]


MAX_ROUNDS = 6
_LEFT = ("waqt ki seema", "app band", "session khatam", "koi jawab nahi")


def _left_over(folder: Path = OUT) -> list[str]:
    """Menus the last crawl left for lack of time or because the app went away (not ones the company lacks)."""
    f = folder / "crawl-summary.json"
    if not f.exists():
        return ["(no summary)"]
    try:
        items = json.loads(f.read_text(encoding="utf-8")).get("items") or []
    except Exception:  # noqa: BLE001
        return ["(unreadable summary)"]
    return [i.get("name", "") for i in items if i.get("type") == "menu"
            and any(w in str(i.get("reason", "")).lower() for w in _LEFT)]


def _slug(name: str) -> str:
    return "".join(c if c.isalnum() else "_" for c in name).strip("_")


def _qa_companies() -> set[str]:
    d = json.loads((ROOT / "backend" / "config" / "qa_company_ids.json").read_text(encoding="utf-8"))
    return {n for v in d.values() for n in (v.get("ids") or {})}


def _child(step: str, company: str, minutes: int, resume: bool = False) -> None:
    """Runs in its own process: the environment's settings, with this company and writes to Control Room allowed."""
    os.environ["HEADLESS"] = "false"
    sys.path.insert(0, str(ROOT / "backend"))
    from config.settings import settings, Settings
    for t in (Settings, settings):
        t.COMPANY = company
        t.ALLOW_DESTRUCTIVE = True
        t.HEADLESS = False
    if step == "crawl":
        # Round after round (each resumes where the last stopped) until no menu is left for lack of time or because
        # the app went away. The settings stay ON between rounds; the backup the FIRST round wrote is the true
        # "before" (a later round finds them already ON and would write an empty one), so it is kept and put back.
        from framework import run_crawler
        if (LEARN / "STOP").exists():
            # asked to stop after the company before this one: leave before any setting is turned on
            print(f"STOP file found ({LEARN / 'STOP'}): {company} not started", flush=True)
            return
        b0 = BACKUP.stat().st_mtime if BACKUP.exists() else 0
        first = None
        for rnd in range(1, MAX_ROUNDS + 1):
            for t in (Settings, settings):
                t.ALLOW_DESTRUCTIVE = True          # run_crawler turns it off for its own run
            sys.argv =["run_crawler", "--enable", "--minutes", str(minutes)] + (["--resume"] if resume else [])
            try:
                run_crawler.main()
            except SystemExit as e:
                print(f"ROUND {rnd}: the crawler stopped ({e.code})", flush=True)
            except Exception as e:  # noqa: BLE001
                print(f"ROUND {rnd}: the crawler failed: {str(e)[:300]}", flush=True)
            if first is None and BACKUP.exists() and BACKUP.stat().st_mtime > b0:
                first = BACKUP.read_text(encoding="utf-8")
            elif first is not None:
                BACKUP.write_text(first, encoding="utf-8")
            left = _left_over()
            print(f"ROUND {rnd}: {len(left)} menu(s) left {left[:8]}", flush=True)
            if not left:
                return
            resume = True
        return
    # restore: the settings this crawl turned on, back to what they were
    from playwright.sync_api import sync_playwright
    from framework import control_room as cr
    from framework.auth import login
    from framework.browser import launch
    for t in (Settings, settings):
        t.ALLOW_DESTRUCTIVE = False
    cr.allow_settings_change(True)
    settings.validate()
    settings.init_run("settings restore")
    with sync_playwright() as pw:
        browser, ctx = launch(pw)
        try:
            bp = login(ctx.new_page(), verbose=False)
            res = cr.restore(bp, verbose=True)
        finally:
            browser.close()
    print(f"RESTORE {company}: {res.get('restored', 0)} put back, {res.get('failed', 0)} failed", flush=True)
    sys.exit(0 if not res.get("failed") else 3)


def _run(step: str, company: str, minutes: int, log, resume: bool = False) -> int:
    cmd = [sys.executable, "-u", str(Path(__file__).resolve()), "--child", step, "--company", company,
           "--minutes", str(minutes)] + (["--resume"] if resume else [])
    p = subprocess.Popen(cmd, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                         encoding="utf-8", errors="replace")
    for line in p.stdout:
        if "login?c=" in line or "password" in line.lower():
            continue                                  # never in the log
        print(line, end="", flush=True)
        log.write(line)
    return p.wait()


def main() -> None:
    for stream in (sys.stdout, sys.stderr):        # the crawler prints any character (a Windows console is cp1252)
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:  # noqa: BLE001
            pass
    a = sys.argv[1:]
    if "--child" in a:
        _child(a[a.index("--child") + 1], a[a.index("--company") + 1], int(a[a.index("--minutes") + 1]),
               "--resume" in a)
        return
    minutes = int(a[a.index("--minutes") + 1]) if "--minutes" in a else 90
    only = [a[i + 1] for i, x in enumerate(a) if x == "--only"]
    todo = only or TRADES
    bad = [c for c in todo if c not in _qa_companies()]
    if bad:
        sys.exit(f"Not a QA test company (config/qa_company_ids.json): {bad}")
    if "--list" in a:
        print("\n".join(todo))
        return
    LEARN.mkdir(parents=True, exist_ok=True)
    mark = OUT / "_company.txt"
    going = mark.read_text(encoding="utf-8").strip() if mark.exists() else ""
    if OUT.exists() and going not in todo:            # an earlier crawl: keep it, start clean
        shutil.move(str(OUT), str(LEARN / f"_earlier_{time.strftime('%Y%m%d_%H%M%S')}"))
        going = ""
    summary = []
    with open(LEARN / "learn_all.log", "a", encoding="utf-8") as log:
        for co in todo:
            dest = LEARN / _slug(co)
            if (dest / "crawl-summary.json").exists() and "--again" not in a:
                if not _left_over(dest):
                    print(f"== {co}: already learned ({dest}), skipped (--again to redo)", flush=True)
                    continue
                # learned in part (time ran out): put its folder back and go on from where it stopped
                if OUT.exists():
                    shutil.move(str(OUT), str(LEARN / f"_earlier_{time.strftime('%Y%m%d_%H%M%S')}"))
                shutil.move(str(dest), str(OUT))
                going = co
            t0 = time.time()
            head = f"\n== {co}: crawl with all settings ON, up to {minutes} min  [{time.strftime('%H:%M')}]\n"
            print(head, flush=True); log.write(head)
            b0 = BACKUP.stat().st_mtime if BACKUP.exists() else 0
            resume = going == co and OUT.exists()         # this company's crawl was cut off: go on from there
            OUT.mkdir(parents=True, exist_ok=True)
            mark.write_text(co, encoding="utf-8")
            rc = _run("crawl", co, minutes, log, resume)
            changed = BACKUP.exists() and BACKUP.stat().st_mtime > b0
            rrc = 0
            if changed:
                shutil.copy2(BACKUP, OUT / "control_room_backup.json") if OUT.exists() else None
                print(f"== {co}: putting the settings back", flush=True)
                rrc = _run("restore", co, minutes, log)
            if OUT.exists():
                if dest.exists():
                    shutil.rmtree(dest)
                shutil.move(str(OUT), str(dest))
            row = {"company": co, "crawl_exit": rc, "settings_changed": changed, "restore_exit": rrc,
                   "minutes": round((time.time() - t0) / 60, 1)}
            summary.append(row)
            log.write(json.dumps(row) + "\n"); log.flush()
            print(f"== {co}: {row}", flush=True)
            if rrc != 0:
                print(f"!! STOPPED: the settings of {co} could not all be put back. Fix that first "
                      f"(backup: {dest / 'control_room_backup.json'}).", flush=True)
                break
    (LEARN / "summary.json").write_text(json.dumps(summary, indent=1), encoding="utf-8")
    print("\nDONE", json.dumps(summary, indent=1), flush=True)


if __name__ == "__main__":
    main()
