#!/usr/bin/env python3
"""Stage 2a - which app repos were deployed, at which commit, and what was the last TESTED commit; clone them.

Inputs (all from the environment; set by the Jenkinsfile or by post-deploy-tia.yml):
  TIA_DEPLOYED_REPOS  "web=<sha>,api=<sha>" - the repos this deployment changed (Jenkins parameter
                      DEPLOYED_REPOS, filled by the deploy job). Takes precedence over everything below.
  GITHUB_EVENT_NAME / GITHUB_EVENT_PATH  (GitHub Actions only) repository_dispatch payload:
        {"environment": "qa", "deployed_at": "...", "repos": {"web": "<sha>", "api": "<sha>"}}
  TIA_INPUT_REPO, TIA_INPUT_BASE, TIA_INPUT_TARGET   workflow_dispatch overrides (repo key or "all")
  TIA_APP_REPOS     repo variable, JSON: {"web": "https://github.com/<org>/newmarg-webangular20.git", ...}
  APP_REPOS_TOKEN   read-only token for those repos (passed to git through GIT_CONFIG_* env, never argv)
  APP_REPOS_USER    user name that goes with the token (default x-access-token = GitHub; Bitbucket: x-token-auth,
                    GitLab: oauth2, Azure DevOps: any)
  TIA_ENV           environment name (key in last_tested.json)

    python backend/ci/tia/resolve_targets.py --state .tia-state --workdir _app --out out/targets.txt

Writes out/targets.txt: one `KEY=PATH:BASE..HEAD` per line, the arguments of detect_changes.py / build_dep_graph.py.
The base is the last commit that got a GO on this environment (tia-state/last_tested.json); none -> "none"
(impact.py then runs everything). A manual base overrides it.
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import env, read_json  # noqa: E402

ON_GITHUB = os.environ.get("GITHUB_ACTIONS") == "true"


def say(level: str, msg: str) -> None:
    """GitHub turns ::error:: into an annotation; Jenkins and a terminal just get the plain line."""
    print(f"::{level}::{msg}" if ON_GITHUB else f"[targets] {level.upper()}: {msg}")


def git_env() -> dict:
    e = dict(os.environ)
    tok = os.environ.get("APP_REPOS_TOKEN", "")
    if tok:
        user = os.environ.get("APP_REPOS_USER") or "x-access-token"
        b64 = base64.b64encode(f"{user}:{tok}".encode()).decode()
        if ON_GITHUB:
            # GitHub hides lines after ::add-mask::. Anywhere else this would PRINT the secret, so only here.
            print(f"::add-mask::{b64}")
        e.update(GIT_CONFIG_COUNT="1", GIT_CONFIG_KEY_0="http.extraHeader",
                 GIT_CONFIG_VALUE_0=f"Authorization: Basic {b64}")
    e["GIT_TERMINAL_PROMPT"] = "0"
    return e


def run(*cmd: str, cwd: Path | None = None) -> str:
    r = subprocess.run(cmd, cwd=cwd, env=git_env(), capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f"{' '.join(cmd[:3])}: {r.stderr.strip()[:300]}")
    return r.stdout.strip()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--state", required=True)
    ap.add_argument("--workdir", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()

    urls: dict = json.loads(env("TIA_APP_REPOS") or "{}")
    if not urls:
        say("error", "TIA_APP_REPOS is empty (JSON {repo key: clone URL})")
        return 1
    tenv = env("TIA_ENV", "qa")
    last = (read_json(Path(a.state) / "last_tested.json", {}) or {}).get(tenv, {})

    targets: dict[str, dict] = {}
    deployed = env("TIA_DEPLOYED_REPOS")
    if deployed:
        for part in deployed.replace(";", ",").split(","):
            key, _, sha = part.strip().partition("=")
            if key:
                targets[key.strip()] = {"head": sha.strip() or None, "base": env("TIA_INPUT_BASE") or None}
    elif env("GITHUB_EVENT_NAME") == "repository_dispatch":
        payload = (read_json(env("GITHUB_EVENT_PATH"), {}) or {}).get("client_payload", {})
        for key, sha in (payload.get("repos") or {}).items():
            targets[key] = {"head": sha, "base": None}
    else:
        pick = env("TIA_INPUT_REPO", "all")
        for key in (urls if pick == "all" else [pick]):
            targets[key] = {"head": env("TIA_INPUT_TARGET") or None, "base": env("TIA_INPUT_BASE") or None}

    unknown = set(targets) - set(urls)
    if unknown:
        say("error", f"deployed repo(s) {sorted(unknown)} not in TIA_APP_REPOS {sorted(urls)}")
        return 1

    lines = []
    for key, t in targets.items():
        path = Path(a.workdir) / key
        if not (path / ".git").exists():
            # blob-less partial clone: full history for diff/log, file contents fetched only when needed
            run("git", "clone", "--quiet", "--filter=blob:none", "--no-checkout", urls[key], str(path))
        run("git", "fetch", "--quiet", "origin", *(x for x in (t["head"], t["base"]) if x), cwd=path)
        head = t["head"] or run("git", "rev-parse", "origin/HEAD", cwd=path)
        base = t["base"] or (last.get(key) or {}).get("sha") or "none"
        if base != "none":
            try:
                run("git", "cat-file", "-e", f"{base}^{{commit}}", cwd=path)
            except RuntimeError:
                try:
                    run("git", "fetch", "--quiet", "origin", base, cwd=path)
                except RuntimeError:
                    say("warning", f"{key}: baseline {base[:10]} no longer exists (force-push?) - treated as no baseline")
                    base = "none"
        run("git", "checkout", "--quiet", "--detach", head, cwd=path)  # dep-graph reads the deployed sources
        src = "manual" if t["base"] else ("last GO" if base != "none" else "none")
        print(f"[targets] {key}: base {base[:10]} ({src}) .. head {head[:10]}")
        lines.append(f"{key}={path}:{base}..{head}")

    Path(a.out).parent.mkdir(parents=True, exist_ok=True)
    Path(a.out).write_text("\n".join(lines) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
