"""
Turn the project's YAML test cases into real @playwright/test TypeScript specs (test-scripts/tests/<module>/<case_id>.spec.ts).

Tests are Playwright scripts from now on. This tool makes the first copy of every case with steps; after that the
spec is the source. A later run regenerates a spec only while nobody has edited it: every generated file carries
the hash of its generated text, and a file whose text no longer matches its hash (or has no hash) is left alone and
reported.

What is decided here, at generation time (so the library does not do it again):
  * framework.test_env.prepare_steps: preconditions -> ensure_setting steps after use_company (+ use_company
    preconds), assert_setting before the first opening step -> ensure_setting.
  * framework.step_runner.mark_window_steps: steps done inside Create Patient / Create Doctor -> { window }.
What is left to the library at run time:
  * templates ({{mobile}}, {ctx.x+1}, {today-3}) are passed raw;
  * date rebasing / report-period pinning: app.meta({ id, verifiedOn, createsData }) + per-step { fixedDate }.

Usage (repo root):  PYTHONPATH=backend .venv/Scripts/python backend/tools/yaml_to_spec.py --all [--dry-run] [--out test-scripts/tests]
                    ... --case TC_SALE_001 [--case ...]   |   --module sales
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_OUT = ROOT / "test-scripts" / "tests"
REPORT = ROOT / "artifacts" / "pw_port" / "convert_report.json"
LIB_APP = ROOT / "test-scripts" / "lib" / "app.ts"

HASH_RE = re.compile(r"^// spec-hash: ([0-9a-f]*)$", re.M)
MAX_NAME = 200
ARROW = " → "

# ------------------------------------------------------------------------------------------------ TS literals

_ESC = {"\\": "\\\\", "'": "\\'", "\n": "\\n", "\r": "\\r", "\t": "\\t", "\b": "\\b", "\f": "\\f", "\v": "\\v",
        "\0": "\\0", "\u2028": "\\u2028", "\u2029": "\\u2029"}


def ts_str(v) -> str:
    """A valid single-quoted TypeScript string literal for any value."""
    s = "" if v is None else (v if isinstance(v, str) else py_str(v))
    out = []
    for ch in s:
        if ch in _ESC:
            e = _ESC[ch]
            out.append("\\x00" if ch == "\0" else e)     # \0 followed by a digit would be an octal escape
        elif ord(ch) < 0x20 or ord(ch) == 0x7F:
            out.append(f"\\x{ord(ch):02x}")
        else:
            out.append(ch)
    return "'" + "".join(out) + "'"


def py_str(v) -> str:
    """The text the Python runner sees for a YAML scalar (str(v); YAML true -> 'True' like Python)."""
    return v if isinstance(v, str) else str(v)


def ts_val(v) -> str:
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return repr(v)
    if isinstance(v, (list, tuple)):
        return "[" + ", ".join(ts_val(x) for x in v) + "]"
    return ts_str(v)


def comment_lines(text, indent: str, prefix: str = "// ") -> list[str]:
    lines = str(text).replace("\r\n", "\n").replace("\r", "\n").split("\n")
    return [f"{indent}{prefix}{ln}".rstrip() for ln in lines]


# ------------------------------------------------------------------------------------------------ steps -> code

# action -> (method, how the positional arguments are taken from the step)
#   "t" target, "v" value, "tv" target+value, "" none, "vt" value or target
METHODS = {
    "use_company": ("useCompany", "vt"), "ensure_setting": ("ensureSetting", "v"), "set_setting": ("setSetting", "v"),
    "assert_setting": ("assertSetting", "v"), "form_setting": ("formSetting", "v"), "open_screen": ("openScreen", "tv?"),
    "goto": ("goto", "t"), "reload": ("reload", ""), "relogin": ("relogin", ""), "press": ("press", "v"),
    "click": ("click", "t?"), "dblclick": ("dblclick", "t?"), "hover": ("hover", "t?"), "click_text": ("clickText", "v"),
    "fill": ("fill", "tv"), "select": ("select", "tv"), "sleep": ("sleep", "n"), "note": ("note", "v"),
    "screenshot": ("screenshot", "v"), "wait_text": ("waitText", "v"), "assert_text": ("assertText", "v"),
    "assert_no_text": ("assertNoText", "v"), "assert_visible": ("assertVisible", "t?"),
    "assert_not_visible": ("assertNotVisible", "t?"), "assert_value": ("assertValue", "tv"),
    "assert_options": ("assertOptions", "tv"), "assert_enabled": ("assertEnabled", "t?"),
    "assert_disabled": ("assertDisabled", "t?"), "assert_same": ("assertSame", "same"),
    "expect_field": ("expectField", "v"), "expect_total": ("expectTotal", "v"), "read_value": ("readValue", "read"),
    "close_form": ("closeForm", ""), "save_form": ("saveForm", ""), "set_party": ("setParty", "v"),
    "add_barcode": ("addBarcode", "v"), "set_bill_discount": ("setBillDiscount", "v"), "download": ("download", "t?"),
    "watch_requests": ("watchRequests", "vt"), "assert_requests": ("assertRequests", "v"), "network": ("network", "v"),
}

# YAML flag -> option name of the common options object (API.md)
FLAG_OPTS = {"optional": "optional", "inside_modal": "insideModal", "if_text": "ifText", "unless_text": "unlessText",
             "timeout_ms": "timeoutMs", "exact": "exact", "nth": "nth", "save_as": "saveAs", "again": "again",
             "fixed_date": "fixedDate", "_window": "window"}
HANDLED = {"action", "target", "value", "note", "always", "no_baseline", "preconds", "optional_env"} | set(FLAG_OPTS)

# notes the Python runner READS (press window titles SR:998/1002, missing-data detector SR:480): passed as { note }
_OPENS_WINDOW = re.compile(r"(?i)\bopens?\b[^.;]*?\b(select (?:party|item|batch|ledger|customer|supplier|"
                           r"patient|doctor|account))\b")
_OPENS_LIST = re.compile(r"(?i)\bopens?\b[^.;]*?\b(item|party|batch|ledger) list\b")
_PICK_NOTE = re.compile(r"\b(pick|choose|select|stock|balance|variant|batch)\b", re.I)


def note_is_read(note: str) -> bool:
    return bool(note) and bool(_OPENS_WINDOW.search(note) or _OPENS_LIST.search(note) or _PICK_NOTE.search(note))


def lib_has(word: str) -> bool:
    try:
        return word in LIB_APP.read_text(encoding="utf-8")
    except OSError:
        return False


class Emitter:
    """Code for one case's steps. Collects TODOs and anomalies (YAML shapes the Python runner would fail on)."""

    def __init__(self, case_id: str, optional_env_supported: bool):
        self.case_id = case_id
        self.todos: list[dict] = []
        self.anomalies: list[str] = []
        self.optional_env_supported = optional_env_supported

    def todo(self, kind: str, what: str, i: int) -> str:
        self.todos.append({"kind": kind, "step": i, "what": what})
        return f"// TODO({kind}): {what}"

    def step_lines(self, st: dict, i: int, indent: str) -> list[str]:
        out: list[str] = []
        action = st.get("action")
        note = st.get("note")
        if note not in (None, ""):
            out += comment_lines(note, indent)
        target, value = st.get("target"), st.get("value")
        if action not in METHODS:
            out.append(indent + self.todo(f"action:{action}", f"no library method; step was {json.dumps(st, ensure_ascii=False, default=str)}", i))
            return out
        method, shape = METHODS[action]
        args: list[str] = []
        opts: list[tuple[str, str]] = []
        extra_comment = None

        def missing_target(fallback):
            self.anomalies.append(f"step {i} {action}: no target in YAML (the Python runner fails here); value used")
            return fallback

        if shape == "":
            pass
        elif shape == "v":
            args.append(ts_str(value))
            if target not in (None, ""):
                if action == "press":
                    opts.append(("target", ts_str(target)))
                else:
                    extra_comment = f"(YAML target, not used by {action}: {target})"
        elif shape == "vt":
            args.append(ts_str(value if value not in (None, "") else target))
        elif shape == "t":
            args.append(ts_str(target if target is not None else "/"))
        elif shape == "t?":
            sel = target if target not in (None, "") else missing_target(value)
            args.append(ts_str(sel))
            if target not in (None, "") and value not in (None, ""):
                if action == "download":
                    args.append(ts_str(value))       # download(sel, expectName): the saved file name must contain it
                elif not st.get("save_as"):
                    extra_comment = f"(YAML value, not used by {action}: {value})"
        elif shape == "tv?":
            args.append(ts_str(target if target not in (None, "") else missing_target(value)))
        elif shape == "tv":
            args += [ts_str(target), ts_str("" if value is None else value)]
        elif shape == "n":
            try:
                n = float(str(value).strip())
                args.append(repr(int(n)) if n == int(n) else repr(n))
            except (TypeError, ValueError):
                args.append(ts_str(value))
                out.append(indent + self.todo("sleep:value", f"not a number: {value!r}", i))
        elif shape == "same":
            if target not in (None, ""):
                self.anomalies.append(f"step {i} assert_same: target+value in YAML (Python compares only the value)")
                args += [ts_str(target), ts_str(value)]
            else:
                left, sep, right = py_str(value).partition("=")
                if not sep:
                    self.anomalies.append(f"step {i} assert_same: no '=' in {value!r} (the Python runner fails here)")
                args += [ts_str(left.strip()), ts_str(right.strip())]
        elif shape == "read":
            args.append(ts_str(target))
            name = st.get("save_as") or value
            if name not in (None, ""):
                args.append(ts_str(name))

        if action == "use_company":
            if st.get("no_baseline"):
                opts.append(("noBaseline", "true"))
            if st.get("preconds"):
                opts.append(("preconds", ts_val(list(st["preconds"]))))
        if st.get("optional_env"):
            if self.optional_env_supported:
                opts.append(("optionalEnv", "true"))
            else:
                out.append(indent + self.todo("flag:optional_env", "precondition must not block the test when it cannot be set (spec D.8); API has no option for it", i))
        for k, name in FLAG_OPTS.items():
            if k not in st or st[k] is None:
                continue
            if k == "save_as" and action == "read_value":
                continue                                    # it is the second argument
            v = st[k]
            if k in ("optional", "inside_modal", "exact", "again", "fixed_date"):
                v = bool(v)
                if not v and k != "exact":
                    continue
                opts.append((name, "true" if v else "false"))
            elif k in ("timeout_ms", "nth"):
                try:
                    opts.append((name, repr(int(v))))
                except (TypeError, ValueError):
                    opts.append((name, ts_str(v)))
            else:
                opts.append((name, ts_str(py_str(v))))
        if note_is_read(str(note or "")):
            opts.append(("note", ts_str(note)))
        for k in st:
            if k not in HANDLED:
                out.append(indent + self.todo(f"key:{k}", f"unknown step key {k!r} = {st[k]!r} (looks like a YAML typo; ignored by the Python runner)", i))
        if extra_comment:
            out += comment_lines(extra_comment, indent)
        if opts:
            args.append("{ " + ", ".join(f"{k}: {v}" for k, v in opts) + " }")
        out.append(f"{indent}await app.{method}({', '.join(args)});")
        return out

    def body(self, steps: list[dict], indent: str = "  ") -> list[str]:
        out: list[str] = []
        i = 0
        while i < len(steps):
            if steps[i].get("always"):
                j = i
                block: list[str] = []
                while j < len(steps) and steps[j].get("always"):
                    block += self.step_lines(steps[j], j + 1, indent + "  ")
                    j += 1
                out.append(f"{indent}await app.cleanup(async () => {{")
                out += block
                out.append(f"{indent}}});")
                i = j
            else:
                out += self.step_lines(steps[i], i + 1, indent)
                i += 1
        return out


# ------------------------------------------------------------------------------------------------ case -> spec

def prepared_steps(case) -> list[dict]:
    """The steps the Studio would run, minus date rebasing (the library rebases at run time from app.meta)."""
    from framework import test_env
    from framework.step_runner import mark_window_steps
    steps = test_env.prepare_steps({"steps": case.steps, "preconditions": case.preconditions, "verification": None})
    steps = [dict(s) for s in steps]
    mark_window_steps(steps)
    return steps


def creates_data(steps: list[dict]) -> bool:
    from framework import test_env
    return bool(test_env._creates_data(steps))


def safe_name(s: str) -> str:
    return re.sub(r"[^A-Za-z0-9_.-]+", "_", str(s)).strip("._") or "x"


def module_dir(case) -> str:
    m = case.module or Path(case.source_file).stem
    return safe_name(str(m).lower()).lower()


def _clip(s: str, n: int) -> str:
    s = re.sub(r"\s+", " ", str(s)).strip()
    return s if len(s) <= n else s[: n - 1].rstrip(" ,.;:-") + "…"


def _humanize_screen(t: str) -> str:
    t = str(t).strip()
    return t if (">" in t or " " in t) else t.replace("_", " ").replace(".", " ").title()


def _is_save(st: dict) -> bool:
    a, v = st.get("action"), py_str(st.get("value") or "").upper()
    if a == "save_form":
        return True
    if a == "press" and v in ("F10", "END", "CONTROL+S"):
        return True
    return a in ("click", "click_text") and bool(re.search(r"\bsave\b", f"{st.get('target') or ''} {st.get('value') or ''}", re.I))


_QA_DATA = re.compile(r"\bQA_[A-Za-z0-9_]+")


def step_name(case, steps: list[dict]) -> str:
    """Goal -> step -> ... -> expected result, at most MAX_NAME characters."""
    title = re.sub(r"\s+", " ", str(case.title or case.id)).strip()
    if "→" in title or "->" in title:
        return _clip(title, MAX_NAME)
    mid: list[str] = []

    def add(s):
        if s and s not in mid:
            mid.append(s)
    for st in steps:
        a = st.get("action")
        if a == "use_company":
            add(f"in {_clip(py_str(st.get('value') or st.get('target') or ''), 40)}")
        elif a in ("set_setting", "ensure_setting") and not st.get("optional_env"):
            add(f"set {_clip(py_str(st.get('value')), 45)}")
        elif a == "open_screen":
            add(f"open {_clip(_humanize_screen(st.get('target') or st.get('value') or ''), 35)}")
        elif a == "goto":
            add(f"go to {_clip(py_str(st.get('target') or '/'), 35)}")
        elif a in ("fill", "set_party", "add_barcode", "click_text", "select"):
            m = _QA_DATA.search(py_str(st.get("value") or ""))
            if m:
                add(f"pick {m.group(0)}")
        elif a in ("read_value",):
            pass
        if _is_save(st):
            add("save")
    exp = ""
    for e in case.expected or []:
        if str(e).strip():
            exp = re.sub(r"^\s*\d+[).]\s*", "", str(e)).strip()
            break
    goal = _clip(title, 80)
    exp_txt = _clip(exp, 70) if exp else ""
    while True:
        parts = [goal] + mid + ([exp_txt] if exp_txt else [])
        name = ARROW.join(parts)
        if len(name) <= MAX_NAME or not mid:
            break
        # drop the middle step with the least information: pick lines first, then the last other one
        k = next((x for x in range(len(mid) - 1, -1, -1) if mid[x].startswith("pick ")), len(mid) - 1)
        mid.pop(k)
    return _clip(name, MAX_NAME)


def tag_of(s: str) -> str:
    return "@" + re.sub(r"[^A-Za-z0-9_.:-]+", "_", str(s))


def render_spec(case, optional_env_supported: bool | None = None) -> tuple[str, Emitter]:
    if optional_env_supported is None:
        optional_env_supported = lib_has("optionalEnv")
    steps = prepared_steps(case)
    em = Emitter(case.id, optional_env_supported)
    src = f"test-cases/{case.source_file}"
    H: list[str] = []
    H.append(f"// {case.id}: {re.sub(chr(10), ' ', str(case.title))}")
    H.append(f"// Source YAML: {src} (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)")
    H.append(f"// Module: {case.module}   Priority: {case.priority}")
    if case.tags:
        H.append(f"// Tags: {', '.join(str(t) for t in case.tags)}")
    if case.preconditions:
        H.append("// Preconditions:")
        for p in case.preconditions:
            H += comment_lines(f"- {p}", "", "//   ")
    if case.expected:
        H.append("// Expected:")
        for e in case.expected:
            H += comment_lines(f"- {e}", "", "//   ")
    if case.known_issue:
        H.append("// Known issue: yes")
    if case.destructive:
        H.append("// Destructive: yes")
    H.append("// spec-hash: {HASH}")
    name = step_name(case, steps)
    tags = [tag_of(case.id), tag_of(str(case.priority).lower()), tag_of(module_dir(case))]
    tags = list(dict.fromkeys(tags))
    meta = [f"id: {ts_str(case.id)}"]
    ver = (case.verification or {}).get("date") if isinstance(case.verification, dict) else None
    if ver:
        meta.append(f"verifiedOn: {ts_str(str(ver))}")
    meta.append(f"createsData: {'true' if creates_data(steps) else 'false'}")
    B: list[str] = ["import { test, expect } from '../../lib/fixtures';", ""]
    B.append(f"test({ts_str(name)}, {{ tag: [{', '.join(ts_str(t) for t in tags)}] }}, async ({{ app }}) => {{")
    B.append(f"  app.meta({{ {', '.join(meta)} }});")
    B += em.body(steps)
    B.append("});")
    text = "\n".join(H) + "\n" + "\n".join(B) + "\n"
    text = text.replace("// spec-hash: {HASH}", f"// spec-hash: {text_hash(text)}", 1)
    return text, em


def text_hash(text: str) -> str:
    """Hash of a spec's text with its own hash value blanked (CRLF-insensitive)."""
    t = text.replace("\r\n", "\n")
    t = HASH_RE.sub("// spec-hash: {HASH}", t, count=1)
    return hashlib.sha256(t.encode("utf-8")).hexdigest()[:16]


def edited(path: Path) -> bool:
    """True when the spec on disk was written or changed by a person (no hash, or the text no longer matches it)."""
    text = path.read_text(encoding="utf-8")
    m = HASH_RE.search(text.replace("\r\n", "\n"))
    return not m or m.group(1) != text_hash(text)


# ------------------------------------------------------------------------------------------------ run

def convert(cases, out: Path, dry_run: bool = False, optional_env_supported: bool | None = None) -> dict:
    rep = {"generated": [], "unchanged": [], "skipped_edited": [], "drafts": [], "errors": [],
           "todos": defaultdict(list), "anomalies": {}, "per_module": Counter()}
    for c in cases:
        if not c.steps:
            rep["drafts"].append({"id": c.id, "source": f"test-cases/{c.source_file}", "draft": bool(c.draft)})
            continue
        try:
            text, em = render_spec(c, optional_env_supported)
        except Exception as e:  # noqa: BLE001
            rep["errors"].append({"id": c.id, "error": f"{type(e).__name__}: {e}"})
            continue
        path = out / module_dir(c) / f"{safe_name(c.id)}.spec.ts"
        rel = path.relative_to(ROOT).as_posix() if path.is_relative_to(ROOT) else str(path)
        for t in em.todos:
            rep["todos"][t["kind"]].append({"id": c.id, "step": t["step"], "what": t["what"]})
        if em.anomalies:
            rep["anomalies"][c.id] = em.anomalies
        rep["per_module"][module_dir(c)] += 1
        if path.exists():
            if edited(path):
                rep["skipped_edited"].append({"id": c.id, "file": rel})
                continue
            if path.read_text(encoding="utf-8").replace("\r\n", "\n") == text:
                rep["unchanged"].append(rel)
                continue
        if not dry_run:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8", newline="\n")
        rep["generated"].append(rel)
    rep["todos"] = {k: v for k, v in sorted(rep["todos"].items())}
    rep["per_module"] = dict(sorted(rep["per_module"].items()))
    return rep


def summary(rep: dict) -> str:
    L = [f"specs written: {len(rep['generated'])}   unchanged: {len(rep['unchanged'])}   "
         f"skipped (edited by hand): {len(rep['skipped_edited'])}   drafts/no steps: {len(rep['drafts'])}   "
         f"errors: {len(rep['errors'])}",
         "per module: " + ", ".join(f"{k} {v}" for k, v in rep["per_module"].items())]
    if rep["todos"]:
        L.append("TODOs: " + ", ".join(f"{k} x{len(v)} ({len({x['id'] for x in v})} cases)" for k, v in rep["todos"].items()))
    if rep["anomalies"]:
        L.append(f"YAML anomalies (Python runner would fail/ignore): {len(rep['anomalies'])} cases")
    for s in rep["skipped_edited"][:20]:
        L.append(f"  edited, not overwritten: {s['file']}")
    for e in rep["errors"][:20]:
        L.append(f"  ERROR {e['id']}: {e['error']}")
    return "\n".join(L)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[1] if __doc__ else None)
    ap.add_argument("--all", action="store_true", help="every case of test-cases/")
    ap.add_argument("--case", action="append", default=[], help="a case id (repeatable)")
    ap.add_argument("--module", action="append", default=[], help="a module (case module or file stem)")
    ap.add_argument("--dry-run", action="store_true", help="write nothing, print what would happen")
    ap.add_argument("--out", default=str(DEFAULT_OUT), help="output folder (default test-scripts/tests)")
    a = ap.parse_args(argv)
    if not (a.all or a.case or a.module):
        ap.error("give --all, --case ID or --module NAME")
    from framework.case_loader import load_all
    cases = load_all()
    if not a.all:
        ids = {x.lower() for x in a.case}
        mods = {x.lower() for x in a.module}
        cases = [c for c in cases if c.id.lower() in ids or str(c.module).lower() in mods
                 or Path(c.source_file).stem.lower() in mods or module_dir(c) in mods]
        missing = ids - {c.id.lower() for c in cases}
        if missing:
            print(f"not found: {', '.join(sorted(missing))}", file=sys.stderr)
    out = Path(a.out)
    if not out.is_absolute():
        out = ROOT / out
    rep = convert(cases, out, dry_run=a.dry_run)
    rep["args"] = {"all": a.all, "case": a.case, "module": a.module, "dry_run": a.dry_run, "out": str(out)}
    if not a.dry_run:
        REPORT.parent.mkdir(parents=True, exist_ok=True)
        REPORT.write_text(json.dumps(rep, indent=1, ensure_ascii=False), encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    print(summary(rep))
    if not a.dry_run:
        print(f"report: {REPORT.relative_to(ROOT).as_posix()}")
    return 1 if rep["errors"] else 0


if __name__ == "__main__":
    sys.exit(main())
