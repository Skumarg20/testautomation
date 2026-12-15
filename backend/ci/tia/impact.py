#!/usr/bin/env python3
"""Stage 3 - impact analysis: changed files -> modules / features, each DIRECT, INDIRECT or GLOBAL.

    python backend/ci/tia/impact.py --changes out/changes.json [--dep-graph out/dep-graph.json] \
        [--map backend/ci/tia/impact-map.yaml] --mode impacted+smoke --out out/impact.json

Rules (in this order; see the header of impact-map.yaml):
  ignore -> globals -> feature paths -> module paths -> keyword rules -> nearest mapped parent folder ->
  unmapped_policy. Then the dependency graph (callers of a changed file) and depends_on add INDIRECT modules.

Safety first: anything this script cannot explain widens the run (GLOBAL -> full regression), never narrows it.
Every decision carries a reason so the report can say WHY a module was picked.
"""
from __future__ import annotations

import argparse
import posixpath
import sys
from collections import deque
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles are cp1252
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import glob_match, load_map, read_json, write_json  # noqa: E402

LEVEL_RANK = {"GLOBAL": 3, "DIRECT": 2, "INDIRECT": 1}


def split_pat(p: str) -> tuple[str, str]:
    repo, sep, glob = p.partition(":")
    return (repo, glob) if sep else ("*", p)


def pat_hit(repo: str, path: str, patterns: list[str]) -> str | None:
    for p in patterns or ():
        r, g = split_pat(p)
        if (r == "*" or r == repo) and glob_match(path, g):
            return p
    return None


class Impact:
    def __init__(self, cfg: dict):
        self.cfg = cfg
        self.modules: dict[str, dict] = {}
        self.global_reasons: list[dict] = []
        self.unmapped: list[dict] = []
        self.ignored: list[dict] = []
        self.warnings: list[str] = []
        self.file_map: list[dict] = []   # file -> what it hit, for the report's change table

    # ---------------------------------------------------------------- recording
    def mark(self, module: str, level: str, reason: dict, feature: str | None = None) -> None:
        m = self.modules.setdefault(module, {"level": level, "features": set(), "all_features": False, "reasons": []})
        if LEVEL_RANK[level] > LEVEL_RANK[m["level"]]:
            m["level"] = level
        if level == "DIRECT":
            if feature:
                m["features"].add(feature)
            else:
                m["all_features"] = True
        if len(m["reasons"]) < 50:
            m["reasons"].append({**reason, "level": level, **({"feature": feature} if feature else {})})

    def make_global(self, reason: dict) -> None:
        self.global_reasons.append(reason)

    # ---------------------------------------------------------------- one file
    def map_path(self, repo: str, path: str) -> list[tuple[str, str | None, str, str]]:
        """(module, feature|None, rule, confidence) for a path, without fallbacks."""
        hits: list[tuple[str, str | None, str, str]] = []
        for name, mod in (self.cfg.get("modules") or {}).items():
            for fname, feat in (mod.get("features") or {}).items():
                p = pat_hit(repo, path, feat.get("paths", []))
                if p:
                    hits.append((name, fname, p, "path"))
            p = pat_hit(repo, path, mod.get("paths", []))
            if p:
                hits.append((name, None, p, "path"))
        return hits

    def keyword_hits(self, path: str) -> list[tuple[str, str]]:
        low = posixpath.basename(path).lower().replace("_", "").replace("-", "")
        return [(r["module"], w) for r in self.cfg.get("keyword_rules", []) for w in r["words"] if w in low]

    def parent_fallback(self, repo: str, path: str) -> tuple[list[str], str] | None:
        d = posixpath.dirname(path)
        ext = posixpath.splitext(path)[1]          # keep the extension: rules are often "<folder>/*.ts"
        while d:
            probe = d + "/__tia_probe__" + ext
            mods = sorted({h[0] for h in self.map_path(repo, probe)})
            if mods:
                return mods, d
            d = posixpath.dirname(d)
        return None

    def add_file(self, repo: str, f: dict) -> None:
        path = f["path"]
        base = {"repo": repo, "file": path}
        row = {**base, "status": f.get("status"), "kinds": f.get("kinds", []), "functions": f.get("functions", [])[:5]}
        self.file_map.append(row)

        if pat_hit(repo, path, self.cfg.get("ignore", [])):
            row["result"] = "ignored"
            self.ignored.append(base)
            return

        g = pat_hit(repo, path, self.cfg.get("globals", []))
        if g:
            row["result"] = "GLOBAL"
            self.make_global({**base, "rule": g, "why": "shared core / framework path"})
            return

        kind_policy = self.cfg.get("kinds", {})
        for k in f.get("kinds", []):
            if kind_policy.get(k) == "global":
                row["result"] = "GLOBAL"
                self.make_global({**base, "rule": f"kind:{k}", "why": f"{k} change", "detail": f.get("detail", [])[:5]})
                return

        hits = self.map_path(repo, path)
        # a rename counts for both the old and the new place
        if f.get("old_path"):
            hits += self.map_path(repo, f["old_path"])
        if hits:
            row["result"] = sorted({f"{m}{'/' + ft if ft else ''}" for m, ft, _, _ in hits})
            for m, ft, rule, conf in hits:
                self.mark(m, "DIRECT", {**base, "rule": rule, "confidence": conf,
                                        "functions": f.get("functions", [])[:5]}, ft)
            return

        kw = self.keyword_hits(path)
        if kw:
            row["result"] = sorted({m for m, _ in kw}) + ["(keyword)"]
            for m, w in kw:
                self.mark(m, "DIRECT", {**base, "rule": f"keyword:{w}", "confidence": "keyword"})
            self.warnings.append(f"{repo}:{path} mapped only by keyword - add a path rule to impact-map.yaml")
            return

        fb = self.parent_fallback(repo, path)
        self.unmapped.append({**base, "fallback": f"parent folder {fb[1]} -> {fb[0]}" if fb else self.cfg.get("unmapped_policy", "full")})
        if fb:
            row["result"] = fb[0] + ["(parent folder)"]
            for m in fb[0]:
                self.mark(m, "INDIRECT", {**base, "rule": f"parent:{fb[1]}", "confidence": "fallback"})
            return
        policy = self.cfg.get("unmapped_policy", "full")
        row["result"] = "UNMAPPED"
        if policy == "report":
            return
        if policy == "full":
            self.make_global({**base, "rule": "unmapped", "why": "no rule maps this file (unmapped_policy: full)"})
        else:
            for name, mod in (self.cfg.get("modules") or {}).items():
                if any(split_pat(p)[0] in (repo, "*") for p in mod.get("paths", [])):
                    self.mark(name, "INDIRECT", {**base, "rule": "unmapped:smoke+indirect", "confidence": "fallback"})

    # ---------------------------------------------------------------- dependency graph (Phase 2)
    def add_callers(self, repo: str, path: str, graph: dict, max_depth: int = 4) -> None:
        g = graph.get(repo) or {}
        files, projects = g.get("files", {}), g.get("projects", {})
        seen, q = {path}, deque([(path, 0)])
        while q:
            cur, d = q.popleft()
            if d >= max_depth:
                continue
            for caller in files.get(cur, []):
                if caller in seen:
                    continue
                seen.add(caller)
                q.append((caller, d + 1))
                for m, ft, rule, _ in self.map_path(repo, caller):
                    self.mark(m, "INDIRECT", {"repo": repo, "file": path, "rule": f"imported by {caller}", "confidence": "graph"})
        # C#: the project that holds the file, then every project that references it (transitively)
        own = max((p for p in projects if path.startswith(p + "/")), key=len, default=None)
        pq, pseen = deque([own] if own else []), set()
        while pq:
            p = pq.popleft()
            for ref in projects.get(p, []):
                if ref in pseen:
                    continue
                pseen.add(ref)
                pq.append(ref)
                for m, ft, rule, _ in self.map_path(repo, ref + "/__tia_probe__.cs"):
                    self.mark(m, "INDIRECT", {"repo": repo, "file": path, "rule": f"project {ref} references {own}", "confidence": "graph"})

    # ---------------------------------------------------------------- depends_on
    def propagate(self, depth: int) -> None:
        mods = self.cfg.get("modules") or {}
        frontier = {m for m, v in self.modules.items() if v["level"] == "DIRECT"}
        for _ in range(depth):
            nxt = set()
            for name, mod in mods.items():
                hit = frontier.intersection(mod.get("depends_on") or [])
                if hit and name not in frontier:
                    if name not in self.modules or self.modules[name]["level"] == "INDIRECT":
                        self.mark(name, "INDIRECT", {"rule": f"depends_on {sorted(hit)}", "confidence": "map"})
                    nxt.add(name)
            frontier = nxt
            if not frontier:
                break


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--changes", required=True)
    ap.add_argument("--map", default=None)
    ap.add_argument("--dep-graph", default=None)
    ap.add_argument("--mode", default="impacted+smoke", choices=["impacted-only", "impacted+smoke", "full"])
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    cfg = load_map(a.map)
    changes = read_json(a.changes, {"repos": []})
    graph = read_json(a.dep_graph, {}) if a.dep_graph else {}
    imp = Impact(cfg)
    total_files = 0

    for r in changes["repos"]:
        key = r["repo"]
        if r.get("error"):
            imp.make_global({"repo": key, "rule": "git-error", "why": f"change detection failed: {r['error']}"})
            continue
        if r.get("no_baseline"):
            imp.make_global({"repo": key, "rule": "no-baseline", "why": "no last-tested commit stored yet (first run)"})
            continue
        if r.get("history"):
            imp.warnings.append(f"{key}: {r['history']} between {r['base'][:10]} and {r['head'][:10]}")
        for f in r.get("files", []):
            total_files += 1
            imp.add_file(key, f)
            if graph and f["path"] not in {u["file"] for u in imp.ignored}:
                imp.add_callers(key, f["path"], graph)

    imp.propagate(int(cfg.get("selection", {}).get("indirect_depth", 2)))

    effective = a.mode
    if imp.global_reasons:
        effective = "full"
    elif total_files == 0 and a.mode != "full":
        effective = "smoke-only"   # a redeploy of the same commits: environment check only
        imp.warnings.append("no code change since the last tested deployment: running smoke only")

    out = {
        "requested_mode": a.mode,
        "effective_mode": effective,
        "files_changed": total_files,
        "global_reasons": imp.global_reasons,
        "modules": {m: {**v, "features": sorted(v["features"])} for m, v in sorted(imp.modules.items())},
        "unmapped": imp.unmapped,
        "ignored": imp.ignored,
        "warnings": imp.warnings,
        "file_map": imp.file_map,
        "repos": [{k: r.get(k) for k in ("repo", "base", "head", "authors", "commits", "history", "error", "no_baseline", "redeploy")}
                  for r in changes["repos"]],
    }
    write_json(a.out, out)
    lv = {m: v["level"] for m, v in out["modules"].items()}
    print(f"[impact] mode {a.mode} -> {effective}; {total_files} file(s); modules {lv}; "
          f"{len(imp.unmapped)} unmapped; {len(imp.global_reasons)} global reason(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
