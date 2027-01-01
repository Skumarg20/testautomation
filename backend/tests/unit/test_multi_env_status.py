"""Stable tests across many environments, phase 0/1 (1-Jan-2027): a result says what really happened.

The 27-case pre-production run of 31-Dec-2026 counted a company that could not be set up, a server that did not answer
and missing setup data as plain failures, and a passed case showed a NOTE line as its "first error". These checks keep
the runners' words in line with the framework's (lib/app.ts, lib/fixtures.ts, lib/overlays.ts)."""
import json
import re
import shutil
import subprocess

import pytest

from config.settings import ROOT
from ui_studio import direct, testdata

PW = ROOT / "test-scripts"


def _report(status: str, annotations=None, expected="passed") -> dict:
    return {"suites": [{"specs": [{"tests": [{"expectedStatus": expected, "annotations": annotations or [],
                                              "results": [{"status": status, "annotations": []}]}]}]}]}


def test_blocked_annotation_is_blocked_not_failed():
    rep = _report("failed", [{"type": "blocked", "description": 'Salt Master: asked "Yes", after save it is "No"'}])
    assert direct.spec_outcome(rep) == ("blocked", 'Salt Master: asked "Yes", after save it is "No"')


def test_missing_setup_data_is_blocked_data():
    rep = _report("failed", [{"type": "blocked", "description": "data: precondition: a company default is marked"}])
    kind, why = direct.spec_outcome(rep)
    assert kind == "blocked" and why.startswith("data: precondition:")


def test_a_skipped_test_is_not_a_pass():
    rep = _report("skipped", [{"type": "skip", "description": "TradeMismatch: not a chemist company"}], expected="skipped")
    assert direct.spec_outcome(rep) == ("skipped", "TradeMismatch: not a chemist company")


def test_a_pass_with_a_build_note_is_a_plain_pass():
    rep = _report("passed", [{"type": "build", "description": "4.3.623.b"}])
    assert direct.spec_outcome(rep) == ("", "")
    assert direct.spec_outcome({}) == ("", "")


def test_setup_entries_are_found_by_what_the_script_reads(tmp_path, monkeypatch):
    c = json.loads((PW / "lib" / "qa_data.json").read_text(encoding="utf-8"))
    assert c.get("config"), "qa_data.json has setup (config) entries"
    for n, s in c["config"].items():
        assert n.startswith("QA_"), n                     # they travel with the records (STUDIO_DATA_NAMES keeps QA_ only)
        assert s["kind"] == "default-template" and s["doc"]
        re.compile(s["usedBy"])
    code = "const def = await tpl.defaultCard(page);\nexpect(def, 'precondition: a company default is marked').not.toBeNull();"
    assert "QA_Config_Default_Sale_Bill_Template" in testdata.used_in(code)
    assert "QA_Config_Default_Sale_Bill_Template" not in testdata.used_in("await app.click('#x'); // QA_Party1 only")


def test_runner_and_framework_use_the_same_words():
    overlays = (PW / "lib" / "overlays.ts").read_text(encoding="utf-8")
    pool = (PW / "tools" / "pool-run.mjs").read_text(encoding="utf-8")
    words = re.search(r"NOT_ANSWERING = '([^']+)'", overlays).group(1)
    assert words in pool                                  # a server that did not answer is retried, not failed
    fixtures = (PW / "lib" / "fixtures.ts").read_text(encoding="utf-8")
    app = (PW / "lib" / "app.ts").read_text(encoding="utf-8")
    assert "BLOCKED (data)" in fixtures and "BLOCKED (environment)" in app
    assert "BLOCKED \\((environment|data)\\)" in pool
    assert "[env] MargBooks build" in fixtures and "\\[env\\] MargBooks build" in pool


NODE = shutil.which("node")

_SAMPLES = {
    "passed_with_note": "  [3] OK   press  Alt+H (0.1s)\n      NOTE: 'MargBooks App' promo card closed with its X\n"
                        "  [env] MargBooks build 4.3.623.b on premargbooks.com\n  1 passed (1.2m)\n",
    "blocked_env": "  [3] BLOCKED (environment) ensure_setting Salt Master = Yes\n  1) tests/x.spec.ts\n"
                   "    EnvironmentNotReady: BLOCKED (environment): Precondition \"Salt Master = Yes\" could not be set\n  1 failed\n",
    "blocked_data": "  1) tests/x.spec.ts\n    Error: precondition: a company default is marked\n"
                    "  BLOCKED (data): precondition: a company default is marked\n  1 failed\n",
    "not_answering": "  [1] BLOCKED (environment) use_company  QA GST Chemist\n  1) x\n    EnvironmentNotReady: BLOCKED (environment): "
                     "the company list stayed empty for 2 x 90 s (MargBooks is not answering - run it again)\n  1 failed\n",
    "plain_fail": "  [19] FAIL click #x (60.1s) -> locator.click: Timeout 60000ms exceeded.\n  1) x\n"
                  "    StepFailed: Step 19 failed: click #x\n  1 failed\n",
}


@pytest.mark.skipif(NODE is None, reason="node is not installed here")
def test_pool_runner_statuses():
    js = ("import { analyse } from './tools/pool-run.mjs';\n"
          f"const s = {json.dumps(_SAMPLES)};\n"
          "const out = {}; for (const [k, v] of Object.entries(s)) out[k] = analyse(v, k === 'passed_with_note' ? 0 : 1);\n"
          "console.log(JSON.stringify(out));")
    r = subprocess.run([NODE, "--input-type=module", "-e", js], cwd=PW, capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr
    got = json.loads(r.stdout.strip().splitlines()[-1])
    assert got["passed_with_note"]["status"] == "passed" and got["passed_with_note"]["firstError"] == ""
    assert got["passed_with_note"]["build"] == "4.3.623.b"
    assert got["blocked_env"]["status"] == "blocked"
    assert got["blocked_env"]["firstError"].startswith("BLOCKED (environment)")
    assert got["blocked_data"]["status"] == "blocked"
    assert got["blocked_data"]["firstError"].startswith("BLOCKED (data): precondition:")
    assert got["not_answering"]["status"] == "env"       # retried like a network error
    assert got["plain_fail"]["status"] == "failed"


def test_pool_runner_prepares_the_same_data_as_the_studio():
    """--prepare (tools/pool-run.mjs neededData) asks for the same QA records and setup entries as the Studio's run
    (ui_studio/testdata.used_in): a fresh environment gets the same setup data from either."""
    specs = ["tests/controlroom/FE_CR_019.spec.ts", "tests/utilities/FE_IT_003.spec.ts", "tests/accounting/FE_OS_002.spec.ts",
             "tests/accounting/TC_CACC_162.spec.ts", "tests/purchase/TC_PUR_080.spec.ts", "tests/masters/TC_MSTR_015.spec.ts"]
    specs = [s for s in specs if (PW / s).exists()]
    assert specs
    js = ("import fs from 'node:fs'; import { neededData } from './tools/pool-run.mjs';\n"
          f"const files = {json.dumps(specs)};\n"
          "console.log(JSON.stringify(Object.fromEntries(files.map((f) => [f, neededData(fs.readFileSync(f, 'utf-8')).sort()]))));")
    r = subprocess.run([NODE, "--input-type=module", "-e", js], cwd=PW, capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr
    got = json.loads(r.stdout.strip().splitlines()[-1])
    for s in specs:
        assert got[s] == sorted(testdata.used_in((PW / s).read_text(encoding="utf-8"))), s
    assert "QA_Config_Default_Sale_Bill_Template" in got["tests/utilities/FE_IT_003.spec.ts"]


# ---------------------------------------------------------------- phase 2: the environment's hosts

from framework import app_hosts  # noqa: E402

PROD = ("https://books6.margbooks.com", "https://accounts.margbooks.com")
PRE = ("https://premargbooks.com", "https://accounts.premargbooks.com")


def test_production_gateway_is_read_exactly_as_before():
    assert app_hosts.gateway_base("https://gateway4.margbooks.com/v4.2/api/Voucher/Save", *PROD) == "https://gateway4.margbooks.com/v4.2"
    assert app_hosts.gateway_base("https://gateway.margbooks.com/v4.2/x", *PROD) == "https://gateway.margbooks.com/v4.2"
    assert app_hosts.gateway_base("https://books6.margbooks.com/dashboard", *PROD) == ""


def test_pre_production_gateway_is_read_on_pre_only():
    assert app_hosts.gateway_base("https://gateway.premargbooks.com/v4.2/api/x", *PRE) == "https://gateway.premargbooks.com/v4.2"
    assert app_hosts.gateway_base("https://gateway.premargbooks.com/v4.2/api/x", *PROD) == ""
    assert app_hosts.gateway_base("https://gateway.evil.com/v4.2/x", *PRE) == ""


def test_site_domains():
    assert app_hosts.site_domain("books6.margbooks.com") == "margbooks.com"
    assert app_hosts.site_domain("accounts.premargbooks.com") == "premargbooks.com"
    assert app_hosts.site_domain("a.b.co.in") == "b.co.in"
    assert app_hosts.site_domain("10.0.0.5") == "10.0.0.5" and app_hosts.site_domain("localhost") == "localhost"
    assert app_hosts.is_app_host("gateway4.margbooks.com", *PRE)          # production's domain always counts
    assert not app_hosts.is_app_host("evilmargbooks.com", *PROD)


def test_ts_and_python_host_rules_match():
    ts = (PW / "lib" / "envHosts.ts").read_text(encoding="utf-8")
    assert "gateway[\\w-]*\\.[\\w.-]+?)(?::\\d+)?\\/v[\\d.]+)\\/" in ts
    assert app_hosts._GATEWAY.pattern == r"^(https?://(gateway[\w-]*\.[\w.-]+?)(?::\d+)?/v[\d.]+)/"
    for f in ("crApi.ts", "costCentreSteps.ts"):
        assert "margbooks\\.com" not in (PW / "lib" / f).read_text(encoding="utf-8"), f


# ---------------------------------------------------------------- phase 3: quarantine, pre-vs-prod comparison


@pytest.mark.skipif(NODE is None, reason="node is not installed here")
def test_quarantine_list_and_run_comparison(tmp_path):
    q = tmp_path / "q.txt"
    q.write_text("# known failures\nTC_A_001  2099-01-01  app bug on pre\nTC_B_002  2020-01-01  ended\nnot a line\n", encoding="utf-8")
    base = tmp_path / "base.jsonl"
    new = tmp_path / "new.jsonl"
    base.write_text("\n".join(json.dumps(r) for r in [
        {"tc": "T1", "status": "passed"}, {"tc": "T2", "status": "passed"}, {"tc": "T3", "status": "failed"},
        {"tc": "T4", "status": "passed"}, {"tc": "T5", "status": "passed"}, {"tc": "T6", "status": "failed"}]), encoding="utf-8")
    new.write_text("\n".join(json.dumps(r) for r in [
        {"tc": "_ready", "status": "ready-ready", "counted": False, "build": "4.3.623.b"},
        {"tc": "T1", "status": "failed", "error": "Step 3 failed", "build": "4.3.623.b"},
        {"tc": "T2", "status": "blocked"}, {"tc": "T3", "status": "passed"},
        {"tc": "T4", "status": "env-attempt", "counted": False}, {"tc": "T4", "status": "env"},
        {"tc": "T5", "status": "passed"},
        {"tc": "T6", "status": "blocked", "error": "BLOCKED (environment): ensure_setting  Salt Master = Yes"}]), encoding="utf-8")
    js = ("const p = await import('./tools/pool-run.mjs'); const c = await import('./tools/compare-runs.mjs');\n"
          f"const q = [...p.readQuarantine({json.dumps(str(q))}, '2027-01-01').keys()];\n"
          f"const A = c.readRun({json.dumps(str(base))}), B = c.readRun({json.dumps(str(new))});\n"
          "const v = Object.fromEntries(['T1','T2','T3','T4','T5','T6'].map((t) => [t, c.verdict(A.results.get(t), B.results.get(t))]));\n"
          "console.log(JSON.stringify({ q, v, build: B.build }));")
    r = subprocess.run([NODE, "--input-type=module", "-e", js], cwd=PW, capture_output=True, text=True, timeout=60)
    assert r.returncode == 0, r.stderr
    got = json.loads(r.stdout.strip().splitlines()[-1])
    assert got["q"] == ["TC_A_001"]                      # an ended quarantine no longer counts
    assert got["v"] == {"T1": "CHANGED", "T2": "SETUP", "T3": "FIXED", "T4": "ENVIRONMENT", "T5": "same", "T6": "ENVIRONMENT"}
    assert got["build"] == "4.3.623.b"
