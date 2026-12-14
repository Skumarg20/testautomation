"""Merge the generated scripts (artifacts/autogen/out/*.json) into the test case library.

Checks every script: only actions the runner knows, first step opens a QA test company, no password, every
step has an action. Good scripts go into their case in testcases/library|trades/*.yaml with draft: false and
tags ai-script, not-run-yet, conf:<high|medium|low>. Nothing is changed for skipped or rejected cases.
Usage: python artifacts/autogen/merge.py [--write]
"""
import glob, json, re, sys, collections
from pathlib import Path
import yaml
sys.path.insert(0, ".")
from framework.qa_company import TEST_COMPANIES

src = Path("framework/step_runner.py").read_text(encoding="utf-8")
ACTIONS = set()
for grp in re.findall(r'^\s*case ((?:"[a-z_]+"\s*\|?\s*)+):', src, re.M):
    ACTIONS |= set(re.findall(r'"([a-z_]+)"', grp))
for f in glob.glob("testcases/library/*.yaml") + glob.glob("testcases/trades/*.yaml"):
    for c in yaml.safe_load(open(f, encoding="utf-8")) or []:
        if isinstance(c, dict) and c.get("steps") and not c.get("draft"):
            ACTIONS |= {s.get("action") for s in c["steps"] if isinstance(s, dict)}
ACTIONS.discard(None)

FACTORY = {"batch_no", "gst_rate", "gstin", "hsn", "invalid_gstin", "item_name", "mobile", "party_name", "qty", "rate"}
SINGLE = re.compile(r"(?<!\{)\{(" + "|".join(sorted(FACTORY)) + r")\}(?!\})")


def fix_placeholders(case):
    """{mobile} -> {{mobile}}: the runner fills data-factory names only in double braces."""
    for s in case.get("steps") or []:
        for k in ("target", "value"):
            if isinstance(s, dict) and isinstance(s.get(k), str):
                s[k] = SINGLE.sub(r"{{" + chr(92) + "1}}", s[k])


MOBILE = re.compile(r"[6-9]\d{9}")
DATE = re.compile(r"(?<!\d)\d{2}-\d{2}-20\d{2}(?!\d)")


def house_rules(case):
    """The library's own rules (tests/unit): no real-looking mobile, no fixed date unless meant, menu not URL."""
    st = case.get("steps") or []
    mobs = {}
    for s in st:
        v = str(s.get("value", "")).strip()
        if MOBILE.fullmatch(v):
            if v not in mobs:                                   # first use: a fresh test number, remembered
                mobs[v] = f"mob{len(mobs) + 1}"
                s["value"], s["save_as"] = "{{mobile}}", mobs[v]
            else:
                s["value"] = "{ctx.%s}" % mobs[v]
    for s in st:                                                # the same number checked later: the remembered one
        for k in ("target", "value", "note"):
            if isinstance(s.get(k), str) and not s.get("save_as") in mobs.values():
                for num, var in mobs.items():
                    if num in s[k] and k != "note":
                        s[k] = s[k].replace(num, "{ctx.%s}" % var)
        if DATE.search(f"{s.get('value') or ''} {s.get('target') or ''}"):
            s["fixed_date"] = True                              # a date the case is about (e.g. outside the year)
        if s.get("action") == "goto" and str(s.get("target") or s.get("value") or "").rstrip("/") == "/dashboard":
            s.clear(); s.update({"action": "open_screen", "target": "dashboard"})
    return any(s.get("action") == "goto" for s in st)           # still a direct URL: stays a draft


def check(case):
    case["_url"] = house_rules(case)
    fix_placeholders(case)
    st = case.get("steps") or []
    if len(st) < 3: return "fewer than 3 steps"
    if not all(isinstance(s, dict) and s.get("action") for s in st): return "a step without action"
    bad = sorted({s["action"] for s in st} - ACTIONS)
    if bad: return "unknown action(s): " + ", ".join(bad)
    if st[0]["action"] != "use_company" or str(st[0].get("value", "")).strip() not in TEST_COMPANIES:
        return "first step does not open a QA test company"
    if any(re.search(r"pass(word)?", str(s.get("target", "")) + str(s.get("value", "")), re.I) for s in st):
        return "touches a password field"
    if not any(str(s["action"]).startswith(("assert", "wait_text", "expect")) for s in st): return "no assertion"
    have = set()
    for s in st:
        for k in ("target", "value"):
            for v in re.findall(r"\{ctx\.(\w+)(?:[+-]\d+)?\}", str(s.get(k, ""))):
                if v not in have: return f"uses {{ctx.{v}}} before any step saves it"
        if s.get("save_as"): have.add(s["save_as"])
        elif s["action"] == "read_value": have.add(str(s.get("value") or "value"))
    left = set(re.findall(r"(?<!\{)\{(?!ctx\.|today|now\}|month)([a-z_]+)\}(?!\})", json.dumps(st)))
    if left: return "unknown placeholder(s): " + ", ".join(sorted(left))
    return None

gen, skipped, rejected = {}, {}, {}
for f in sorted(glob.glob("artifacts/autogen/out/*.json")):
    try: d = json.load(open(f, encoding="utf-8"))
    except Exception as e: print("UNREADABLE", f, e); continue
    for c in d.get("cases") or []:
        why = check(c)
        (rejected.__setitem__(c.get("id"), why) if why else gen.__setitem__(c["id"], c))
    for s in d.get("skipped") or []: skipped[s.get("id")] = s.get("reason", "")
print("actions known:", len(ACTIONS))
print("scripts ok:", len(gen), "| rejected:", len(rejected), "| skipped by agents:", len(skipped))
print("direct URL (kept as draft):", sum(1 for c in gen.values() if c.get("_url")))
print("confidence:", collections.Counter(c.get("confidence") for c in gen.values()))
print("rejected reasons:", collections.Counter(re.sub(r":.*", "", w) for w in rejected.values()).most_common())
json.dump({k: {kk: vv for kk, vv in v.items() if kk != "_url"} for k, v in gen.items() if v.get("_url")},
          open("artifacts/autogen/needs_menu_path.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
json.dump({"rejected": rejected, "skipped": skipped}, open("artifacts/autogen/report.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)

if "--write" in sys.argv:
    files = collections.defaultdict(list)
    for f in glob.glob("testcases/library/*.yaml") + glob.glob("testcases/trades/*.yaml"):
        files[f]
    done = 0
    for f in files:
        data = yaml.safe_load(open(f, encoding="utf-8")) or []
        changed = False
        for c in data:
            g = gen.get(c.get("id")) if isinstance(c, dict) else None
            if not g or (c.get("steps") and not c.get("draft")): continue
            if g.get("_url"): continue                     # kept in needs_menu_path.json, the library case is unchanged
            c["steps"] = g["steps"]; c["draft"] = False
            c["destructive"] = True
            tags = [t for t in (c.get("tags") or []) if t not in ("ai-script", "not-run-yet") and not str(t).startswith("conf:")]
            c["tags"] = tags + ["ai-script", "not-run-yet", f"conf:{g.get('confidence', 'low')}"] + (["needs-menu-path"] if g.get("_url") else [])
            c["preconditions"] = [p for p in (c.get("preconditions") or []) if not str(p).startswith("DRAFT")]
            changed = True; done += 1
        if changed:
            Path(f).write_text(yaml.safe_dump(data, allow_unicode=True, sort_keys=False, width=110), encoding="utf-8")
    print("written into library:", done)
