"""The project's folder layout, and the one-time move of what git does not carry from the layout before 2026-12-15.

    backend/        Python: Test Studio server (ui_studio), framework, pages, config, locators, knowledge, tools, CI,
                    deploy, tests
    frontend/       the Test Studio page (app.html)
    test-cases/     the YAML test case library (library, trades, saved)
    test-scripts/   the Playwright project (lib, tests, configs); recorded/ = the scripts the Studio writes

A git pull or checkout moves the files git knows. What git does not carry stays in the old folder: the Studio
database and settings (config/studio.db, studio_settings.json, environments.json, ai.json), saved MargBooks sign-ins
(config/sessions, pw/.auth), test cases and scripts the QAs saved on that machine (testcases/saved, tests_ts) and the
installed packages (pw/node_modules). migrate() moves them to the new place when config.settings is imported:

  * only what is not in the new place yet; nothing is ever overwritten (a clash is reported and both are kept)
  * a file another program holds open (the database of a Studio still running) is skipped and moved next time
  * old Python caches are deleted, then the old folders when they are empty

Run it by hand:  .venv\\Scripts\\python -m config.layout      (PYTHONPATH=backend; prints what it moved)
"""
from __future__ import annotations

import os
import shutil
import sqlite3
import sys
from pathlib import Path

# old folder (from the project root) -> new folder
MOVES = [
    ("config", "backend/config"), ("locators", "backend/locators"), ("framework", "backend/framework"),
    ("pages", "backend/pages"), ("ui", "backend/ui_studio"), ("ui_studio", "backend/ui_studio"), ("tools", "backend/tools"),
    ("ci", "backend/ci"), ("deploy", "backend/deploy"), ("tests", "backend/tests"),
    ("testcases", "test-cases"), ("knowledge", "backend/knowledge"),
    ("tests_ts", "test-scripts/recorded"), ("pw", "test-scripts"),
]
CACHES = {"__pycache__", ".pytest_cache"}
_DONE = False


def migrate(root: Path, verbose: bool = False) -> dict:
    """Move what is left in the old folders. Returns {"moved": [...], "kept": [...], "busy": [...]}."""
    global _DONE
    res: dict = {"moved": [], "kept": [], "busy": []}
    root = Path(root)
    if not (root / "backend").is_dir():
        return res
    old_dirs = [(root / o, root / n) for o, n in MOVES if (root / o).is_dir()]
    if not old_dirs:
        return res
    for old, new in old_dirs:
        _move_tree(old, new, root, res)
        _prune(old)
    if any(m.startswith("tests_ts") for m in res["moved"]):
        _fix_spec_paths(root)
    if (res["moved"] or res["kept"] or res["busy"]) and (verbose or not _DONE):
        _report(res)
    _DONE = True
    return res


def _move_tree(old: Path, new: Path, root: Path, res: dict):
    new.mkdir(parents=True, exist_ok=True)
    for item in list(old.iterdir()):
        if item.name in CACHES:
            shutil.rmtree(item, ignore_errors=True)
            continue
        dest = new / item.name
        rel = item.relative_to(root).as_posix()
        if not dest.exists():
            try:
                os.replace(item, dest)           # a rename: also a big folder (node_modules) moves at once
                res["moved"].append(rel)
            except OSError:                     # held open by a running program: next time
                res["busy"].append(rel)
        elif item.is_dir() and dest.is_dir():
            _move_tree(item, dest, root, res)
            _prune(item)
        elif item.is_file() and dest.is_file() and _same(item, dest):
            try:
                item.unlink()                   # the same file is already in the new place
            except OSError:
                res["busy"].append(rel)
        else:
            res["kept"].append(rel)             # different file in both places: never overwrite, the user decides


def _same(a: Path, b: Path) -> bool:
    try:
        return a.stat().st_size == b.stat().st_size and a.read_bytes() == b.read_bytes()
    except OSError:
        return False


def _prune(d: Path):
    """Delete the old folder when only caches / empty folders are left in it."""
    try:
        for sub in sorted((p for p in d.rglob("*") if p.is_dir()), key=lambda p: len(p.parts), reverse=True):
            if sub.name in CACHES:
                shutil.rmtree(sub, ignore_errors=True)
            elif not any(sub.iterdir()):
                sub.rmdir()
        if d.is_dir() and not any(d.iterdir()):
            d.rmdir()
    except OSError:
        pass


def _fix_spec_paths(root: Path):
    """Saved Studio tests remember where their script was written: tests_ts -> test-scripts/recorded."""
    db = Path(os.environ.get("STUDIO_DB") or root / "backend" / "config" / "studio.db")
    if not db.is_file():
        return
    try:
        con = sqlite3.connect(db, timeout=5)
        with con:
            for sep in ("\\", "/"):                  # the path as Windows or as Linux wrote it
                base = str(root).replace("\\", sep).replace("/", sep)
                old, new = f"{base}{sep}tests_ts{sep}", f"{base}{sep}test-scripts{sep}recorded{sep}"
                con.execute("UPDATE tests SET spec_file = ? || substr(spec_file, ?) WHERE instr(spec_file, ?) = 1",
                            (new, len(old) + 1, old))
        con.close()
    except sqlite3.Error:
        pass


def _report(res: dict):
    w = sys.stderr.write
    if res["moved"]:
        w(f"[layout] moved {len(res['moved'])} item(s) from the old folders to the new layout "
          f"(e.g. {', '.join(res['moved'][:4])})\n")
    if res["busy"]:
        w(f"[layout] in use, moved next time: {', '.join(res['busy'][:6])}\n")
    if res["kept"]:
        w(f"[layout] {len(res['kept'])} file(s) differ in the old and the new folder, both kept - compare by hand: "
          f"{', '.join(res['kept'][:6])}\n")


if __name__ == "__main__":
    r = migrate(Path(__file__).resolve().parents[2], verbose=True)
    print(f"moved {len(r['moved'])}, busy {len(r['busy'])}, kept (both differ) {len(r['kept'])}")
    for k in ("moved", "busy", "kept"):
        for x in r[k]:
            print(f"  {k:5}  {x}")
