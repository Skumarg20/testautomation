#!/usr/bin/env python3
"""Load / save the TIA state (last_tested.json, history.json) on the `tia-state` branch of THIS repo.

    python backend/ci/tia/state_git.py load --dir .tia-state
    python backend/ci/tia/state_git.py save --dir .tia-state --message "TIA qa build 42: GO"

Authentication for fetch/push: TIA_STATE_USER + TIA_STATE_TOKEN (Jenkins usernamePassword credential), handed
to git as an http.extraHeader through GIT_CONFIG_* environment variables: never on the command line, never
printed. Without them git uses whatever the agent already has (SSH key, credential helper).

The branch is an orphan branch with two JSON files: small, auditable (`git log tia-state`), and it survives
agent wipes. A push race with another run is retried with a rebase (the files are rewritten whole, the last
writer wins, which is fine: history only ever grows and the baseline is per environment).
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
BRANCH = "tia-state"


def git_env() -> dict:
    e = dict(os.environ, GIT_TERMINAL_PROMPT="0")
    user, tok = os.environ.get("TIA_STATE_USER", ""), os.environ.get("TIA_STATE_TOKEN", "")
    if tok:
        b64 = base64.b64encode(f"{user or 'x-access-token'}:{tok}".encode()).decode()
        e.update(GIT_CONFIG_COUNT="1", GIT_CONFIG_KEY_0="http.extraHeader", GIT_CONFIG_VALUE_0=f"Authorization: Basic {b64}")
    return e


def git(*args: str, cwd: str | Path | None = None, check: bool = True) -> subprocess.CompletedProcess:
    r = subprocess.run(["git", *args], cwd=cwd, env=git_env(), capture_output=True, text=True)
    if check and r.returncode:
        raise SystemExit(f"[state] git {args[0]} failed: {r.stderr.strip()[:300]}")
    return r


def load(d: Path) -> None:
    if d.exists():
        git("worktree", "remove", "--force", str(d), check=False)
        shutil.rmtree(d, ignore_errors=True)
    git("worktree", "prune", check=False)
    if git("ls-remote", "--exit-code", "origin", BRANCH, check=False).returncode == 0:
        git("fetch", "--quiet", "--depth=1", "origin", BRANCH)
        git("worktree", "add", "--quiet", "--detach", str(d), "FETCH_HEAD")
        print(f"[state] loaded {BRANCH}")
    else:
        git("worktree", "add", "--quiet", "--detach", str(d))
        git("checkout", "--quiet", "--orphan", BRANCH, cwd=d)
        git("rm", "-rfq", ".", cwd=d, check=False)
        (d / "last_tested.json").write_text("{}\n", encoding="utf-8")
        print(f"[state] no {BRANCH} branch yet: starting empty (first run = no baseline = full run)")


def save(d: Path, message: str) -> None:
    git("config", "user.name", "tia-bot", cwd=d)
    git("config", "user.email", "tia-bot@noreply.local", cwd=d)
    git("add", "-A", cwd=d)
    if git("diff", "--cached", "--quiet", cwd=d, check=False).returncode == 0:
        print("[state] nothing to save")
        return
    git("commit", "--quiet", "-m", message, cwd=d)
    for i in range(3):
        if git("push", "--quiet", "origin", f"HEAD:refs/heads/{BRANCH}", cwd=d, check=False).returncode == 0:
            print(f"[state] saved to {BRANCH}")
            return
        git("pull", "--quiet", "--rebase", "-X", "theirs", "origin", BRANCH, cwd=d, check=False)
    raise SystemExit("[state] push to tia-state failed 3 times (credential? branch protection?)")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("action", choices=["load", "save"])
    ap.add_argument("--dir", default=".tia-state")
    ap.add_argument("--message", default="TIA state")
    a = ap.parse_args()
    d = Path(a.dir)
    load(d) if a.action == "load" else save(d, a.message)
    if a.action == "load":
        hist = d / "history.json"
        print(f"[state] last_tested: {json.loads((d / 'last_tested.json').read_text(encoding='utf-8')) if (d / 'last_tested.json').exists() else {}}"
              f"; history: {'yes' if hist.exists() else 'none yet'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
