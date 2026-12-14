"""
The name of a recorded test, written like Babu's test cases: the goal, then each step the QA did, then what is
checked, joined by ' → '.

    Exclusive GST → Enable Exclusive GST → Add Taxable Item → Validate Invoice Amount
    Modify Sale Bill By Changing Rate → Open And Create Bill → Open Saved Bill → Change Rate To 110 → Save

suggest(code) reads the recorded script and asks AI for that name (plus a module and a one-line description).
Without AI (switched off, no key, monthly limit) a plain name is built from the script itself, so the Save form is
never empty.
"""
from __future__ import annotations

import re

from ui_studio import state

_ROLE = re.compile(r"getByRole\('(\w+)',\s*\{\s*name:\s*'((?:\\'|[^'])*)'")
_TEXT = re.compile(r"getBy(?:Text|Label|Placeholder)\('((?:\\'|[^'])*)'")
_LOC = re.compile(r"locator\('((?:\\'|[^'])*)'\)")
_HAS = re.compile(r"hasText:\s*(?:/\^?((?:\\.|[^/])*?)\$?/|'((?:\\'|[^'])*)')")
_ACT = re.compile(r"\.(click|dblclick|fill|press|check|uncheck|selectOption)\((?:'((?:\\'|[^'])*)')?")
_EXPECT = re.compile(r"expect\(.*\)\.(?:not\.)?(toBeVisible|toHaveText|toContainText|toHaveValue|toBeChecked)"
                     r"\((?:'((?:\\'|[^'])*)')?")
_NUM_ID = re.compile(r"\d+$")
# a box id: '#txtptmobile98' -> 'ptmobile' -> 'patient mobile'
_PREFIX = ("txt", "btn", "ddl", "chk", "cmb")
_WORDS = {"pt": "patient ", "dr": "doctor "}
_KNOWN = {"unittoenteredvalue": "quantity", "unitfromenteredvalue": "free quantity", "saleprate": "rate",
          "salepurchaserate": "rate", "hosiptalname": "hospital name", "regno": "registration no"}


def _field(sel: str) -> str:
    sel = sel.strip()
    m = re.match(r"#([A-Za-z_-]+?)(?:-\d+)?\d*$", sel)
    if m:
        w = m.group(1).strip("-_")
        for k in _PREFIX:
            if w.lower().startswith(k) and len(w) > len(k):
                w = w[len(k):].strip("-_")
                break
        if w.lower() in _KNOWN:
            return _KNOWN[w.lower()]
        for k, v in _WORDS.items():
            if w.lower().startswith(k) and len(w) > len(k) + 2:
                w = v + w[len(k):]
                break
        w = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", w).replace("-", " ").replace("_", " ")
        return w.strip().lower()
    m = re.match(r"#txt-(\w+?)-\d+$", sel)
    if m:
        return re.sub(r"(?<=[a-z])(?=[A-Z])", " ", m.group(1)).lower()
    return ""


def readable(code: str, limit: int = 70) -> list[str]:
    """The recorded steps in short words ('click link Sale', 'fill patient mobile = 98765...'), login and the
    start page left out, repeated clicks on the same thing kept once."""
    out: list[str] = []
    for raw in code.split("\n"):
        ln = raw.strip()
        if not ln.startswith(("await ", "expect(")) or ".goto(" in ln or re.search(r"[Pp]assword|login\(", ln):
            continue
        ex = _EXPECT.search(ln)
        if ex:
            what = _ROLE.search(ln) or _TEXT.search(ln)
            thing = (what.group(2) if what and what.re is _ROLE else what.group(1)) if what else ""
            out.append(f"check {thing or 'screen'} {ex.group(1)} {ex.group(2) or ''}".strip())
            continue
        a = _ACT.search(ln)
        if not a:
            continue
        act, val = a.group(1), (a.group(2) or "").replace("\\'", "'")
        r = _ROLE.search(ln)
        if r:
            thing = f"{r.group(1)} {r.group(2)}"
        elif _TEXT.search(ln):
            thing = _TEXT.search(ln).group(1)
        else:
            h = _HAS.search(ln)
            loc = _LOC.search(ln)
            thing = (h.group(1) or h.group(2) or "").replace("\\", "") if h else ""
            if not thing and loc:
                thing = _field(loc.group(1)) or ("grid cell" if "ag-cell" in loc.group(1) or "gridcell" in ln else "")
            if not thing and "gridcell" in ln:
                thing = "grid cell"
        s = f"{act} {thing}".strip() + (f" = {val}" if val and act in ("fill", "selectOption") else
                                        f" {val}" if val and act == "press" else "")
        if not out or out[-1] != s:
            out.append(s)
    return out[:limit]


def _title(s: str) -> str:
    return " ".join(w if w.isupper() or any(c.isdigit() for c in w) else w[:1].upper() + w[1:] for w in s.split())


def local_name(code: str) -> str:
    """A name without AI: the screen it opens, what it fills, and Save."""
    steps = readable(code)
    screen = ""
    for s in steps:
        m = re.match(r"click link (.+)", s)
        if m:
            screen = re.sub(r"^(\w[\w ]*?) \1$", r"\1", m.group(1)).strip()   # 'Sale Sale' (menu icon + text)
    parts = [f"Create {screen}" if screen else "Recorded test"]
    if screen:
        parts.append(f"Open {screen}")
    filled = []
    for s in steps:
        m = re.match(r"fill (.+?) = ", s)
        if m and m.group(1) and m.group(1) not in filled:
            filled.append(m.group(1))
    if filled:
        parts.append("Enter " + ", ".join(filled[:4]))
    if any(re.search(r"\b(Save|F10)\b", s) for s in steps):
        parts.append("Save")
    if any(s.startswith("check ") for s in steps):
        parts.append("Validate Result")
    return " → ".join(_title(p) for p in parts)


SYSTEM = (
    "You name recorded UI test cases of MargBooks (an Indian billing / accounting web app). The name says, in "
    "order, what the test does, written like the team's existing cases:\n"
    "  Goal → Step → Step → ... → Validate <what is checked>\n"
    "Examples:\n"
    "  Exclusive GST → Enable Exclusive GST → Add Taxable Item → Validate Invoice Amount\n"
    "  Bill Discount 1 Validation In Inclusive GST → Enable Inclusive GST → Apply Bill Discount 1 → Validate Invoice Amount\n"
    "  Modify Sale Bill By Changing Quantity → Open And Create Bill → Open Saved Bill → Change Quantity Of An Existing Item → Save\n"
    "  Create Sale Bill by Description → Open Sale Bill → Fill Header → Add Items by Description → Save Bill\n"
    "Rules: Title Case words; ' → ' between parts; 3 to 7 parts; the first part is the goal (what the test proves); "
    "each next part is one thing the QA did, in business words (Open Stock Issue, Enter Patient And Doctor, Add "
    "Item With Batch, Create New Doctor, Apply Bill Discount, Save); the last part is what is validated or the "
    "final action (Save, Validate Invoice Amount). Never put phone numbers, codes, ids, locators or 'click' in "
    "the name; a typed value only when it is what the test is about (Change Rate To 110). At most 160 characters.\n"
    "Also pick the module from the given list, and write a one-sentence description of what the test proves.\n"
    'Reply JSON {"name": "...", "module": "...", "description": "..."}.'
)


def suggest(code: str, modules: list[str] | None = None, company: str = "") -> dict:
    """{"name", "module", "description", "by": "ai" | "local", "tokens"}. Never raises."""
    modules = [m for m in (modules or state.MODULES) if isinstance(m, str) and m.strip()][:40] or state.MODULES
    steps = readable(code)
    base = {"name": local_name(code), "module": "", "description": "", "by": "local", "tokens": 0}
    if not steps:
        return base
    try:
        ans, tok, _cached = state.ai_json(
            "record.name", SYSTEM,
            f"modules: {modules}\ncompany: {company or 'a QA test company'}\nrecorded steps, in order:\n"
            + "\n".join(f"{i + 1}. {s}" for i, s in enumerate(steps)), 500)
    except Exception as e:  # noqa: BLE001  (AI off, no key, limit reached, not reachable)
        return {**base, "why": str(e)[:160]}
    ans = ans or {}
    name = re.sub(r"\s*(?:->|→|=>)\s*", " → ", str(ans.get("name") or "")).strip(" →")
    name = re.sub(r"\s+", " ", name)[:200]
    if name.count("→") < 1:
        return {**base, "tokens": tok}
    mod = str(ans.get("module") or "").strip()
    return {"name": name, "module": mod if mod in modules else "", "by": "ai", "tokens": tok,
            "description": re.sub(r"\s+", " ", str(ans.get("description") or "")).strip()[:300]}
