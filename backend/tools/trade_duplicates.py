"""Find one logical test case written several times, once per trade (Chemist, Garment, Grocery ...), for review.

    .venv\\Scripts\\python tools\\trade_duplicates.py              -> artifacts/reports/trade_duplicates.html / .csv

Two kinds of group:
  same steps     the same steps (the typed data and the company aside) in two or more trades
  trade variant  the same title once the trade words are taken out, and 70%+ of the steps alike
A group is listed only when its cases are in at least two different trades (a generic "trade:all" case counts as
one): that is a test that could be ONE case run in each trade company, instead of copies kept apart.
Read only: nothing in the test cases is changed.
"""
from __future__ import annotations

import csv
import difflib
import glob
import html
import json
import re
import sys
import time
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "artifacts" / "reports"
TRADE_WORDS = ["chemist", "pharma", "pharmacy", "distribution", "garment", "garments", "grocery", "billing", "general",
               "mobile", "trade", "computer", "hardware", "automobile", "auto", "retail", "wholesale", "gst", "qa",
               "fmcg", "medical", "store", "shop"]
SKIP = {"use_company", "note", "screenshot", "sleep", "wait", "wait_text", "close_popup", "ensure_setting"}
SIMILAR = 0.70


def _trade(case: dict) -> str:
    tags = [str(t)[6:] for t in case.get("tags") or [] if str(t).startswith("trade:")]
    tags = [t for t in tags if t != "all"]
    if tags:
        return tags[0]
    co = next((str(s.get("value") or "") for s in case.get("steps") or [] if s.get("action") == "use_company"), "")
    if co:
        w = [x for x in re.findall(r"[a-z]+", co.lower()) if x not in ("qa", "gst")]
        return w[0] if w else "all"
    return "all"


def _title_key(t: str) -> str:
    w = [x for x in re.findall(r"[a-z0-9]+", str(t or "").lower()) if x not in TRADE_WORDS]
    return " ".join(w)


def _norm(v) -> str:
    v = str(v or "")
    v = re.sub(r"QA_[A-Za-z]+_[A-Za-z0-9_]+", "QA_DATA", v)
    v = re.sub(r"\d+(\.\d+)?", "#", v)
    return re.sub(r"\s+", " ", v).strip().lower()


def _flow(case: dict) -> list[str]:
    out = []
    for s in case.get("steps") or []:
        a = s.get("action")
        if not a or a in SKIP:
            continue
        t = re.sub(r"(?<=[A-Za-z_-])\d+(?=[\"'\]]|$)", "", str(s.get("target") or ""))
        out.append(f"{a}|{_norm(t)}|{_norm(s.get('value'))}")
    return out


def load() -> list[dict]:
    cases = []
    for f in sorted(glob.glob(str(ROOT / "test-cases" / "trades" / "*.yaml")) + glob.glob(str(ROOT / "test-cases" / "library" / "*.yaml"))):
        import yaml
        for c in yaml.safe_load(open(f, encoding="utf-8")) or []:
            if isinstance(c, dict) and c.get("id"):
                cases.append({"id": c["id"], "title": c.get("title") or c.get("name") or "", "trade": _trade(c),
                              "file": str(Path(f).relative_to(ROOT)).replace("\\", "/"), "flow": _flow(c),
                              "module": c.get("module") or "",
                              "expected": " ".join(str(x) for x in c.get("expected") or [])})
    return cases


def groups(cases: list[dict]) -> list[dict]:
    out, used = [], set()
    by_flow = defaultdict(list)
    for c in cases:
        if len(c["flow"]) >= 3:
            by_flow[json.dumps(c["flow"])].append(c)
    for g in by_flow.values():
        if len({c["trade"] for c in g}) >= 2:
            out.append({"kind": "same steps", "score": 1.0, "cases": g})
            used |= {c["id"] for c in g}
    for g in out:                     # same steps, different titles: the steps may not test what each title says
        if len({_title_key(c["title"]) for c in g["cases"]}) == len(g["cases"]):
            g["kind"] = "same steps, different titles"
    # trade variants: nearly the same title once the trade words are out, in the same module, and the same
    # steps (70%+) - or, for a case without steps yet, the same expected result (70%+)
    words = {c["id"]: set(_title_key(c["title"]).split()) for c in cases}
    by_mod = defaultdict(list)
    for c in cases:
        if c["id"] not in used and len(words[c["id"]]) >= 2:
            by_mod[c["module"]].append(c)

    def alike(a, b):
        if a["flow"] and b["flow"]:
            return difflib.SequenceMatcher(None, [x.rsplit("|", 1)[0] for x in a["flow"]],
                                           [x.rsplit("|", 1)[0] for x in b["flow"]], autojunk=False).ratio()
        if a["flow"] or b["flow"]:
            return 0.0
        return difflib.SequenceMatcher(None, _norm(a["expected"]), _norm(b["expected"]), autojunk=False).ratio()

    for mod, g in by_mod.items():
        for i, ref in enumerate(g):
            if ref["id"] in used:
                continue
            keep, scores = [ref], []
            for c in g[i + 1:]:
                if c["id"] in used or c["trade"] in {k["trade"] for k in keep}:
                    continue
                A, B = words[ref["id"]], words[c["id"]]
                j = len(A & B) / len(A | B)
                if j < 0.8:
                    continue
                r = alike(ref, c)
                if r >= SIMILAR or j >= 0.9:          # the same title in another trade is listed even when its steps differ
                    keep.append(c)
                    scores.append(r)
            if len(keep) >= 2:
                low = min(scores)
                out.append({"kind": "trade variant" if low >= SIMILAR else "same title, steps differ",
                            "score": round(low, 2), "cases": keep})
                used |= {c["id"] for c in keep}
    out.sort(key=lambda g: (-len(g["cases"]), g["kind"]))
    return out


def write(gs: list[dict], total: int) -> tuple[Path, Path]:
    OUT.mkdir(parents=True, exist_ok=True)
    cpath, hpath = OUT / "trade_duplicates.csv", OUT / "trade_duplicates.html"
    with open(cpath, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["group", "kind", "steps alike", "trades in group", "case id", "trade", "title", "file"])
        for i, g in enumerate(gs, 1):
            trades = ", ".join(sorted({c["trade"] for c in g["cases"]}))
            for c in g["cases"]:
                w.writerow([i, g["kind"], f"{int(g['score'] * 100)}%", trades, c["id"], c["trade"], c["title"], c["file"]])
    n_cases = sum(len(g["cases"]) for g in gs)
    could_go = sum(len(g["cases"]) - 1 for g in gs)
    rows = []
    for i, g in enumerate(gs, 1):
        trades = sorted({c["trade"] for c in g["cases"]})
        items = "".join(f"<tr><td>{html.escape(c['id'])}</td><td>{html.escape(c['trade'])}</td><td>{html.escape(c['title'])}</td>"
                        f"<td class=h>{html.escape(c['file'])}</td></tr>" for c in g["cases"])
        rows.append(f"<details{' open' if i <= 5 else ''}><summary><b>Group {i}</b> · {html.escape(g['kind'])} · "
                    f"{len(g['cases'])} cases in {len(trades)} trades ({html.escape(', '.join(trades))}) · steps alike "
                    f"{int(g['score'] * 100)}%</summary><table><tr><th>Case</th><th>Trade</th><th>Title</th><th>File</th></tr>"
                    f"{items}</table></details>")
    hpath.write_text(f"""<!DOCTYPE html><html><head><meta charset="utf-8"><title>Test cases repeated per trade</title>
<style>body{{font:14px system-ui,sans-serif;margin:24px;color:#1d2433}}h1{{font-size:20px}}details{{border:1px solid #dde3ea;border-radius:8px;margin:8px 0;padding:8px 12px}}
summary{{cursor:pointer}}table{{border-collapse:collapse;width:100%;margin-top:8px;font-size:13px}}td,th{{border-bottom:1px solid #eef1f4;padding:4px 6px;text-align:left}}.h{{color:#667}}
.k{{display:inline-block;background:#f3f6f9;border-radius:6px;padding:6px 10px;margin-right:8px}}</style></head><body>
<h1>One logical test case repeated per trade – for review</h1>
<p>Made {time.strftime('%d %b %Y %H:%M')} from {total} built-in test cases. Nothing was changed.</p>
<p><span class=k><b>{len(gs)}</b> groups</span><span class=k><b>{n_cases}</b> cases in them</span><span class=k>up to <b>{could_go}</b> could be one case run per trade</span></p>
<p class=h><b>same steps</b>: identical steps (data and company aside) in several trades. <b>same steps, different titles</b>: the
automation is identical but the titles differ - check that the steps really test each title. <b>trade variant</b>: nearly the same
title once the trade words are out, same module, and {int(SIMILAR * 100)}%+ of the steps alike (or of the expected result, for a case
without steps yet). <b>same title, steps differ</b>: the same title in several trades but different steps or expected
result - decide whether it is one test (keep one) or the trades really differ (make the titles say how). Review each group: if the test is the same, keep one case and run it in each trade's company.</p>
{''.join(rows) or '<p>No repeated cases found.</p>'}</body></html>""", encoding="utf-8")
    return cpath, hpath


def main():
    cases = load()
    gs = groups(cases)
    c, h = write(gs, len(cases))
    kinds = defaultdict(int)
    for g in gs:
        kinds[g["kind"]] += 1
    print(f"{len(cases)} cases, {len(gs)} groups ({dict(kinds)}), {sum(len(g['cases']) for g in gs)} cases in them")
    print(c)
    print(h)


if __name__ == "__main__":
    sys.exit(main())
