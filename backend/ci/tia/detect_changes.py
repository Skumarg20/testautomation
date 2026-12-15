#!/usr/bin/env python3
"""Stage 2 - change detection.

For every app repo deployed in this run, diff the LAST SUCCESSFULLY TESTED commit (from the tia-state branch,
never "HEAD~1") against the DEPLOYED commit and describe each changed file:

    status     A / M / D / R (rename: old_path kept)
    kinds      code | db-schema | db-proc | config | api-contract | dependency
    functions  enclosing function/class names from the diff hunk headers (git's xfuncname, C# driver on .cs)
    detail     e.g. the PackageReference / npm package lines that changed

Usage
    python backend/ci/tia/detect_changes.py \
        --repo web=../_app/web:BASE..HEAD --repo api=../_app/api:BASE..HEAD \
        --out out/changes.json

    BASE may be the literal "none" (no baseline yet) -> the repo is reported as `no_baseline`, impact.py then
    asks for a full regression. BASE == HEAD -> nothing changed in that repo (a redeploy).

Safety: a git failure (unknown sha, shallow clone) is NOT swallowed into "no changes": the repo is reported
with an `error`, and impact.py turns that into GLOBAL (full regression).
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
import tempfile
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles are cp1252
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import write_json  # noqa: E402

CONFIG_FILES = re.compile(
    r"(^|/)(appsettings[^/]*\.json|web\.config|environment[^/]*\.ts|\.env[^/]*|Dockerfile[^/]*|"
    r"docker-compose[^/]*\.ya?ml|nginx[^/]*\.conf|[^/]*\.(helm|k8s)\.ya?ml)$", re.I)
DEPENDENCY_FILES = re.compile(
    r"(^|/)(package\.json|package-lock\.json|yarn\.lock|pnpm-lock\.yaml|angular\.json|tsconfig[^/]*\.json|"
    r"[^/]+\.csproj|packages\.config|Directory\.(Packages|Build)\.props|global\.json|nuget\.config)$", re.I)
CONTRACT_FILES = re.compile(r"(\.proto$|(^|/)(swagger|openapi)[^/]*\.(json|ya?ml)$)", re.I)
SCHEMA_SQL = re.compile(r"^[+-].*\b(CREATE|ALTER|DROP)\s+(TABLE|TYPE|INDEX|VIEW)\b|^[+-].*\bADD\s+\[?\w+\]?\s+\w+", re.I | re.M)
PROC_SQL = re.compile(r"\b(CREATE|ALTER)\s+(OR\s+ALTER\s+)?(PROC|PROCEDURE|FUNCTION)\b", re.I)
ROUTE_LINE = re.compile(r"^[+-]\s*\[(Http(Get|Post|Put|Delete|Patch)|Route)\b", re.M)
HUNK = re.compile(r"^@@ [^@]+ @@ ?(.*)$", re.M)

# git's built-in C# function-name driver for hunk headers; TS/SQL use git's default (first non-indented line)
ATTRIBUTES = "*.cs diff=csharp\n*.ts diff=default\n*.sql diff=default\n"


def git(repo: Path, *args: str, attrs: Path | None = None) -> str:
    cmd = ["git", "-C", str(repo)]
    if attrs:
        cmd += ["-c", f"core.attributesFile={attrs}"]
    res = subprocess.run(cmd + list(args), capture_output=True, text=True, encoding="utf-8", errors="replace")
    if res.returncode != 0:
        raise RuntimeError(f"git {' '.join(args[:3])}: {res.stderr.strip()[:300]}")
    return res.stdout


def classify(path: str, patch: str) -> tuple[list[str], list[str]]:
    kinds: list[str] = []
    detail: list[str] = []
    if CONFIG_FILES.search(path):
        kinds.append("config")
    if DEPENDENCY_FILES.search(path):
        changed = [ln for ln in patch.splitlines()
                   if ln[:1] in "+-" and not ln.startswith(("+++", "---"))
                   and re.search(r'PackageReference|"[@\w/.-]+"\s*:\s*"[~^]?\d|Version=', ln)]
        # a tsconfig/angular.json/csproj edit that touches no version line is still config-level, not a bump
        kinds.append("dependency" if changed or path.endswith(("lock.json", ".lock", "lock.yaml")) else "config")
        detail += [ln.strip()[:160] for ln in changed[:20]]
    if CONTRACT_FILES.search(path):
        kinds.append("api-contract")
    if path.lower().endswith(".cs") and ROUTE_LINE.search(patch):
        kinds.append("api-contract")
        detail += [m.group(0).strip()[:160] for m in ROUTE_LINE.finditer(patch)][:10]
    if path.lower().endswith(".sql") or "/migrations/" in path.lower():
        if SCHEMA_SQL.search(patch) or "/migrations/" in path.lower():
            kinds.append("db-schema")
        elif PROC_SQL.search(patch) or re.search(r"(usp|sp|fn)_?\w*\.sql$", path, re.I):
            kinds.append("db-proc")
        else:
            kinds.append("db-proc")   # unknown SQL: treat as a proc (module mapping still applies)
    if not kinds:
        kinds.append("code")
    return sorted(set(kinds)), detail


def describe_repo(key: str, path: Path, base: str, head: str, attrs: Path) -> dict:
    out: dict = {"repo": key, "path": str(path), "base": base, "head": head, "files": []}
    if base.lower() in ("", "none", "null"):
        out["no_baseline"] = True
        out["head"] = git(path, "rev-parse", head).strip()
        return out
    try:
        base_sha = git(path, "rev-parse", "--verify", base + "^{commit}").strip()
        head_sha = git(path, "rev-parse", "--verify", head + "^{commit}").strip()
    except RuntimeError as e:
        out["error"] = str(e)
        return out
    out.update(base=base_sha, head=head_sha)
    if base_sha == head_sha:
        out["redeploy"] = True
        return out

    # a rollback (head is an ancestor of base) or a force-push (no common history) still diffs correctly,
    # but the report should say so: tests are run for the files that differ either way.
    is_anc = subprocess.run(["git", "-C", str(path), "merge-base", "--is-ancestor", base_sha, head_sha]).returncode == 0
    if not is_anc:
        back = subprocess.run(["git", "-C", str(path), "merge-base", "--is-ancestor", head_sha, base_sha]).returncode == 0
        out["history"] = "rollback" if back else "non-linear (force-push or other branch)"

    log = git(path, "log", "--format=%H%x1f%an%x1f%ae%x1f%s", f"{base_sha}..{head_sha}")
    commits = [ln.split("\x1f") for ln in log.splitlines() if ln]
    out["commits"] = [{"sha": c[0][:10], "author": c[1], "subject": c[3][:120]} for c in commits]
    out["authors"] = sorted({c[1] for c in commits})

    names = git(path, "diff", "--name-status", "-M", base_sha, head_sha)
    for line in names.splitlines():
        parts = line.split("\t")
        status, fpath = parts[0][0], parts[-1]
        rec = {"path": fpath, "status": status}
        if status == "R":
            rec["old_path"] = parts[1]
        try:
            patch = git(path, "diff", "-U0", "--no-color", base_sha, head_sha, "--", fpath, attrs=attrs)
        except RuntimeError:
            patch = ""
        rec["kinds"], rec["detail"] = classify(fpath, patch)
        funcs = [h.strip() for h in HUNK.findall(patch) if h.strip()]
        rec["functions"] = list(dict.fromkeys(funcs))[:15]
        rec["lines_changed"] = sum(1 for ln in patch.splitlines()
                                   if ln[:1] in "+-" and not ln.startswith(("+++", "---")))
        out["files"].append(rec)
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--repo", action="append", required=True, metavar="KEY=PATH:BASE..HEAD")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    with tempfile.NamedTemporaryFile("w", suffix=".gitattributes", delete=False) as fh:
        fh.write(ATTRIBUTES)
        attrs = Path(fh.name)

    repos = []
    for spec in a.repo:
        m = re.match(r"^([\w-]+)=(.+):([^:]*)\.\.([^:]+)$", spec)
        if not m:
            ap.error(f"bad --repo {spec!r}; expected KEY=PATH:BASE..HEAD")
        key, path, base, head = m.groups()
        r = describe_repo(key, Path(path), base, head, attrs)
        repos.append(r)
        state = ("ERROR " + r["error"]) if r.get("error") else \
                "no baseline" if r.get("no_baseline") else \
                "redeploy, no change" if r.get("redeploy") else f"{len(r['files'])} file(s)"
        print(f"[changes] {key}: {r['base'][:10]}..{r['head'][:10]} -> {state}")

    write_json(a.out, {"repos": repos})
    return 0


if __name__ == "__main__":
    sys.exit(main())
