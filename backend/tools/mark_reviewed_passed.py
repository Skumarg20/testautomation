"""Mark the reviewer-verified test cases whose Playwright script passed live (test-scripts/server-tests.txt) as
"verified + passed" in their YAML, so Test cases > "Verified & ready to use" lists all of them.

    python -m tools.mark_reviewed_passed <folder with the result sheets>

* A case already in test-cases/ gets a `verification:` block (status verified, reviewer, the passed script).
* A case that exists only as a script (Outstanding FE_OS, Invoice Design FE_ID) is added to
  test-cases/library/reviewed_playwright.yaml with no Studio steps: the Studio runs its Playwright script.
A case that already has a verification block is left as it is. Run it again after new results: it adds only what
is missing.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import openpyxl
import yaml

ROOT = Path(__file__).resolve().parents[2]
LIST = ROOT / "test-scripts" / "server-tests.txt"
NEW_FILE = ROOT / "test-cases" / "library" / "reviewed_playwright.yaml"
DATE = __import__("datetime").date.today().isoformat()   # the day the new ones are marked

SHEETS = {  # file: (sheet, id column, reviewer, where the company is)
    "accounting test cases11_12_corrected.xlsx": ("Sheet1", "TC ID", "QA reviewer (accounting test cases11_12.xlsx)"),
    "Outstanding_FE_OS_001-020_Results.xlsx": ("Results", "TC ID", "QA reviewer (Outstanding FE_OS_001-020 sheet)"),
    "Invoice_Design_Final_Report.xlsx": ("Case Results", "TC ID", "QA reviewer (invoice_design_2_reviewed.xlsx)"),
    "TestCase_withRemark.xlsx": ("Item", "TC ID", "QA reviewer (TestCase_withRemark.xlsx, Item sheet)"),
    "control room.xlsx": ("Sheet1", "TC ID", "Preeti (control room.xlsx, Control Room review)"),
    "TestCases (3).xlsx": ("Outstanding", "TC ID", "QA reviewer (TestCases (3).xlsx, Outstanding FE_OS_020-045)"),
}
COMPANY = {"FE_CR_001": "QA Computer Hardware", "FE_OS_035": "QA Automobile", "FE_OS_02": "QA GST Billing General",
           "FE_OS_03": "QA GST Billing General", "FE_OS_04": "QA GST Billing General", "FE_OS": "QA Chemist", "FE_ID": "QA GST Chemist", "FE_CR": "QA GST Chemist"}
_CO = re.compile(r"Company:?\s*(QA [A-Za-z ]+?)\s*(?:[(.,;\n]|$)")


def _rows(folder: Path) -> dict[str, dict]:
    out: dict[str, dict] = {}
    for f, (sh, idc, who) in SHEETS.items():
        if not (folder / f).is_file():          # a result sheet that is not in this folder
            continue
        ws = openpyxl.load_workbook(folder / f, read_only=True, data_only=True)[sh]
        rows = list(ws.iter_rows(values_only=True))
        hdr = [str(h or "").strip() for h in rows[0]]
        for r in rows[1:]:
            d = {hdr[i]: r[i] for i in range(min(len(hdr), len(r)))}
            tid = str(d.get(idc) or "").strip()
            if tid:
                out[tid] = d | {"_reviewer": who, "_sheet": f}
    return out


def _company(tid: str, row: dict) -> str:
    for k, v in COMPANY.items():
        if tid.startswith(k):
            return v
    m = _CO.search(str(row.get("Preconditions") or ""))
    return m.group(1).strip() if m else ""


def _block(tid: str, spec: str, row: dict, indent: str = "  ") -> list[str]:
    v = {"status": "verified", "company": _company(tid, row), "date": DATE, "reviewed_by": row["_reviewer"],
         "playwright": {"spec": spec, "result": "passed", "date": DATE},
         "source": f"{row['_sheet']} (reviewer-verified; the Playwright script passed in the live app)"}
    text = yaml.safe_dump({"verification": v}, sort_keys=False, allow_unicode=True, width=200)
    return [indent + ln for ln in text.rstrip("\n").split("\n")]


def main(folder: Path) -> int:
    specs = {Path(s).name[:-len(".spec.ts")]: "test-scripts/" + s.strip() for s in LIST.read_text().splitlines() if s.strip()}
    rows = _rows(folder)
    files = {}
    for f in list((ROOT / "test-cases").rglob("*.yaml")):
        if "saved" in f.parts or f == NEW_FILE:
            continue
        files[f] = f.read_text(encoding="utf-8")
    added, new_cases, kept = [], [], []
    for tid, spec in specs.items():
        row = rows.get(tid) or {"_reviewer": "anuj.r@margbooks.net", "_sheet": "Ten Points Test Cases.xlsx"}
        hit = next((f for f, t in files.items() if re.search(rf"(?m)^- id: {re.escape(tid)}\s*$", t)), None)
        if hit is None:
            new_cases.append((tid, spec, row))
            continue
        lines = files[hit].split("\n")
        start = next(i for i, ln in enumerate(lines) if re.match(rf"^- id: {re.escape(tid)}\s*$", ln))
        end = next((i for i in range(start + 1, len(lines)) if lines[i].startswith("- id:")), len(lines))
        if any(ln.startswith("  verification:") for ln in lines[start:end]):
            kept.append(tid)
            continue
        while end > start and not lines[end - 1].strip():
            end -= 1
        lines[end:end] = _block(tid, spec, row)
        files[hit] = "\n".join(lines)
        hit.write_text(files[hit], encoding="utf-8")
        added.append(tid)
    have = yaml.safe_load(NEW_FILE.read_text(encoding="utf-8")) if NEW_FILE.exists() else []
    have_ids = {c["id"] for c in have or []}
    for tid, spec, row in new_cases:
        if tid in have_ids:
            kept.append(tid)
            continue
        pri = str(row.get("Priority") or "P2").lower()
        have.append({"id": tid, "module": "accounting" if tid.startswith("FE_OS") else "utilities",
                     "title": str(row.get("Title") or tid).strip(), "priority": pri if pri in ("p1", "p2", "p3") else "p2",
                     "tags": ["reviewed", "playwright"], "destructive": True, "draft": False,
                     "preconditions": [f"Runs its Playwright script {spec} (no Studio steps)"],
                     "expected": [str(row.get("Expected Result (sheet)") or "").strip()] if row.get("Expected Result (sheet)") else [],
                     "steps": [],
                     "verification": yaml.safe_load("\n".join(x[2:] for x in _block(tid, spec, row)))["verification"]})
    if new_cases:
        NEW_FILE.write_text("# Reviewer-verified cases that exist only as a Playwright script (tools/mark_reviewed_passed.py)\n"
                            + yaml.safe_dump(have, sort_keys=False, allow_unicode=True, width=200), encoding="utf-8")
    print(f"verification added: {len(added)} · new cases: {len([c for c in new_cases if c[0] not in have_ids])} · "
          f"already had it: {len(kept)}")
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1] if len(sys.argv) > 1 else Path.home() / "Downloads")))
