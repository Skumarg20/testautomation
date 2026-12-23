#!/usr/bin/env python3
"""Mapping + test-metadata validation. Runs first in the pipeline and on every PR that touches test-scripts/tests or backend/ci/.

    python backend/ci/tia/validate.py [--strict]

ERRORS (exit 1):
  * a test-scripts/tests/<folder> with no module in impact-map.yaml
  * a module in impact-map.yaml with no tests (unless no_tests_ok: true)
  * depends_on naming an unknown module, or a depends_on cycle
  * a malformed glob / repo key
  * two specs with the same id
  * no smoke test at all
WARNINGS (exit 1 only with --strict; new specs should be clean):
  * spec header problems: no Module/Priority line, no app.meta id, createsData not declared, no useCompany()
  * smoke set longer than smoke.max_minutes on the slots available
"""
from __future__ import annotations

import argparse
import sys
from collections import Counter
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles are cp1252
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import TESTS_DIR, _glob_re, load_catalog, load_map  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--map", default=None)
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--slots", type=int, default=5)
    ap.add_argument("--app-repo", action="append", default=[], metavar="KEY=PATH",
                    help="also measure map coverage: what share of the app repo's files no rule maps")
    a = ap.parse_args()

    cfg = load_map(a.map)
    errors: list[str] = []
    warns: list[str] = []
    mods = cfg.get("modules") or {}
    repos = set(cfg.get("repos") or {}) | {"*"}

    folders = {p.name for p in TESTS_DIR.iterdir() if p.is_dir() and not p.name.startswith("_")}
    for f in sorted(folders - set(mods)):
        errors.append(f"test-scripts/tests/{f}/ has no module in impact-map.yaml")

    def check_globs(where: str, pats):
        for p in pats or []:
            repo, sep, g = p.partition(":")
            if not sep or repo not in repos:
                errors.append(f"{where}: '{p}' must be '<repo>:<glob>' with repo one of {sorted(repos)}")
                continue
            try:
                _glob_re(g)
            except (ValueError, IndexError) as e:
                errors.append(f"{where}: bad glob '{p}' ({e})")

    for key in ("ignore", "globals"):
        check_globs(key, cfg.get(key))
    for name, m in mods.items():
        check_globs(f"modules.{name}.paths", m.get("paths"))
        for fn, f in (m.get("features") or {}).items():
            check_globs(f"modules.{name}.features.{fn}.paths", f.get("paths"))
            if not (f.get("select") or {}):
                errors.append(f"modules.{name}.features.{fn}: no select (ids / title_regex): it could never pick a test")
        for d in m.get("depends_on") or []:
            if d not in mods:
                errors.append(f"modules.{name}.depends_on: unknown module '{d}'")

    # cycle check (a cycle is legal for propagation but almost always a typo)
    def visit(n, stack):
        if n in stack:
            errors.append("depends_on cycle: " + " -> ".join(stack + [n]))
            return
        for d in (mods.get(n) or {}).get("depends_on") or []:
            visit(d, stack + [n])
    for n in mods:
        visit(n, [])

    cat = load_catalog(cfg)
    have = Counter(s.module for s in cat)
    for name, m in mods.items():
        if not have.get(name) and not m.get("no_tests_ok"):
            errors.append(f"module '{name}' has no tests (add tests or set no_tests_ok: true)")
    for sid, n in Counter(s.id for s in cat).items():
        if n > 1:
            errors.append(f"duplicate spec id {sid} ({n} files)")
    smoke = [s for s in cat if s.smoke]
    if not smoke:
        errors.append("no smoke test (tag a spec '@smoke' or add smoke.rules)")
    smoke_min = sum(s.est_s for s in smoke) / 60 / max(a.slots, 1)
    if smoke_min > float((cfg.get("smoke") or {}).get("max_minutes", 6)):
        warns.append(f"smoke set ~ {smoke_min:.1f} min on {a.slots} slots (> smoke.max_minutes): fail-fast gets slower")

    probs = Counter()
    for s in cat:
        for p in s.problems:
            probs[p.split(":")[0].split("(")[0].strip()] += 1
    for p, n in probs.most_common():
        warns.append(f"{n} spec(s): {p}")

    # map coverage of the app repos (Phase 1 exit criterion: < 5 % of source files unmapped)
    if a.app_repo:
        from impact import Impact  # noqa: E402  (same folder)
        for spec in a.app_repo:
            key, _, path = spec.partition("=")
            root = Path(path)
            files = [p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file()
                     and not {".git", "node_modules", "bin", "obj", "dist"}.intersection(p.relative_to(root).parts)]
            imp = Impact({**cfg, "unmapped_policy": "report"})
            for f in files:
                imp.add_file(key, {"path": f, "kinds": []})
            un = [u["file"] for u in imp.unmapped]
            ign = len(imp.ignored)
            share = 100 * len(un) / max(len(files) - ign, 1)
            print(f"[coverage] {key}: {len(files)} files, {ign} ignored, {len(un)} unmapped ({share:.1f} %)")
            dirs = Counter(f.rsplit("/", 1)[0] if "/" in f else "." for f in un)
            for d, n in dirs.most_common(15):
                print(f"           unmapped  {n:5}  {d}/")
            if share > 5:
                warns.append(f"{key}: {share:.1f} % of files unmapped (Phase 1 target < 5 %)")

    for w in warns:
        print(f"WARN  {w}")
    for e in errors:
        print(f"ERROR {e}")
    print(f"[validate] {len(cat)} specs, {len(mods)} modules, {len(smoke)} smoke; {len(errors)} error(s), {len(warns)} warning(s)")
    return 1 if errors or (a.strict and warns) else 0


if __name__ == "__main__":
    sys.exit(main())
