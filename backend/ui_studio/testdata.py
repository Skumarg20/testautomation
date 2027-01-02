"""Test data FIRST, then the tests (24-Dec-2026).

The owner's rule: with any new MargBooks login or environment, the QA data the chosen test cases use (items,
parties, suppliers, banks, agencies of test-scripts/lib/qa_data.json) is checked and the missing records are created
BEFORE the tests start, and the tester is told what is made.

  needs(cases)              {company: [catalogue names]} the cases' scripts use (read from the spec files)
  todo(owner, cases)        the part of it not yet confirmed for this login + URL (prepared_data.json)
  prepare_for_run(job, cases, log)
                            runs test-scripts/studio_tools/prepareData.spec.ts once per company with the run's login,
                            before the first test; job["data"] keeps what was there / created / could not be made
  forget(owner, company, names)
                            a test failed on one of them: it is checked again next time
Confirmed records are trusted for CONFIRM_DAYS, then checked again (someone may delete them).
"""
from __future__ import annotations

import json
import os
import re
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PW = ROOT / "test-scripts"
CONFIRM_DAYS = 7
MINUTES_PER_RECORD = 3          # creating one record (an item with its stock purchase is the slowest)
_lock = threading.Lock()
_CAT: dict | None = None


def catalogue() -> dict:
    global _CAT
    if _CAT is None:
        try:
            _CAT = json.loads((ROOT / "test-scripts" / "lib" / "qa_data.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            _CAT = {"items": {}, "ledgers": {}, "agencies": []}
    return _CAT


def names() -> list[str]:
    c = catalogue()
    return [*c.get("items", {}), *c.get("ledgers", {}), *c.get("agencies", [])]


def setup_entries() -> dict[str, dict]:
    """Setup that is not a record (1-Jan-2027), e.g. the company's default Sale Bill template: {name: spec}. A script
    needs one when it matches the entry's `usedBy` pattern (lib/qaData.ts needed() does the same)."""
    return dict(catalogue().get("config") or {})


def used_in(text: str) -> list[str]:
    """Catalogue names used in a script's text, as whole names (QA_Item_GST12 is not QA_Item_GST12_x)."""
    found = set(_TOKEN.findall(text or ""))
    got = [n for n in names() if n in found]
    for n, s in setup_entries().items():
        try:
            if re.search(str(s.get("usedBy") or "(?!)"), text or ""):
                got.append(n)
        except re.error:
            continue
    return got


_TOKEN = re.compile(r"(?<![A-Za-z0-9_])(QA_[A-Za-z0-9_]+)")


# useCompany('X'), and the helpers that open a company for a spec: switchCompany(page, 'X'), id.enterCompany(app, 'X')
_OPEN = r"""(?:useCompany\(|(?:switch|enter)Company\(\s*[A-Za-z_$][\w$]*\s*,)"""
_USE_CO = re.compile(_OPEN + r"""\s*['"]([^'"]+)['"]""")


def _spec_text(case: dict) -> str:
    rel = str(case.get("pw_spec") or "")
    for p in ("test-scripts/", "pw/"):
        if rel.startswith(p):
            rel = rel[len(p):]
    if rel:
        try:
            return (PW / rel).read_text(encoding="utf-8")
        except OSError:
            return ""
    if case.get("direct_code"):
        return str(case["direct_code"])
    # a Studio step case: its steps' values (the company is its use_company step)
    steps = case.get("steps") or []
    co = next((str(st.get("value")) for st in steps if st.get("action") == "use_company" and st.get("value")), "")
    return (f"useCompany('{co}')\n" if co else "") + json.dumps(steps, ensure_ascii=False)


_USE_ARG = re.compile(_OPEN + r"""\s*([A-Za-z_$][\w$]*)(?:\.([A-Za-z_$][\w$]*))?""")
# id.enterCompany(app): the helper's own default, the COMPANY of the module it comes from (1-Jan-2027, FE_IT_*)
_ENTER_DEFAULT = re.compile(r"""\b([A-Za-z_$][\w$]*)\.enterCompany\(\s*[A-Za-z_$][\w$]*\s*\)""")
_LIBS: dict[str, str] = {}


def _lib_text(rel_from_spec: str) -> str:
    """Text of a lib module a spec imports ('../../lib/outstandingSteps' -> test-scripts/lib/outstandingSteps.ts)."""
    name = rel_from_spec.rsplit("/", 1)[-1].removesuffix(".ts").removesuffix(".js")
    if name not in _LIBS:
        try:
            _LIBS[name] = (PW / "lib" / f"{name}.ts").read_text(encoding="utf-8")
        except OSError:
            _LIBS[name] = ""
    return _LIBS[name]


def _const(text: str, name: str) -> str:
    m = re.search(rf"""\bconst\s+{re.escape(name)}\s*(?::\s*string\s*)?=\s*['"]([^'"]+)['"]""", text)
    return m.group(1) if m else ""


def company_of(text: str, fallback: str = "") -> str:
    """The company a script opens: useCompany('QA ...'), or the constant it passes (COMPANY, os.COMPANY, ...) read
    from the spec or the lib module it is imported from; else the case's own company."""
    m = _USE_CO.search(text)
    if m:
        return m.group(1).strip()
    a = _USE_ARG.search(text)
    if a:
        ns, attr = a.group(1), a.group(2)
        if attr:                                   # os.COMPANY: import * as os from '../../lib/outstandingSteps'
            im = re.search(rf"""import\s+\*\s+as\s+{re.escape(ns)}\s+from\s+['"]([^'"]+)['"]""", text)
            if im and _const(_lib_text(im.group(1)), attr):
                return _const(_lib_text(im.group(1)), attr)
        else:
            v = _const(text, ns)                   # const COMPANY = 'QA ...' in the spec
            if v:
                return v
            al = re.search(rf"""\bconst\s+{re.escape(ns)}\s*=\s*([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)""", text)
            if al:                                 # const COMPANY = os.COMPANY;
                got = company_of(f"useCompany({al.group(1)}.{al.group(2)})\n" + text.replace("useCompany(", "useCo("), "")
                if got:
                    return got
            im = re.search(rf"""import\s*\{{[^}}]*\b{re.escape(ns)}\b[^}}]*\}}\s*from\s+['"]([^'"]+)['"]""", text)
            if im and _const(_lib_text(im.group(1)), ns):
                return _const(_lib_text(im.group(1)), ns)
    e = _ENTER_DEFAULT.search(text)
    if e:
        im = re.search(rf"""import\s+\*\s+as\s+{re.escape(e.group(1))}\s+from\s+['"]([^'"]+)['"]""", text)
        if im and _const(_lib_text(im.group(1)), "COMPANY"):
            return _const(_lib_text(im.group(1)), "COMPANY")
    known = _qa_companies()
    c = re.search(r"Company:\s*(QA [A-Za-z]+(?: [A-Za-z]+)*?)(?=\s*[(.,;\n]|\s+-|$)", text)
    if c and c.group(1).strip() in known:          # the header note: '// Company: QA GST Billing General (...)'
        return c.group(1).strip()
    for q in re.finditer(r"""['"](QA [A-Z][A-Za-z]+(?: [A-Z][A-Za-z]+)*)['"]""", text):
        if q.group(1) in known:                    # for (const company of ['QA Chemist', ...]): the first one
            return q.group(1)
    return fallback


_KNOWN: set[str] | None = None


def _qa_companies() -> set[str]:
    """The QA companies of test-scripts/lib/qa_world.json."""
    global _KNOWN
    if _KNOWN is None:
        try:
            _KNOWN = set(json.loads((ROOT / "test-scripts" / "lib" / "qa_world.json").read_text(encoding="utf-8"))["companies"])
        except (OSError, ValueError, KeyError):
            _KNOWN = set()
    return _KNOWN


def _code_only(text: str) -> str:
    """The script without its comments (// to the end of a line, /* ... */), so names in notes do not count. Text in
    quotes is kept as it is: 'xpath=//div[...]' is not a comment."""
    out, i, n, q = [], 0, len(text), ""
    while i < n:
        ch = text[i]
        if q:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(text[i + 1])
                i += 2
                continue
            if ch == q:
                q = ""
            i += 1
        elif ch in "'\"`":
            q = ch
            out.append(ch)
            i += 1
        elif text.startswith("//", i):
            k = text.find("\n", i)
            i = n if k < 0 else k
        elif text.startswith("/*", i):
            k = text.find("*/", i + 2)
            i = n if k < 0 else k + 2
            out.append(" ")
        else:
            out.append(ch)
            i += 1
    return "".join(out)


def needs(cases: list[dict]) -> dict[str, list[str]]:
    """{company: [names]} for the cases: the company their script opens (useCompany) and the records it uses."""
    out: dict[str, set[str]] = {}
    for c in cases:
        text = _spec_text(c)
        got = used_in(_code_only(text) if c.get("pw_spec") or c.get("direct_code") else text)   # not in comments
        if not got:
            continue
        co = company_of(text, str(c.get("company") or (c.get("ver") or {}).get("company") or "")).strip()
        if not co.startswith("QA "):
            continue                         # only QA companies get QA data
        out.setdefault(co, set()).update(got)
    return {co: sorted(v) for co, v in out.items()}


def state_file() -> Path:
    if os.environ.get("STUDIO_DB"):
        return Path(os.environ["STUDIO_DB"]).parent / "prepared_data.json"
    return Path(__file__).resolve().parents[1] / "config" / "prepared_data.json"


def _key(owner: dict | None) -> str:
    from ui_studio import companies
    return companies._pkey(owner)


def _load() -> dict:
    try:
        return json.loads(state_file().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _write(d: dict) -> None:
    f = state_file()
    f.parent.mkdir(parents=True, exist_ok=True)
    tmp = f.with_suffix(".tmp")
    tmp.write_text(json.dumps(d, indent=1, ensure_ascii=False), encoding="utf-8")
    tmp.replace(f)


def confirmed(owner: dict | None, company: str) -> dict[str, float]:
    """{name: when it was last seen there} for this login + URL + company."""
    return dict((_load().get(_key(owner)) or {}).get(company) or {})


def confirm(owner: dict | None, company: str, got: list[str]) -> None:
    if not got:
        return
    with _lock:
        d = _load()
        co = d.setdefault(_key(owner), {}).setdefault(company, {})
        now = time.time()
        for n in got:
            co[n] = now
        _write(d)


def forget(owner: dict | None, company: str, gone: list[str]) -> None:
    with _lock:
        d = _load()
        co = (d.get(_key(owner)) or {}).get(company) or {}
        if any(co.pop(n, None) is not None for n in gone):
            _write(d)


def target_of(cases: list[dict]) -> dict[str, str]:
    """{QA company: the company it opens in this run}: a run in the QA's own company (company_mode.py) maps them."""
    out: dict[str, str] = {}
    for c in cases:
        for k, v in (c.get("_company_map") or {}).items():
            out.setdefault(k, v)
    return out


def todo(owner: dict | None, cases: list[dict]) -> dict[str, list[str]]:
    """The records still to check or create before these cases run, per company."""
    fresh = time.time() - CONFIRM_DAYS * 86400
    out = {}
    tgt = target_of(cases)
    for co, want in needs(cases).items():
        ok = confirmed(owner, tgt.get(co, co))
        left = [n for n in want if ok.get(n, 0) < fresh]
        if left:
            out[co] = left
    return out


def enabled() -> bool:
    return os.environ.get("STUDIO_DATA_PREP", "1") != "0"


def _say(job: dict, log, m: str) -> None:
    m = str(m).strip()
    log("Test data: " + m)
    job["note"] = ("Preparing test data — " + m)[:300]


def prepare_for_run(job: dict, cases: list[dict], log, stop: threading.Event | None = None) -> list[dict]:
    """Before the first test: the data the cases use, per company, with the run's login. Never raises: what could not
    be made is reported (job["data"]) and the tests still run (a test that needs it will say so)."""
    from ui_studio import direct, executor
    owner = job.get("_owner")
    plan = todo(owner, cases)
    job["data"] = []
    if not plan or not enabled():
        return job["data"]
    total = sum(len(v) for v in plan.values())
    log(f"Test data: before the tests start, {total} record(s) the tests use are checked in "
        + "; ".join(f"{co} ({', '.join(v)})" for co, v in plan.items())
        + ". What is missing is created now; this is done once for your login.")
    tgt = target_of(cases)
    for co, want in plan.items():
        if stop is not None and stop.is_set():
            break
        real = tgt.get(co, co)               # the QA's own company in a 'mine' run (company_mode.py)
        entry = {"company": real, "want": want, "have": [], "created": [], "failed": {}, "state": "running"}
        job["data"].append(entry)
        first = next((c for c in cases if co.lower() == str(c.get("company") or "").lower()), cases[0])
        out = Path(job["dir"]) / f"_data_{re.sub(r'[^A-Za-z0-9]+', '_', co)}"
        out.mkdir(parents=True, exist_ok=True)

        def on_log(line, _e=entry):
            s = str(line)
            if "[data]" in s:
                _say(job, log, s.split("[data]", 1)[1])
            elif s.strip().startswith(("Signing in", "Signed in")):
                job["note"] = "Preparing test data — " + s.strip()[:200]
        try:
            job["next_title"] = f"Preparing test data in {real}…"
            mapped = {"COMPANY_MAP": f"{co}={real}", "QA_AUTO_COMPANY": "0", "STUDIO_RUN_COMPANY": real} if real != co else {}
            with executor._slot(job, dict(first, company=real, steps=[{"action": "use_company", "value": real}])):
                job["title"] = f"Preparing test data in {real}…"
                r = direct.run_tool("prepareData", owner, out, {}, on_log, stop,
                                    {"STUDIO_DATA_COMPANY": co, "STUDIO_DATA_NAMES": ",".join(want), **mapped},
                                    (5 + len(want) * MINUTES_PER_RECORD) * 60)
            try:
                d = json.loads((out / "data.json").read_text(encoding="utf-8"))
            except (OSError, ValueError):
                d = {}
            entry.update(have=list(d.get("have") or []), created=list(d.get("created") or []),
                         failed=dict(d.get("failed") or {}))
            if not r["ok"] and not entry["have"] and not entry["created"]:
                entry["failed"] = entry["failed"] or {n: str(r["error"])[:300] for n in want}
            confirm(owner, real, entry["have"] + entry["created"])
            entry["state"] = "done"
        except executor.Stopped:
            entry["state"] = "stopped"
            raise
        except Exception as e:  # noqa: BLE001
            entry.update(state="error", failed={n: str(e)[:300] for n in want if n not in entry["created"]})
        made = entry["created"]
        bad = entry["failed"]
        log(f"Test data in {real}: {len(entry['have'])} already there"
            + (f", created now: {', '.join(made)}" if made else "")
            + (f". Could NOT be created: {'; '.join(f'{n} ({w})' for n, w in bad.items())} — tests that use them may fail"
               if bad else ""))
    job.pop("note", None)
    return job["data"]


def failed_names(job: dict) -> dict[str, str]:
    """{name: why} of every record this run could not make."""
    out = {}
    for e in job.get("data") or []:
        out.update(e.get("failed") or {})
    return out


def explain_failure(job: dict, case: dict, error: str) -> str:
    """A failed test whose error names a record that could not be made, or a catalogue record at all: say so."""
    bad = failed_names(job)
    for n, why in bad.items():
        if n in (error or ""):
            return f"Test data missing: {n} could not be created before the run ({why}). {error}"
    return error


def after_failure(job: dict, case: dict, error: str) -> None:
    """A test failed on a catalogue record: it is checked again before the next run."""
    hit = [n for n in used_in(error or "")]
    if hit:
        co = next(iter(needs([case]) or {}), "")
        if co:
            forget(job.get("_owner"), co, hit)


def summary(owner: dict | None, cases: list[dict]) -> dict:
    """For the message before a run: what will be checked/created first and about how long it takes."""
    plan = todo(owner, cases) if enabled() else {}
    tgt = target_of(cases)                   # shown with the company it is made in (the QA's own, in a 'mine' run)
    plan = {tgt.get(co, co): v for co, v in plan.items()}
    n = sum(len(v) for v in plan.values())
    return {"plan": plan, "records": n, "minutes": n * MINUTES_PER_RECORD if n else 0}
