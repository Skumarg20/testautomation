"""Link every reviewed test case whose Playwright script passed live to its reviewer, a MargBooks Studio user, by email.

    python -m tools.link_reviewers            (from backend/)   -- or: python backend/tools/link_reviewers.py

Reads test-cases/reviewer_links.json  {"cases": {TC: {"email", "sheet", "spec"}}, "reviewers": {email: name}} and:
* a case in test-cases/ (library, trades, saved): its `verification:` block gets reviewed_by: <email>, status verified,
  the passed script (playwright: spec/result/date) and the sheet as source; other keys are kept;
* a case that exists only as a script: added to test-cases/library/reviewed_playwright.yaml (no Studio steps);
* the script is added to test-scripts/server-tests.txt, so it is shipped to the server (Dockerfile keeps only those).
Run it again after new results: it changes only what differs. Each YAML file is checked to still parse before it is saved.
"""
from __future__ import annotations

import datetime
import json
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
LINKS = ROOT / "test-cases" / "reviewer_links.json"
NEW_FILE = ROOT / "test-cases" / "library" / "reviewed_playwright.yaml"
SERVER_LIST = ROOT / "test-scripts" / "server-tests.txt"
TODAY = datetime.date.today().isoformat()
_ID = re.compile(r"^- id: (\S+)\s*$")


def _verification(old: dict, link: dict) -> dict:
    v = dict(old or {})
    v["status"] = v.get("status") if v.get("status") in ("verified", "corrected") else "verified"
    v["reviewed_by"] = link["email"]
    pw = dict(v.get("playwright") or {})
    pw["spec"] = "test-scripts/" + link["spec"]
    pw["result"] = "passed"
    pw.setdefault("date", v.get("date") or TODAY)
    v["playwright"] = pw
    v.setdefault("date", TODAY)
    v["source"] = f"{link['sheet']} (reviewed by {link['email']}; the Playwright script passed in the live app)"
    return v


def _dump_block(v: dict) -> list[str]:
    text = yaml.safe_dump({"verification": v}, sort_keys=False, allow_unicode=True, width=200)
    return ["  " + ln for ln in text.rstrip("\n").split("\n")]


def _apply_file(f: Path, links: dict, done: set) -> int:
    lines = f.read_text(encoding="utf-8").split("\n")
    starts = [i for i, ln in enumerate(lines) if _ID.match(ln)]
    if not starts:
        return 0
    data = {str(c.get("id")): c for c in (yaml.safe_load("\n".join(lines)) or []) if isinstance(c, dict)}
    changed = 0
    for si in reversed(range(len(starts))):            # bottom-up: indexes above stay valid
        start = starts[si]
        tid = _ID.match(lines[start]).group(1)
        if tid not in links or tid in done:
            continue
        done.add(tid)
        end = starts[si + 1] if si + 1 < len(starts) else len(lines)
        old = (data.get(tid) or {}).get("verification") or {}
        new = _verification(old, links[tid])
        if old == new:
            continue
        # drop the old `  verification:` sub-block (the key and its deeper-indented lines), then add the new one at the end
        body = lines[start:end]
        out, skip = [], False
        for ln in body:
            if ln.startswith("  verification:"):
                skip = True
                continue
            if skip and (ln.startswith("   ") or not ln.strip()):
                continue
            skip = False
            out.append(ln)
        while out and not out[-1].strip():
            out.pop()
        tail = [""] if end < len(lines) and not lines[end - 1].strip() else []
        lines[start:end] = out + _dump_block(new) + tail
        changed += 1
    if changed:
        text = "\n".join(lines)
        yaml.safe_load(text)                                # must still parse
        f.write_text(text, encoding="utf-8", newline="\n")
    return changed


def _title(spec: Path, tid: str) -> tuple[str, str]:
    first = spec.read_text(encoding="utf-8").split("\n", 1)[0]
    m = re.match(rf"//\s*{re.escape(tid)}:\s*(.*?)\s*(?:\((P[123])\))?\s*$", first)
    return ((m.group(1) if m else tid) or tid), ((m.group(2) if m and m.group(2) else "P2").lower())


def main() -> int:
    cfg = json.loads(LINKS.read_text(encoding="utf-8"))
    links = cfg["cases"]
    bad = [t for t, v in links.items() if v["email"] not in cfg["reviewers"] or not (ROOT / "test-scripts" / v["spec"]).is_file()]
    if bad:
        print("unknown reviewer or missing script:", bad)
        return 1
    done: set[str] = set()
    changed = 0
    for f in sorted((ROOT / "test-cases").rglob("*.yaml")):
        changed += _apply_file(f, links, done)
    have = yaml.safe_load(NEW_FILE.read_text(encoding="utf-8")) or []
    added = 0
    for tid, link in sorted(links.items()):
        if tid in done:
            continue
        spec = ROOT / "test-scripts" / link["spec"]
        title, pri = _title(spec, tid)
        module = link["spec"].split("/")[1]
        have.append({"id": tid, "module": module, "title": title, "priority": pri, "tags": ["reviewed", "playwright"],
                     "destructive": True, "draft": False,
                     "preconditions": [f"Runs its Playwright script test-scripts/{link['spec']} (no Studio steps)"],
                     "expected": [], "steps": [], "verification": _verification({}, link)})
        added += 1
    if added:
        text = ("# Reviewer-verified cases that exist only as a Playwright script (backend/tools/link_reviewers.py)\n"
                + yaml.safe_dump(have, sort_keys=False, allow_unicode=True, width=200))
        yaml.safe_load(text)
        NEW_FILE.write_text(text, encoding="utf-8", newline="\n")
    listed = [s.strip() for s in SERVER_LIST.read_text(encoding="utf-8").splitlines() if s.strip()]
    more = sorted({v["spec"] for v in links.values()} - set(listed))
    if more:
        SERVER_LIST.write_text("\n".join(listed + more) + "\n", encoding="utf-8", newline="\n")
    print(f"linked in existing cases: {changed} · new script-only cases: {added} · scripts added to server-tests.txt: {len(more)}"
          f" · total linked: {len(links)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
