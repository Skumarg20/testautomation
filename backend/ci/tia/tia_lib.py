"""Shared helpers for the test-impact-analysis (TIA) pipeline.

Every backend/ci/tia/*.py script imports this module. Python 3.11+, the only third-party package is PyYAML
(already in requirements.txt). Nothing here prints a credential: the scripts never see one.

What lives here:
  * glob matching with '**' (fnmatch does not understand '**')
  * the spec catalogue: one record per test-scripts/tests/**/*.spec.ts, read from the header comment and the code
  * the history store (durations, pass/fail/flaky per test id) kept on the `tia-state` branch
  * small JSON/YAML read/write helpers
"""
from __future__ import annotations

import functools
import json
import os
import re
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any, Iterable

import yaml

REPO_ROOT = Path(__file__).resolve().parents[3]
PW_DIR = REPO_ROOT / "test-scripts"
TESTS_DIR = PW_DIR / "tests"
DEFAULT_MAP = Path(__file__).resolve().parent / "impact-map.yaml"

PRIORITY_RANK = {"p0": 0, "p1": 1, "p2": 2, "p3": 3}


# --------------------------------------------------------------------------- io helpers
def read_json(path: str | Path, default: Any = None) -> Any:
    p = Path(path)
    if not p.exists():
        return default
    with p.open(encoding="utf-8") as fh:
        return json.load(fh)


def write_json(path: str | Path, data: Any) -> None:
    p = Path(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(p.suffix + ".tmp")
    with tmp.open("w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=2, ensure_ascii=False, default=_json_default)
        fh.write("\n")
    tmp.replace(p)  # never leave half a file behind


def _json_default(o: Any) -> Any:
    if hasattr(o, "__dataclass_fields__"):
        return asdict(o)
    if isinstance(o, set):
        return sorted(o)
    raise TypeError(f"not JSON serialisable: {type(o)}")


def load_map(path: str | Path | None = None) -> dict:
    with Path(path or DEFAULT_MAP).open(encoding="utf-8") as fh:
        return yaml.safe_load(fh)


# --------------------------------------------------------------------------- glob with **
@functools.lru_cache(maxsize=4096)
def _glob_re(pattern: str) -> re.Pattern[str]:
    """Translate a path glob to a regex. '**' = any number of path segments, '*' = within one segment,
    '?' = one character, '{a,b}' = alternatives. Matching is case-insensitive (Windows-authored repos)."""
    i, out = 0, []
    while i < len(pattern):
        c = pattern[i]
        if pattern.startswith("**/", i):
            out.append("(?:.*/)?")
            i += 3
        elif pattern.startswith("**", i):
            out.append(".*")
            i += 2
        elif c == "*":
            out.append("[^/]*")
            i += 1
        elif c == "?":
            out.append("[^/]")
            i += 1
        elif c == "{":
            j = pattern.index("}", i)
            alts = pattern[i + 1 : j].split(",")
            out.append("(?:" + "|".join(re.escape(a) for a in alts) + ")")
            i = j + 1
        else:
            out.append(re.escape(c))
            i += 1
    return re.compile("^" + "".join(out) + "$", re.IGNORECASE)


def glob_match(path: str, pattern: str) -> bool:
    return bool(_glob_re(pattern.replace("\\", "/")).match(path.replace("\\", "/")))


def any_match(path: str, patterns: Iterable[str]) -> str | None:
    """The first pattern that matches, or None."""
    for p in patterns or ():
        if glob_match(path, p):
            return p
    return None


# --------------------------------------------------------------------------- spec catalogue
@dataclass
class Spec:
    id: str
    file: str                      # relative to test-scripts/, e.g. tests/purchase/TC_CPUR_001.spec.ts
    module: str
    priority: str                  # p0..p3 (missing -> p2, flagged by validate.py)
    category: str = ""             # CORE / SUPPORTING / ""
    title: str = ""
    tags: list[str] = field(default_factory=list)
    company: str = ""              # first useCompany(...) -> the data partition this test lives in
    companies: list[str] = field(default_factory=list)
    creates_data: bool = True      # unknown -> assume it writes (safe)
    changes_settings: bool = False
    serial: bool = False
    smoke: bool = False
    est_s: float = 120.0
    problems: list[str] = field(default_factory=list)


_RE_MODULE = re.compile(r"^//\s*Module:\s*(\S+)(?:\s+Priority:\s*(\S+))?(?:\s+Category:\s*(\S+))?", re.M)
_RE_TAGLINE = re.compile(r"^//\s*Tags:\s*(.+)$", re.M)
_RE_TEST_TAGS = re.compile(r"tag:\s*\[([^\]]*)\]")
_RE_TEST_TITLE = re.compile(r"^test(?:\.\w+)?\(\s*'((?:[^'\\]|\\.)*)'", re.M)
_RE_META_ID = re.compile(r"app\.meta\(\{[^}]*\bid:\s*'([^']+)'")
_RE_CREATES = re.compile(r"createsData:\s*(true|false)")
_RE_COMPANY = re.compile(r"useCompany\('([^']+)'")
_RE_SETTING = re.compile(r"app\.(?:setSetting|ensureSetting|formSetting)\(")
_RE_SLEEP = re.compile(r"app\.sleep\(([\d.]+)\)")
_RE_STEP = re.compile(r"await app\.")


def estimate_seconds(text: str) -> float:
    """Duration guess for a spec that has no history yet: its fixed sleeps + ~1.2 s per app step + 15 s of
    sign-in check / baseline / teardown. Measured against the code on 2026-12-15: median 90 s, mean 123 s."""
    sleeps = sum(float(x) for x in _RE_SLEEP.findall(text))
    return round(sleeps + 1.2 * len(_RE_STEP.findall(text)) + 15.0, 1)


def parse_spec(path: Path, cfg: dict | None = None) -> Spec:
    text = path.read_text(encoding="utf-8", errors="replace")
    rel = path.relative_to(PW_DIR).as_posix()
    folder = path.parent.name
    problems: list[str] = []

    m = _RE_MODULE.search(text)
    module = (m.group(1) if m else folder).lower()
    priority = ((m.group(2) if m else None) or "").lower()
    category = ((m.group(3) if m else None) or "").upper()
    if not m:
        problems.append("no '// Module:' header line")
    if priority not in PRIORITY_RANK:
        problems.append(f"priority missing/unknown ({priority or '-'}): treated as p2")
        priority = "p2"
    if module != folder and folder != "_smoke":
        problems.append(f"header module '{module}' differs from folder '{folder}'")

    tags: list[str] = []
    tm = _RE_TAGLINE.search(text)
    if tm:
        tags += [t.strip() for t in tm.group(1).split(",") if t.strip()]
    for block in _RE_TEST_TAGS.findall(text):
        tags += [t.strip().strip("'\"") for t in block.split(",") if t.strip()]

    mid = _RE_META_ID.search(text)
    sid = mid.group(1) if mid else path.name.removesuffix(".spec.ts")
    if not mid:
        problems.append("no app.meta({ id }) - id taken from the file name")

    cr = _RE_CREATES.search(text)
    creates = (cr.group(1) == "true") if cr else True
    if not cr:
        problems.append("createsData not declared: treated as true (writes data)")

    companies = list(dict.fromkeys(_RE_COMPANY.findall(text)))
    title_m = _RE_TEST_TITLE.search(text)

    cfg = cfg or {}
    serial_cfg = cfg.get("serial", {})
    smoke_cfg = cfg.get("smoke", {})
    tagset = {t.lower() for t in tags}
    serial = ("@serial" in tagset or module in serial_cfg.get("modules", [])
              or sid in serial_cfg.get("ids", []))
    est = estimate_seconds(text)
    explicit_smoke = "@smoke" in tagset or folder == "_smoke" or sid in smoke_cfg.get("ids", [])
    # a rule-picked smoke test must also be short: smoke is the fail-fast gate (TC_COTH_127 idles 30 min)
    rule_smoke = est <= float(smoke_cfg.get("max_test_seconds", 120)) and any(
        module == r.get("module") and category == r.get("category", category)
        and priority == r.get("priority", priority) for r in smoke_cfg.get("rules", []))
    smoke = explicit_smoke or rule_smoke
    if not companies:
        problems.append("no useCompany(): runs on whatever company the previous test left open")

    return Spec(
        id=sid, file=rel, module=module, priority=priority, category=category,
        title=title_m.group(1) if title_m else "", tags=sorted(set(tags)),
        company=companies[0] if companies else "_none", companies=companies,
        creates_data=creates, changes_settings=bool(_RE_SETTING.search(text)),
        serial=serial, smoke=smoke, est_s=est, problems=problems,
    )


def load_catalog(cfg: dict | None = None, tests_dir: Path = TESTS_DIR) -> list[Spec]:
    specs = [parse_spec(p, cfg) for p in sorted(tests_dir.rglob("*.spec.ts"))]
    return specs


# --------------------------------------------------------------------------- history
class History:
    """Per-test history, kept as JSON on the tia-state branch.

    { "tests": { "<id>": { "runs": 12, "fails": 1, "flaky": 1, "avg_s": 88.4,
                            "last": ["passed","flaky",...newest last, max 20], "last_failed_run": "123456" } },
      "runs": [ {"run_id": "...", "at": "...", "selected": n, "failed": n, "wall_s": n, "verdict": "GO"} ] }
    """

    KEEP = 20

    def __init__(self, data: dict | None = None):
        self.data = data or {"tests": {}, "runs": []}
        self.data.setdefault("tests", {})
        self.data.setdefault("runs", [])

    @classmethod
    def load(cls, path: str | Path | None) -> "History":
        return cls(read_json(path, None) if path else None)

    def duration(self, spec: Spec) -> float:
        h = self.data["tests"].get(spec.id)
        return float(h["avg_s"]) if h and h.get("avg_s") else spec.est_s

    def recently_bad(self, test_id: str, window: int = 5) -> bool:
        h = self.data["tests"].get(test_id)
        return bool(h) and any(s in ("failed", "flaky", "timedOut") for s in h.get("last", [])[-window:])

    def flaky_rate(self, test_id: str) -> float:
        h = self.data["tests"].get(test_id)
        return (h.get("flaky", 0) / h["runs"]) if h and h.get("runs") else 0.0

    def record(self, test_id: str, status: str, seconds: float, run_id: str) -> None:
        h = self.data["tests"].setdefault(test_id, {"runs": 0, "fails": 0, "flaky": 0, "avg_s": 0.0, "last": []})
        if status in ("passed", "flaky") and seconds > 0:
            # exponential moving average: recent runs count more, one slow outlier does not dominate
            h["avg_s"] = round(seconds if not h["avg_s"] else 0.7 * h["avg_s"] + 0.3 * seconds, 1)
        h["runs"] += 1
        if status in ("failed", "timedOut"):
            h["fails"] += 1
            h["last_failed_run"] = run_id
        if status == "flaky":
            h["flaky"] += 1
        h["last"] = (h["last"] + [status])[-self.KEEP:]

    def save(self, path: str | Path) -> None:
        self.data["runs"] = self.data["runs"][-200:]
        write_json(path, self.data)


def env(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()
