"""
Verify script: local rules first (free), AI only for what rules cannot judge.

Each finding has a severity (Must fix / Should fix / Nice to have), a source
(Local check / Project rules / App memory / AI), a plain-English reason, and a
diff (old lines -> new lines). "manual" means the rule found a problem but has
no safe automatic replacement; the tester edits it by hand.

Rules (all local, 0 tokens):
  login      password / user id / login steps written in the script   -> login(page)
  host       goto URL on another MargBooks than the one under test    -> this environment's URL
  wait       fixed waitForTimeout (not one the tester asked for)      -> removed
  company    company name typed in the script                         -> process.env.MB_COMPANY
  position   nth-child, .nth(n), #mat-input-7 style locators          -> stable locator from memory
  dup        same text typed twice (search + select)                  -> typed once
  date       fixed bill date                                          -> today()   (nice to have)
  name       test named "test"                                        -> meaningful name
  assert     nothing checked after Save                               -> AI proposes the check (or manual)
"""
from __future__ import annotations

import hashlib
import re
import threading
from contextlib import contextmanager
from dataclasses import dataclass, field
from typing import Callable

from ui_studio import grammar, memory, state

SEV = {"Must fix": 0, "Should fix": 1, "Nice to have": 2}
_S = r"""'((?:[^'\\]|\\.)*)'"""
ASKED = "// wait (asked in the steps)"


@dataclass
class Finding:
    id: str
    sev: str
    src: str
    title: str
    why: str
    old: list[str]
    neu: list[str]
    apply: Callable[[str], str]
    tokens: int = 0
    manual: bool = False

    def as_dict(self) -> dict:
        return {"id": self.id, "sev": self.sev, "src": self.src, "tokens": self.tokens, "title": self.title,
                "why": self.why, "old": self.old, "neu": self.neu, "manual": self.manual}


def _h(s: str) -> str:
    return hashlib.md5(s.encode()).hexdigest()[:6]


def _add_import(code: str, name: str, frm: str) -> str:
    """Add `name` to an existing import from `frm`, or add a new import line."""
    m = re.search(rf"import \{{([^}}]*)\}} from '{re.escape(frm)}';", code)
    if m:
        names = [x.strip() for x in m.group(1).split(",") if x.strip()]
        if name in names:
            return code
        names.append(name)
        return code.replace(m.group(0), f"import {{ {', '.join(sorted(names))} }} from '{frm}';")
    anchor = re.search(r"import \{[^}]*\} from '@playwright/test';", code)
    line = f"import {{ {name} }} from '{frm}';"
    if anchor:
        return code.replace(anchor.group(0), anchor.group(0) + "\n" + line, 1)
    return line + "\n" + code


_OWN = threading.local()      # the MargBooks server of the QA whose script is checked now (server mode)


def _env() -> dict:
    try:
        from ui_studio import envs
        env = dict(envs.apply_active() or {})
    except Exception:  # noqa: BLE001
        env = {}
    own = getattr(_OWN, "url", "")
    if own:                   # the QA tests on their own MargBooks (Settings > My MargBooks login)
        env.update(app_url=own, login_url=own + "/login")
    return env


@contextmanager
def own_url(url: str):
    """Check a script against the QA's own MargBooks server instead of the Studio's shared one."""
    old = getattr(_OWN, "url", "")
    _OWN.url = (url or "").rstrip("/")
    try:
        yield
    finally:
        _OWN.url = old


# ---------------------------------------------------------------- rules

LOGIN_LINE = re.compile(
    r"goto\([^)]*login|getByPlaceholder\('(User ID|Password|Email address[^']*)'\)|getByLabel\('(User ID|Password)'|"
    r"name: '(Login|SIGN IN|CONTINUE)'|exact_text=|MB_COMPANY|type=\"?password", re.I)


def _r_login_leftover(lines: list[str]):
    """login(page) is there, but a typed value of the login stayed right after it (a login step the rules did not
    know ended the block early): a bare textbox / password fill with a literal value in the next few steps."""
    from ui_studio import script
    at = next(i for i, ln in enumerate(lines) if "await login(page)" in ln)
    awaits = [i for i in range(at + 1, len(lines)) if lines[i].strip().startswith("await")]
    sq = {i: script.single_quotes(lines[i]) for i in awaits}       # a re-formatted script may use "..."
    # In the first 4 steps a bare textbox / password fill is the password. Further on (before the first page load) a password fill counts too when only clicks came before it: a login
    # with several steps the rules did not know (links, tabs) ends with the password. A literal typed right before
    # the login's own button (Continue / Login...) after only clicks is the password whatever its locator is.
    last = None
    for k, i in enumerate(awaits[:script._LOGIN_GAP_LIMIT + 1]):
        if k >= 4 and (last is not None or ".goto(" in lines[i]):
            break
        if "process.env" in lines[i]:
            continue
        nxt = sq[awaits[k + 1]] if k + 1 < len(awaits) else ""
        only_clicks = all(".click(" in lines[j] for j in awaits[:k])
        if (script._LOGIN_SECRET.search(sq[i]) and (k < 4 or only_clicks)) \
                or (only_clicks and script.is_secret(sq[i], nxt, script._LOGIN_SUBMIT_BTN)):
            last = k
    if last is None:
        return None
    drop = set(awaits[:last + 1])                           # the leftover login steps up to that value

    gone = [lines[i] for i in sorted(drop)]

    def apply(c: str) -> str:
        ls = c.split("\n")
        try:
            k = next(i for i, ln in enumerate(ls) if "await login(page)" in ln)
        except StopIteration:
            return c
        left = list(gone)
        out = []
        for i, ln in enumerate(ls):
            if i > k and left and ln == left[0]:
                left.pop(0)
                continue
            out.append(ln)
        return "\n".join(out)
    return Finding("login", "Must fix", "Project rules", "Password is written in the script",
                   "A value typed after the login (most likely the password) is still in the script. login(page) "
                   "already signs in, so these steps are removed.", [lines[i] for i in sorted(drop)], [], apply)


def _r_login_test(code: str):
    """A login test keeps its login steps. Only a known MargBooks password or user id typed in it must go: the
    runner fills its own login in from MB_PASS / MB_USER."""
    from ui_studio import recorder
    new = recorder.redact_login_test(code)
    if new == code:
        return None
    old_l, new_l = code.split("\n"), new.split("\n")
    hit = [i for i, (a, b) in enumerate(zip(old_l, new_l)) if a != b]
    return Finding("login", "Must fix", "Project rules", "Password is written in the script",
                   "This login test types the real MargBooks password or user id. It is replaced by "
                   "process.env.MB_PASS! / MB_USER!, which the runner fills with its own login.",
                   [old_l[i] for i in hit], [new_l[i] for i in hit], lambda c: recorder.redact_login_test(c))


def r_login(code: str, ctx: dict):
    from ui_studio import script
    if script.is_login_test(code):
        return _r_login_test(code)
    lines = code.split("\n")
    env = _env()
    secret = [v for v in (env.get("password"), env.get("user")) if v and len(v) > 3]
    from ui_studio import script
    block = script.login_block(code)        # MargBooks' password box is a bare getByRole('textbox')
    has_pw = any(re.search(r"password", ln, re.I) and ".fill(" in ln for ln in lines) \
        or any(s in code for s in secret) or any(".fill(" in lines[i] for i in block)
    if "await login(page)" in code:
        return _r_login_leftover(lines)
    if not has_pw:
        return None
    idx = [i for i, ln in enumerate(lines)
           if ln.strip().startswith("await") and (LOGIN_LINE.search(script.single_quotes(ln))
                                                   or any(s in ln for s in secret))]
    idx += list(block)
    comp = (env.get("company") or "").split(" (")[0].strip()
    if comp:
        idx += [i for i, ln in enumerate(lines) if comp in ln and ln.strip().startswith("await")]
    idx = sorted(set(idx))
    if not idx:
        return None

    def apply(c: str) -> str:
        ls = c.split("\n")
        keep = [ln for i, ln in enumerate(ls) if i not in idx]
        keep.insert(idx[0] - sum(1 for j in idx if j < idx[0]), "  await login(page);   // reads MB_USER / MB_PASS")
        return _add_import("\n".join(keep), "login", "../helpers/mb")
    return Finding("login", "Must fix", "Project rules", "Password is written in the script",
                   "The login steps contain the user id and password. The project already has a login helper "
                   "that reads them from Settings.", [lines[i] for i in idx],
                   ["  await login(page);   // reads MB_USER / MB_PASS"], apply)


def r_wait(code: str, ctx: dict):
    bad = [ln for ln in code.split("\n") if re.search(r"waitForTimeout\(\d+\)", ln) and ASKED not in ln]
    if not bad:
        return None
    return Finding("wait", "Should fix", "Local check", "Fixed wait",
                   "Playwright waits for elements by itself. A fixed wait makes tests slow and still breaks on a slow day.",
                   bad, [], lambda c: "\n".join(ln for ln in c.split("\n") if ln not in bad))


_GOTO_URL = re.compile(r"""\.goto\(\s*['"](https?://[^/'"]+)""", re.I)


def _origin(url: str) -> str:
    m = re.match(r"(https?://[^/?#]+)", (url or "").strip(), re.I)
    return m.group(1).lower() if m else ""


def r_host(code: str, ctx: dict):
    """A recording made on another MargBooks (record.bat/codegen opened a different URL) keeps that address in
    its goto lines. The Studio's runner opens screens on the environment under test, but the saved .spec.ts and
    anyone reading the test would still point at the other server, so the address is changed to this one."""
    env = _env()
    want = _origin(env.get("app_url") or "")
    if not want:
        return None
    ok = {want, _origin(env.get("login_url") or "")}
    lines = code.split("\n")
    bad = [(ln, m.group(1)) for ln in lines for m in _GOTO_URL.finditer(ln)
           if m.group(1).lower() not in ok and "accounts." not in m.group(1).lower()]
    if not bad:
        return None
    hosts = sorted({h for _, h in bad})
    hit = list(dict.fromkeys(ln for ln, _ in bad))

    def fix(text: str) -> str:
        return _GOTO_URL.sub(lambda m: m.group(0) if (m.group(1).lower() in ok or "accounts." in m.group(1).lower())
                             else m.group(0)[:m.start(1) - m.start(0)] + want, text)
    return Finding("host", "Must fix", "Project rules", "Recorded on a different MargBooks",
                   f"The script opens {', '.join(h.split('://')[-1] for h in hosts)}, but this Studio tests "
                   f"{want.split('://')[-1]}. Record with the URL shown on the Record screen (record.bat <URL>). "
                   f"The fix changes the address to the environment under test.",
                   hit, [fix(ln) for ln in hit], fix)


def r_company(code: str, ctx: dict):
    from ui_studio import script
    comp = (_env().get("company") or "").split(" (")[0].strip()
    if not comp or "await login(page)" in code or script.is_login_test(code):   # a login test picks it itself
        return None
    hit = [ln for ln in code.split("\n") if comp in ln and ln.strip().startswith("await")]
    if not hit:
        return None
    new = [ln.replace(f"'{comp}'", "process.env.MB_COMPANY!").replace(comp, "process.env.MB_COMPANY") for ln in hit]
    return Finding("company", "Should fix", "Project rules", "Company name is fixed in the script",
                   "The test fails on any other company. Read it from Settings like the other tests.",
                   hit, new, lambda c: c.replace(f"'{comp}'", "process.env.MB_COMPANY!"))


# position or a passing state: the n-th match, .first()/.last() before an action, nth-child, auto ids, a list row by
# its odd/even place or by the mouse being over it (ag-row-hover exists only while the mouse is there)
POS = re.compile(r"nth-child\(|\.nth\(\d+\)|#mat-input-\d+|mat-input-\d+|\.first\(\)\.nth|xpath=/html|"
                 r"\.(?:first|last)\(\)\.(?:click|dblclick|fill|press|check|hover)\(|"
                 r"ag-row-(?:hover|odd|even|focus|no-focus|selected|position-absolute)\b|cdk-focused|mat-focused|"
                 # a grid cell by the mouse over its column / its focus / edit state (gone when replayed)
                 r"ag-column-hover\b|ag-cell-(?:focus|no-focus|range-selected|range-single-cell|inline-editing|"
                 r"not-inline-editing|popup-editing)\b|"
                 # an id with a running number glued to its name changes every time the screen opens
                 # (#txtptmobile58, #txtptmobile73, #txtptmobile98 in three recordings of the same box)
                 r"#[A-Za-z][A-Za-z_]*[a-z]\d{2,}(?![\w-])|"
                 # the patient / doctor boxes of a chemist bill: even one digit changes (#txtptname4 -> 7)
                 r"#txt(?:pt|dr)[a-z]+\d+(?![\w-])")


def _screen_of(lines: list[str], upto: int, M: grammar.Memory) -> str | None:
    cur = None
    for ln in lines[:upto]:
        for lit in re.findall(_S, ln):
            s = M.find_screen(lit.replace("\\'", "'"))
            if s:
                cur = s
        m = re.search(r"openScreen\(page, '([^']+)'", ln)
        if m:
            cur = next((n for n, s in M.screens.items() if s["key"] == m.group(1)), cur)
    return cur


def r_position(code: str, ctx: dict):
    lines, M, out = code.split("\n"), grammar.Memory(), []
    for i, ln in enumerate(lines):
        if not ln.strip().startswith("await") or not POS.search(ln):
            continue
        if dyn_id_fix(ln) != ln and not POS.search(dyn_id_fix(ln)):
            continue                     # only a made-up id number: r_dynamic_id fixes it by itself
        scr = _screen_of(lines, i, M)
        field_ = None
        # A comment written by the Write screen names the field, so the mapping is exact and free.
        prev = next((lines[j] for j in range(i - 1, max(i - 3, -1), -1) if lines[j].strip().startswith("//")), "")
        if scr:
            for f in M.screens[scr]["fields"]:
                if any(re.search(rf"\b{re.escape(a)}\b", prev.lower()) for a in f["aliases"]):
                    field_ = f
                    break
        # No AI guess here: it named the wrong field (the Save button for a list row) and gave locators that were
        # position-based themselves. A line without an exact mapping is fixed in the live app ("Fix it for me").
        if field_ and POS.search(field_.get("sel", "") or "") or (field_ and "nth-of-type" in (field_.get("sel") or "")):
            field_ = None
        out.append((i, ln, scr, field_))
    if not out:
        return None
    # the locator call with its quoted argument (a selector may contain ')', e.g. div:nth-child(2))
    loc_call = r"page\.(?:locator|getByRole)\((?:'(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\"|[^)'\"])*\)(?:\.(?:nth\(\d+\)|first\(\)|last\(\)))?"
    can = [(ln, re.sub(loc_call, lambda _m, s=f['sel']: f"page.locator('{s}')", ln, count=1))
           for _, ln, _, f in out if f]
    title = "Field found by page position" if len(out) == 1 else f"{len(out)} fields found by page position"
    running = [ln for _, ln, _, _ in out if re.search(r"#[A-Za-z][A-Za-z_]*[a-z]\d{2,}(?![\w-])|#txt(?:pt|dr)[a-z]+\d+(?![\w-])", ln)]
    if len(running) == len(out):     # only ids with a number that changes (#txtptname40): say that, not "position"
        title = ("Field found by a number that changes" if len(out) == 1
                 else f"{len(out)} fields found by a number that changes")
        why = ("This step finds its box by an id with a number at the end (for example #txtptmobile58). MargBooks "
               "gives that box a new number every time the screen opens, so the replay will not find it. ")
    else:
        why = ("This step finds its field by its place on the page (for example “the 2nd +”) or by a number that "
               "changes. When MargBooks adds or moves something on that page, the test clicks the wrong thing. ")
    every = len(can) == len(out)          # app memory knows a safer way for EVERY line; else the live fix does all
    why += ("Studio knows a safer way to find " + ", ".join(f"{f['name']}" for _, _, _, f in out if f) + "."
            if every else "Press “Fix it for me”: Studio opens MargBooks and finds it by its name or the text next to it.")

    def apply(c: str) -> str:
        for o, n in can:
            c = c.replace(o, n)
        return c
    return Finding("pos-" + _h("".join(o for _, o, _, _ in out)), "Must fix",
                   "AI" if ctx.get("ai_used_position") else "App memory", title, why, [o for _, o, _, _ in out],
                   [n for _, n in can] if every else ["(press “Fix it for me” below)"], apply,
                   tokens=ctx.get("ai_tokens_position", 0), manual=not every)


def _ai_field(lines, i, scr, M, ctx):
    """Ask AI which field of THIS screen the line means. Only the line, 3 lines before it and field names are sent."""
    names = [f["name"] for f in M.screens[scr]["fields"]]
    snippet = "\n".join(lines[max(0, i - 3): i + 1])
    try:
        ans, tok, _cached = state.ai_json(
            "verify.position", "You map one Playwright line to a field of a screen. Reply JSON {\"field\":\"<exact name from the list or empty>\"}.",
            f"screen: {scr}\nfields: {names}\ncode:\n{snippet}", 300, ctx.get("case_id", ""))
    except Exception as e:  # noqa: BLE001
        ctx["ai_note"] = str(e)
        return None
    ctx["ai_used_position"] = True
    ctx["ai_tokens_position"] = ctx.get("ai_tokens_position", 0) + tok
    name = (ans or {}).get("field", "")
    return next((f for f in M.screens[scr]["fields"] if f["name"] == name), None)   # must exist in memory


DUP = re.compile(r"(  await page\.locator\('((?:[^'\\]|\\.)*)'\)\.fill\('((?:[^'\\]|\\.)*)'\);\n)((?:  //[^\n]*\n)*)"
                 r"(  await (?:setParty\(page, '\3'\);|page\.locator\('\2'\)\.fill\('\3'\);))")


def r_dup(code: str, ctx: dict):
    m = DUP.search(code)
    if not m:
        return None
    return Finding("dup", "Should fix", "Local check", "Search and Select type the same text twice",
                   "The text is typed in the search step and typed again in the select step. Typing once is enough.",
                   [m.group(1).rstrip()], [], lambda c: DUP.sub(lambda mm: mm.group(4) + mm.group(5), c, count=1))


DATE = re.compile(r"(locator\('[^']*[Dd]ate[^']*'\)\.fill\()'(\d\d-\d\d-\d{4})'(\))")


def r_date(code: str, ctx: dict):
    ls = [ln for ln in code.split("\n") if DATE.search(ln)]
    if not ls:
        return None
    return Finding("date", "Nice to have", "Project rules", "Bill date is a fixed date",
                   "A fixed date can fail later (books period, back-date lock). Use today() unless the date itself is tested.",
                   ls, [DATE.sub(r"\1today()\3", ls[0])],
                   lambda c: _add_import(DATE.sub(r"\1today()\3", c), "today", "../helpers/dates"))


def r_name(code: str, ctx: dict):
    m = re.search(r"test\('(test|Test|untitled|Untitled case)',", code)
    if not m:
        return None
    M = grammar.Memory()
    lines = code.split("\n")
    scr = _screen_of(lines, len(lines), M)
    saved = "saveForm" in code or "Save" in code
    name = f"{scr or 'Recorded'} {'save' if saved else 'check'}".strip()
    return Finding("name", "Nice to have", "Local check", "Test is named “test”",
                   "A meaningful name helps everyone find it in Run and Reports. You can change it again when saving.",
                   [m.group(0) + " ..."], [f"test('{name}', ..."], lambda c: c.replace(m.group(0), f"test('{name}',", 1))


def r_assert(code: str, ctx: dict):
    has_save = bool(re.search(r"saveForm\(page\)|name: '[^']*Save[^']*'|btnSave|\[id\^=\"btnSave", code))
    if not has_save or "expect(" in code:
        return None
    lines = code.split("\n")
    last_save = max(i for i, ln in enumerate(lines)
                    if re.search(r"saveForm\(page\)|Save|btnSave", ln) and ln.strip().startswith("await"))
    neu, tok, src, manual, why = None, 0, "Local check", True, (
        "The test passes even if the bill is not saved. Add a check for what the app shows after Save.")
    if ctx.get("ai"):
        try:
            ans, tok, cached = state.ai_json(
                "verify.assert", "Propose ONE Playwright line that checks a success message after Save. "
                "Reply JSON {\"text\":\"message text the app shows\"}.", "\n".join(lines[max(0, last_save - 4): last_save + 1]),
                300, ctx.get("case_id", ""))
            text = re.sub(r"[^\w .,\-]", "", str((ans or {}).get("text", ""))).strip()
            # "unknown" / "message" / "n/a": the AI did not know the message; a check for it would fail every run
            junk = re.fullmatch(r"(?i)(unknown|none|null|n ?a|message|text|success message|the message|"
                                r"message text.*|.*the app shows.*)", text)
            if 2 < len(text) < 60 and not junk:
                neu, src, manual = f"  await expect(page.getByText('{text}')).toBeVisible();", "AI", False
                why = "The test passes even if the bill is not saved. AI proposed a check for the success message."
        except Exception as e:  # noqa: BLE001
            ctx["ai_note"] = str(e)
    if not neu:
        neu = "  await expect(page.getByText('<message the app shows after Save>')).toBeVisible();"

    def apply(c: str) -> str:
        if manual:
            return c
        ls = c.split("\n")
        k = max(i for i, ln in enumerate(ls) if re.search(r"saveForm\(page\)|Save|btnSave", ln) and ln.strip().startswith("await"))
        ls.insert(k + 1, neu)
        return "\n".join(ls)
    return Finding("assert", "Should fix", src, "Nothing is checked after Save", why, [lines[last_save]],
                   [lines[last_save], neu], apply, tokens=tok, manual=manual)


# An id that ends in a number the app makes up anew on every screen (#txtRemark68, #close-83, #voucherGrid-86):
# it matched while recording and is gone on the next run. A row index (#txt-crAmount-0) is one digit and stays.
_DYN_ID = re.compile(r"""locator\((['"])#([A-Za-z][A-Za-z_]*?[A-Za-z_-])(\d{2,})\1\)""")


# a library's own counter (every Angular Material input is mat-input-N): its start names no field, so it stays for
# r_position (found by its label instead)
_GENERIC_ID = ("mat-", "cdk-", "ngb-", "ag-", "ui-id-", "input-", "id-")


def _dyn(m) -> bool:
    return not m.group(2).lower().startswith(_GENERIC_ID)


def dyn_id_fix(line: str) -> str:
    """#txtRemark68 -> [id^="txtRemark"]; a line without such an id comes back as it is."""
    return _DYN_ID.sub(lambda m: f"locator('[id^=\"{m.group(2)}\"]')" if _dyn(m) else m.group(0), line)


def r_dynamic_id(code: str, ctx: dict):
    lines = code.split("\n")
    hit = [ln for ln in lines if ln.strip().startswith("await") and dyn_id_fix(ln) != ln]
    if not hit:
        return None
    ids = sorted({"#" + m.group(2) + m.group(3) for ln in hit for m in _DYN_ID.finditer(ln) if _dyn(m)})
    return Finding("dynid", "Must fix", "Local check", "A field is found by a number that changes every time",
                   f"{', '.join(ids[:4])}: MargBooks gives these boxes a new number each time the screen opens, so "
                   "the next run does not find them. The fix finds them by the start of the id, without the number.",
                   hit, [dyn_id_fix(ln) for ln in hit],
                   lambda c: "\n".join(dyn_id_fix(ln) if ln.strip().startswith("await") else ln for ln in c.split("\n")))


_NL_FILL = re.compile(r"""\.fill\((['"])(?:\\n|\\r\\n|\n)+\1\)""")


def r_enter_fill(code: str, ctx: dict):
    """Codegen writes Enter pressed in a text box as .fill('\n'): on replay that only puts a new line in the box,
    the key is not pressed, so what Enter opened (the next field, a list) never opens."""
    lines = code.split("\n")
    hit = [ln for ln in lines if _NL_FILL.search(ln)]
    if not hit:
        return None
    fix = lambda ln: _NL_FILL.sub(".press('Enter')", ln)  # noqa: E731
    return Finding("enterfill", "Must fix", "Local check", "Enter was recorded as typing a new line",
                   "You pressed Enter in this box. Codegen wrote it as fill('\\n'), which on replay only types a new "
                   "line and does not press the key. The fix presses Enter, as you did.", hit, [fix(ln) for ln in hit],
                   lambda c: "\n".join(fix(ln) for ln in c.split("\n")))


_STRAY = re.compile(r"""^\s*await page\.getByRole\((['"])(dialog|document|main|region|presentation)\1\)\.click\(\);\s*$""")


def r_stray_click(code: str, ctx: dict):
    """A click on a whole popup / page area (no button, no field): a click on its empty part while recording. On
    replay Playwright clicks its middle, which may be a row of a list (it chose another account)."""
    lines = code.split("\n")
    hit = [ln for ln in lines if _STRAY.match(ln)]
    if not hit:
        return None
    return Finding("stray", "Should fix", "Local check", "A click on a whole popup, not on a button or field",
                   "This click was on an empty part of a popup. On replay it lands in the middle of the popup, which "
                   "can choose a row there (another account). The fix removes it; if the popup must close, "
                   "replay shows it.", hit, [],
                   lambda c: "\n".join(ln for ln in c.split("\n") if not _STRAY.match(ln)))


_PY = re.compile(r"^\s*(from playwright|import playwright|def \w+\(|with sync_playwright|"
                 r"(?:page|browser|context)\.\w+\(.*\)\s*$)", re.M)


def r_not_playwright(code: str, ctx: dict):
    """Nothing to replay: not Playwright TypeScript (Python codegen, plain text, an empty paste)."""
    if any(ln.strip().startswith("await ") for ln in code.split("\n")):
        return None
    py = bool(_PY.search(code))
    why = ("This is Python code. Record with the TypeScript target: record.bat, or "
           "python -m playwright codegen --target=playwright-test <MargBooks URL>, then copy ALL the code from the "
           "Playwright Inspector." if py else
           "The script has no Playwright actions (lines that start with 'await page.'). Copy ALL the code from the "
           "Playwright Inspector (recorded with record.bat or codegen --target=playwright-test) and paste it again.")
    return Finding("no-actions", "Must fix", "Project rules", "Not a Playwright TypeScript script", why,
                   [], [], lambda c: c, manual=True)


# a mobile number typed into the patient / customer mobile box, then a new patient made (#txtName ... Save)
_MOBILE_FILL = re.compile(r"""(txtptmobile\d*|patientMobileNo|[Mm]obile[^'"]*)['"\]][^\n]*\.fill\(\s*'(\d{10})'\s*\)""")
_NEW_PERSON = re.compile(r"#txtName'|formcontrolname=\"?(?:PatientName|name)\"?|name: '(?:Patient|Customer) Name'")


def r_new_mobile(code: str, ctx: dict):
    """The test makes a new patient for a mobile number. The 2nd run finds that patient already there: its name is
    filled in, the box is greyed out and the 'new patient' form never opens. A new number every run fixes it."""
    lines = code.split("\n")
    hits = [i for i, ln in enumerate(lines) if _MOBILE_FILL.search(ln)]
    if not hits or not any(_NEW_PERSON.search(ln) for ln in lines[hits[0] + 1:]):
        return None
    old = [lines[i] for i in hits]
    neu = [re.sub(r"\.fill\(\s*'\d{10}'\s*\)", ".fill('97{now}')" if re.search(r"dr|doctor", ln, re.I) else ".fill('98{now}')", ln)
           for ln in old]
    why = ("This test makes a new patient with mobile " + _MOBILE_FILL.search(old[0]).group(2) + ". From the 2nd run "
           "that patient already exists: MargBooks fills in the name, greys out the box and the 'new patient' form "
           "never opens, so the test stops. With this change every run types a new number (98 + the date and time).")

    def apply(c: str) -> str:
        return "\n".join(re.sub(r"\.fill\(\s*'\d{10}'\s*\)",
                                 ".fill('97{now}')" if re.search(r"dr|doctor", ln, re.I) else ".fill('98{now}')", ln)
                         if _MOBILE_FILL.search(ln) else ln for ln in c.split("\n"))
    return Finding("mobile", "Must fix", "Local check", "The same mobile number makes the patient again", why,
                   old, neu, apply)


def r_learned(code: str, ctx: dict):
    """Fixes the Script Fixer agent learned from earlier failures (fixer.py) that keep working (2+ wins, score
    0.75+): used before any replay, so an issue fixed once does not come back."""
    from ui_studio import fixer
    old, neu, fixed = fixer.verify_fixes(code)
    if not old:
        return None
    return Finding("learned", "Should fix", "Learned fix", "A problem the Script Fixer fixed before",
                   "The Script Fixer fixed this same kind of line in an earlier test, and that fix kept passing. "
                   "Using it now saves a failed replay.", old, neu,
                   lambda c: fixer.verify_fixes(c)[2])


RULES = [r_not_playwright, r_login, r_host, r_wait, r_company, r_position, r_new_mobile, r_dup, r_date, r_name,
         r_assert, r_dynamic_id, r_enter_fill, r_stray_click, r_learned]


def run(code: str, src: str = "record", case_id: str = "") -> dict:
    s = state.load_settings()
    ai_ok = s["ai_mode"] != "never"
    ctx: dict = {"ai": ai_ok, "case_id": case_id}
    found = [f for rule in RULES if (f := rule(code, ctx))]
    found.sort(key=lambda f: SEV[f.sev])
    ai_tok = sum(f.tokens for f in found)
    return {"findings": [f.as_dict() for f in found], "tokens": {"local": len(RULES), "ai": ai_tok},
            "ai_note": ctx.get("ai_note", "")}


def _findings(code: str, case_id: str = "") -> list[Finding]:
    ctx: dict = {"ai": state.load_settings()["ai_mode"] != "never", "case_id": case_id}
    return [f for rule in RULES if (f := rule(code, ctx))]


def apply(code: str, ids: list[str], case_id: str = "") -> str:
    for fid in ids:
        for f in _findings(code, case_id):
            if f.id == fid and not f.manual:
                code = f.apply(code)
                break
    return code
