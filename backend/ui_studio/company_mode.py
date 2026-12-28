"""Run in the QA's own company (Run screen > "Where do the tests run?").

Two ways, the QA picks one before Run:
  * "qa" (the default, as before): every test opens its own QA test company (QA Garment for a garment test, QA GST
    Chemist for a chemist test ...). Nothing of the QA's own companies is touched.
  * "mine": the QA names one company of their MargBooks login (and its trade, and whether it is GST registered).
    Each test is checked first: a test that needs another trade (barcode of a garment company, patient of a chemist),
    a GST company when the QA's is not, or two companies, is skipped with the reason, because it would fail for that
    reason and not because of a MargBooks bug. "run_all" runs those too (the QA's choice; they are marked).
    The tests that run open the QA's company in place of their QA company ($COMPANY_MAP, lib/qaCompany.ts), save
    their QA_... records there and change Control Room settings there (put back at the end of each test).
The QA sees all of this (plan()) before the run starts.
"""
from __future__ import annotations

import re

from framework import qa_company

TRADE_LABEL = {"chemist": "Chemist", "pharma": "Pharma distribution", "billing": "Billing / General",
               "grocery": "Grocery", "garment": "Garment", "mobile": "Mobile", "computer": "Computer hardware",
               "automobile": "Automobile"}
GENERAL = "billing"


def trade_of(company: str) -> str:
    """The trade of a QA test company ('' for another company)."""
    co = " ".join(str(company or "").split())
    for t, c in qa_company.BY_TRADE.items():
        if co in (c, qa_company.GST_BY_TRADE[t]):
            return t
    return ""


def is_gst(company: str) -> bool:
    return str(company or "").strip().startswith("QA GST ")


def guess_trade(name: str) -> str:
    """A first guess of a company's trade from its name (the QA can change it)."""
    n = str(name or "").lower()
    for t, words in (("chemist", ("chemist", "medical", "medicos", "pharmacy")), ("pharma", ("pharma", "distribut")),
                     ("garment", ("garment", "cloth", "textile", "fashion", "apparel")),
                     ("mobile", ("mobile", "phone", "telecom")), ("computer", ("computer", "laptop", "hardware")),
                     ("automobile", ("auto", "motor", "spare")), ("grocery", ("grocery", "kirana", "mart", "store"))):
        if any(w in n for w in words):
            return t
    return GENERAL


def _test_companies() -> list[str]:
    names = set(qa_company.BY_TRADE.values()) | set(qa_company.GST_BY_TRADE.values())
    return sorted(names, key=len, reverse=True)


def companies_used(case: dict) -> list[str]:
    """The QA test companies a case's script opens, in the order it first names them."""
    from ui_studio import testdata
    text = testdata._spec_text(case)
    code = testdata._code_only(text) if case.get("pw_spec") or case.get("direct_code") else text
    hits: dict[str, int] = {}
    for name in _test_companies():
        m = re.search(r"""['"`]""" + re.escape(name) + r"""['"`]""", code)
        if m:
            hits[name] = m.start()
    if not hits:
        co = testdata.company_of(text, str(case.get("company") or (case.get("ver") or {}).get("company") or "")).strip()
        if trade_of(co):
            hits[co] = 0
    for st in case.get("steps") or []:                 # a Studio step case: its use_company steps
        if st.get("action") == "use_company" and trade_of(str(st.get("value") or "")):
            hits.setdefault(" ".join(str(st["value"]).split()), 10 ** 9)
    return sorted(hits, key=lambda n: hits[n])


# What only a company of that trade has: a script that opens a trade company but uses none of these is an ordinary
# billing / accounting test that happens to be written in that company, and runs in any company.
FEATURES = {
    "chemist": r"patient|\bsalt|doctor|schedule\s*h|\bbatch|expiry|\bdrug|narcotic|prescription|\bmfg\b|manufactur",
    "garment": r"variant|\bsize\b|colou?r|barcode|\bdesign\b|parameter",
    "mobile": r"\bimei|serial",
    "computer": r"serial|warranty",
    "automobile": r"vehicle|chassis|engine\s*no|part\s*no|parameter",
    "grocery": r"\bloose\b|weigh|\bscale\b",
}
FEATURES["pharma"] = FEATURES["chemist"] + r"|division"


def trade_features(case: dict) -> set[str]:
    """The trades whose own screens or fields the case's script uses (FEATURES), read from its code."""
    from ui_studio import testdata
    text = testdata._spec_text(case)
    code = testdata._code_only(text) if case.get("pw_spec") or case.get("direct_code") else text
    return {t for t, rx in FEATURES.items() if re.search(rx, code, re.I)}


def _company_groups(used: list[str]) -> list[list[str]]:
    """The companies grouped by trade: a GST and a non-GST twin of one trade count as one company."""
    groups: dict[str, list[str]] = {}
    for co in used:
        groups.setdefault(trade_of(co), []).append(co)
    return list(groups.values())


def check(case: dict, mine: str, trade: str, gst: bool, second: str = "") -> dict:
    """What happens to one case in the QA's company: {"verdict": "run" | "skip", "why", "map": {QA co: target},
    "companies", "trades"}."""
    if not case.get("pw_spec") and not case.get("direct_code"):
        return {"verdict": "skip", "why": "a Studio step test: only Playwright scripts run in your own company",
                "map": {}, "companies": [], "trades": []}
    used = companies_used(case)
    trades = sorted({trade_of(c) for c in used if trade_of(c)})
    groups = _company_groups(used)
    cmap: dict[str, str] = {}
    why = ""
    if len(groups) >= 2:
        if second:
            for co in groups[0]:
                cmap[co] = mine
            for g in groups[1:]:
                for co in g:
                    cmap[co] = second
        else:
            why = (f"it compares two companies ({' and '.join(g[0] for g in groups)}): give a second company "
                   "to run it")
            for co in used:
                cmap[co] = mine
    else:
        for co in used:
            cmap[co] = mine
    if not why:
        feats = trade_features(case)
        need = [t for t in trades if t != GENERAL and t in feats]
        if need and trade not in need:
            why = f"it needs a {' / '.join(TRADE_LABEL.get(t, t) for t in need)} company (yours: {TRADE_LABEL.get(trade, trade)})"
        elif any(is_gst(c) for c in used) and not gst:
            why = "it checks GST (tax), so it needs a GST-registered company"
    return {"verdict": "skip" if why else "run", "why": why, "map": cmap, "companies": used, "trades": trades}


WARNINGS = [
    "The tests save their own records in your company (parties, items, bills, vouchers named QA_…). Many delete "
    "them at the end, some keep them.",
    "Control Room settings a test needs are changed in your company and put back when the test ends. If a run is "
    "stopped half-way, the next run puts them back before its first test.",
    "A test made for another trade, or for a GST company when yours is not, fails for that reason and not because "
    "of a MargBooks bug: such tests are skipped unless you tick “Run them anyway”.",
    "Missing test data (parties, items, ledgers the tests use) is created in your company before the first test.",
]


def opts_of(o: dict | None) -> dict:
    """The run's company choice from the Run request (missing or 'qa': the QA test companies, as before)."""
    o = o or {}
    mine = " ".join(str(o.get("company") or "").split())
    if str(o.get("company_mode") or "qa") != "mine" or not mine:
        return {"mode": "qa"}
    trade = str(o.get("company_trade") or "") or guess_trade(mine)
    return {"mode": "mine", "company": mine, "trade": trade if trade in TRADE_LABEL else GENERAL,
            "gst": bool(o.get("company_gst")), "second": " ".join(str(o.get("company2") or "").split()),
            "run_all": bool(o.get("run_all"))}


def plan(cases: list[dict], o: dict) -> dict:
    """What the Run screen shows before the run: per case run / skip and why, and what running in the QA's company
    does."""
    c = opts_of(o)
    if c["mode"] != "mine":
        return {"mode": "qa", "cases": [], "run": len(cases), "skip": 0, "warnings": []}
    out = []
    for case in cases:
        r = check(case, c["company"], c["trade"], c["gst"], c["second"])
        out.append({"id": case["id"], "display_id": case.get("display_id") or case["id"], "name": case.get("name", ""),
                    "verdict": r["verdict"], "why": r["why"], "companies": r["companies"],
                    "anyway": bool(r["verdict"] == "skip" and c["run_all"] and (case.get("pw_spec") or case.get("direct_code")))})
    n_skip = sum(1 for x in out if x["verdict"] == "skip" and not x["anyway"])
    return {"mode": "mine", "company": c["company"], "trade": c["trade"], "trade_label": TRADE_LABEL[c["trade"]],
            "gst": c["gst"], "second": c["second"], "run_all": c["run_all"], "cases": out,
            "run": len(out) - n_skip, "skip": n_skip, "anyway": sum(1 for x in out if x["anyway"]),
            "warnings": WARNINGS}


def apply(case: dict, c: dict) -> tuple[bool, str, dict]:
    """For a 'mine' run: (runs?, why skipped, env for its script). The case is changed in place so the Studio's
    browser slot, test data and recorded scripts use the QA's company."""
    r = check(case, c["company"], c["trade"], c["gst"], c["second"])
    if r["verdict"] == "skip" and not (c["run_all"] and (case.get("pw_spec") or case.get("direct_code"))):
        return False, r["why"], {}
    cmap = r["map"]
    case["company"] = c["company"]
    case["_run_company"] = c["company"]
    case["_company_map"] = cmap
    case["_risky"] = r["why"]
    for st in case.get("steps") or []:
        if st.get("action") == "use_company":
            st["value"] = cmap.get(" ".join(str(st.get("value") or "").split()), c["company"])
    return True, "", env_for(c, cmap)


def env_for(c: dict, cmap: dict) -> dict:
    """The script's environment: its QA companies open the QA's company, which is a test company for this run only;
    no QA company is created."""
    env = {"STUDIO_RUN_COMPANY": c["company"], "STUDIO_COMPANY": c["company"], "QA_AUTO_COMPANY": "0"}
    if cmap:
        env["COMPANY_MAP"] = ";".join(f"{k}={v}" for k, v in cmap.items())
    else:
        env["COMPANY_MAP"] = f"{c['company']}={c['company']}"   # still a test company of this run (writes allowed)
    return env
