#!/usr/bin/env python3
"""Readiness check before any test runs: every URL must answer 2xx/3xx.

    python backend/ci/tia/health_check.py --url https://accounts.margbooks.com --url https://books5.margbooks.com \
        [--tries 20] [--wait 30]

Exit 1 after tries x wait seconds (default 10 min): the environment is down, no test is started.
Optional --expect-version <sha> --version-url <url>: the deployed build must report this commit (when the app
exposes one), so the run never tests an old build by mistake.
"""
from __future__ import annotations

import argparse
import ssl
import sys
import time
import urllib.error
import urllib.request

sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def status(url: str) -> int:
    ctx = ssl.create_default_context()
    req = urllib.request.Request(url, headers={"User-Agent": "tia-health-check"})
    try:
        with urllib.request.urlopen(req, timeout=15, context=ctx) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:
        return 0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", action="append", required=True)
    ap.add_argument("--tries", type=int, default=20)
    ap.add_argument("--wait", type=int, default=30)
    ap.add_argument("--version-url")
    ap.add_argument("--expect-version")
    a = ap.parse_args()
    for url in a.url:
        for i in range(1, a.tries + 1):
            code = status(url)
            if 200 <= code < 400:
                print(f"[health] ready: {url} (HTTP {code})")
                break
            print(f"[health] waiting for {url} (HTTP {code or 'no answer'}), try {i}/{a.tries}")
            if i == a.tries:
                print(f"[health] {url} not ready after {a.tries * a.wait // 60} min - environment down, no tests run")
                return 1
            time.sleep(a.wait)
    if a.version_url and a.expect_version:
        body = urllib.request.urlopen(a.version_url, timeout=15).read().decode("utf-8", "replace")
        if a.expect_version[:7] not in body:
            print(f"[health] deployed version does not contain {a.expect_version[:10]}: wrong build?")
            return 1
        print(f"[health] deployed version matches {a.expect_version[:10]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
