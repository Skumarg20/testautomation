#!/usr/bin/env python3
"""Phase 2 - dependency graph, so a change in shared code marks every module that USES it as INDIRECT.

Builds dep-graph.json from the app repos' source (no compiler needed, ~5 s for the Angular app):

  * TypeScript (web, login): every relative `import ... from './x'` / `loadChildren: () => import('./x')`
    -> reverse edges file -> [files that import it].
  * C# (api): every <ProjectReference Include="..\\X\\X.csproj"/> -> reverse edges project folder ->
    [project folders that reference it]. Per-project granularity is coarse but never misses a caller.

impact.py walks these reverse edges (depth-limited) from every changed file and maps each caller it reaches
through impact-map.yaml: those modules become INDIRECT.

Usage:  python backend/ci/tia/build_dep_graph.py --repo web=../_app/web --repo api=../_app/api --out out/dep-graph.json
The graph can be rebuilt every run (cheap) or nightly and cached as an artifact.
"""
from __future__ import annotations

import argparse
import posixpath
import re
import sys
from collections import defaultdict
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles are cp1252
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import write_json  # noqa: E402

TS_IMPORT = re.compile(r"""(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}/[^'"]+)['"]|import\(\s*['"](\.{1,2}/[^'"]+)['"]\s*\)""")
PROJ_REF = re.compile(r'<ProjectReference\s+Include="([^"]+)"', re.I)
SKIP_DIRS = {"node_modules", "dist", "bin", "obj", ".git", ".angular"}


def _walk(root: Path, suffix: str):
    for p in root.rglob(f"*{suffix}"):
        if not SKIP_DIRS.intersection(p.relative_to(root).parts):
            yield p


def ts_graph(root: Path) -> dict[str, list[str]]:
    files = {p.relative_to(root).as_posix() for p in _walk(root, ".ts")}
    reverse: dict[str, set[str]] = defaultdict(set)
    for rel in files:
        text = (root / rel).read_text(encoding="utf-8", errors="replace")
        for a, b in TS_IMPORT.findall(text):
            target = posixpath.normpath(posixpath.join(posixpath.dirname(rel), a or b))
            for cand in (target + ".ts", target + "/index.ts", target):
                if cand in files:
                    reverse[cand].add(rel)
                    break
    return {k: sorted(v) for k, v in reverse.items()}


def cs_graph(root: Path) -> dict[str, list[str]]:
    reverse: dict[str, set[str]] = defaultdict(set)
    for proj in _walk(root, ".csproj"):
        owner = proj.parent.relative_to(root).as_posix()
        text = proj.read_text(encoding="utf-8", errors="replace")
        for inc in PROJ_REF.findall(text):
            target = (proj.parent / inc.replace("\\", "/")).resolve().parent
            try:
                reverse[target.relative_to(root.resolve()).as_posix()].add(owner)
            except ValueError:
                continue  # a reference outside the repo
    return {k: sorted(v) for k, v in reverse.items()}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", action="append", required=True, metavar="KEY=PATH")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    graph: dict = {}
    for spec in a.repo:
        key, _, path = spec.partition("=")
        root = Path(path)
        ts = ts_graph(root)
        cs = cs_graph(root)
        graph[key] = {"files": ts, "projects": cs}
        print(f"[dep-graph] {key}: {len(ts)} imported TS files, {len(cs)} referenced C# projects")
    write_json(a.out, graph)
    return 0


if __name__ == "__main__":
    sys.exit(main())
