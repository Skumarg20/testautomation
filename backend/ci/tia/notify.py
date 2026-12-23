#!/usr/bin/env python3
"""Stage 9 - send the report summary to Slack and/or MS Teams (incoming webhooks), stdlib only.

    SLACK_WEBHOOK_URL=... TEAMS_WEBHOOK_URL=... python backend/ci/tia/notify.py --summary report/summary.json

A missing webhook is skipped, a failing one is logged and does not fail the pipeline (the report is still
published as an artifact). The webhook URL itself is a secret: it is never printed.
Email: point an Outlook/Gmail "connector" at the Teams channel, or add an SMTP step - see the docs.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.request
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows consoles are cp1252
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tia_lib import read_json  # noqa: E402

EMOJI = {"GO": ":white_check_mark:", "NO-GO": ":x:", "INCOMPLETE": ":warning:"}


def headline(s: dict) -> str:
    return f"{s['verdict']} - {s['environment'] or 'deployment'} ({s['stage']} report)"


def facts(s: dict) -> list[tuple[str, str]]:
    c = s["counts"]
    out = [
        ("Result", f"{c.get('passed', 0)} passed, {c.get('failed', 0) + c.get('timedOut', 0)} failed, "
                   f"{c.get('flaky', 0)} flaky, {c.get('not run', 0)} not run"),
        ("Selected", f"{s['selected_required']} of {s['catalog_total']} tests (mode {s['mode']})"),
        ("Impacted", ", ".join(f"{m} ({lv[0]})" for m, lv in s["impacted_modules"].items()) or "none"),
        ("Commits", "; ".join(f"{r['repo']} {str(r.get('base') or '-')[:8]}..{str(r.get('head') or '-')[:8]}" for r in s["repos"])),
    ]
    if s.get("wall_minutes") is not None:
        out.append(("Time", f"{s['wall_minutes']} min (full regression ≈ {s['full_regression_est_minutes_on_shards']} min)"))
    if s["unmapped"]:
        out.append(("Coverage gap", f"{len(s['unmapped'])} unmapped file(s)"))
    return out


def slack_payload(s: dict) -> dict:
    v = s["verdict"].split()[-1]
    fails = "\n".join(f"• `{f['id']}` ({f['module']}, slot {f['slot']}): {(f['error'] or f['status']).splitlines()[0][:120]}"
                      for f in s["failures"][:8]) or "None"
    blocks = [
        {"type": "header", "text": {"type": "plain_text", "text": headline(s)[:150]}},
        {"type": "section", "text": {"type": "mrkdwn", "text": f"{EMOJI.get(v, ':hourglass:')} *{s['why']}*"}},
        {"type": "section", "fields": [{"type": "mrkdwn", "text": f"*{k}*\n{val}"[:1900]} for k, val in facts(s)]},
        {"type": "section", "text": {"type": "mrkdwn", "text": f"*Failures*\n{fails}"[:2900]}},
    ]
    if s.get("run_url"):
        blocks.append({"type": "actions", "elements": [{"type": "button", "text": {"type": "plain_text", "text": "Open report"},
                                                        "url": s["run_url"]}]})
    return {"text": headline(s), "blocks": blocks}


def teams_payload(s: dict) -> dict:
    body = [
        {"type": "TextBlock", "size": "Large", "weight": "Bolder", "text": headline(s),
         "color": "Good" if s["verdict"] == "GO" else "Attention"},
        {"type": "TextBlock", "text": s["why"], "wrap": True},
        {"type": "FactSet", "facts": [{"title": k, "value": v} for k, v in facts(s)]},
    ]
    if s["failures"]:
        body.append({"type": "TextBlock", "wrap": True, "text": "**Failures**\n\n" + "\n\n".join(
            f"- {f['id']} ({f['module']}, slot {f['slot']}): {(f['error'] or f['status']).splitlines()[0][:120]}" for f in s["failures"][:8])})
    card = {"type": "AdaptiveCard", "$schema": "http://adaptivecards.io/schemas/adaptive-card.json", "version": "1.4", "body": body}
    if s.get("run_url"):
        card["actions"] = [{"type": "Action.OpenUrl", "title": "Open report", "url": s["run_url"]}]
    return {"type": "message", "attachments": [{"contentType": "application/vnd.microsoft.card.adaptive", "content": card}]}


def post(url: str, payload: dict, name: str) -> None:
    req = urllib.request.Request(url, data=json.dumps(payload).encode(), headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            print(f"[notify] {name}: HTTP {r.status}")
    except Exception as e:  # never fail the pipeline because a chat hook is down
        print(f"[notify] {name}: FAILED ({type(e).__name__})")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--summary", required=True)
    ap.add_argument("--only-on", default="", help="e.g. 'NO-GO,INCOMPLETE' to stay quiet on GO")
    a = ap.parse_args()
    s = read_json(a.summary)
    if a.only_on and s["verdict"].split()[-1] not in a.only_on.split(","):
        print(f"[notify] {s['verdict']}: quiet (only-on {a.only_on})")
        return 0
    if os.environ.get("SLACK_WEBHOOK_URL"):
        post(os.environ["SLACK_WEBHOOK_URL"], slack_payload(s), "slack")
    if os.environ.get("TEAMS_WEBHOOK_URL"):
        post(os.environ["TEAMS_WEBHOOK_URL"], teams_payload(s), "teams")
    return 0


if __name__ == "__main__":
    sys.exit(main())
