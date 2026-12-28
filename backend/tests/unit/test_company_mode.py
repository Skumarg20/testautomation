"""Run in the QA's own company (company_mode.py): which tests run there, which are skipped and why, and the
environment their script gets. Uses the real specs in test-scripts/tests."""
from ui_studio import company_mode as cm


def _case(spec: str, cid: str) -> dict:
    return {"id": cid, "display_id": cid, "name": cid, "pw_spec": f"test-scripts/tests/{spec}", "steps": []}


GARM = _case("masters/TC_GARM_034.spec.ts", "TC_GARM_034")          # QA Garment
GEN = _case("accounting/TC_CACC_126.spec.ts", "TC_CACC_126")        # QA Billing General
GST_GEN = _case("accounting/TC_CACC_110.spec.ts", "TC_CACC_110")    # QA GST Billing General
TWO = _case("masters/TC_MSTR_101.spec.ts", "TC_MSTR_101")           # company A and company B
# a script that opens both twins of one trade (GST and not)
TWINS = {"id": "TWINS", "steps": [], "direct_code":
         "await app.useCompany('QA GST Mobile Trade');\nawait app.useCompany('QA Mobile Trade');"}


def test_default_mode_changes_nothing():
    assert cm.opts_of({}) == {"mode": "qa"}
    assert cm.opts_of({"company_mode": "mine", "company": " "}) == {"mode": "qa"}
    p = cm.plan([GARM, GEN], {"company_mode": "qa"})
    assert p["mode"] == "qa" and p["run"] == 2 and p["skip"] == 0


def test_companies_found_in_the_scripts():
    assert cm.companies_used(GARM) == ["QA Garment"]
    assert cm.companies_used(GEN) == ["QA Billing General"]
    assert len(cm.companies_used(TWO)) == 2
    assert cm.companies_used(TWINS) == ["QA GST Mobile Trade", "QA Mobile Trade"]
    # a company named only in a comment or a step title does not count (TC_MCAU_041)
    assert cm.companies_used(_case("masters/TC_MCAU_041.spec.ts", "TC_MCAU_041")) == ["QA GST Mobile Trade"]


def test_general_test_runs_in_any_trade():
    r = cm.check(GEN, "My Shop", "garment", False)
    assert r["verdict"] == "run" and r["map"] == {"QA Billing General": "My Shop"}


def test_trade_test_needs_its_trade():
    r = cm.check(GARM, "My Shop", "billing", False)
    assert r["verdict"] == "skip" and "Garment" in r["why"]
    assert cm.check(GARM, "My Garments", "garment", False)["verdict"] == "run"


def test_gst_test_needs_a_gst_company():
    assert cm.check(GST_GEN, "My Shop", "billing", False)["verdict"] == "skip"
    assert cm.check(GST_GEN, "My Shop", "billing", True)["verdict"] == "run"


def test_two_company_test_needs_a_second_company():
    r = cm.check(TWO, "Shop A", "computer", True)
    assert r["verdict"] == "skip" and "second company" in r["why"]
    r = cm.check(TWO, "Shop A", "computer", True, second="Shop B")
    first, second = cm.companies_used(TWO)
    assert r["map"][first] == "Shop A" and r["map"][second] == "Shop B"


def test_gst_twins_of_one_trade_are_one_company():
    r = cm.check(TWINS, "My Mobiles", "mobile", True)
    assert r["verdict"] == "run" and set(r["map"].values()) == {"My Mobiles"}


def test_studio_step_tests_are_skipped():
    r = cm.check({"id": "x", "steps": [{"action": "use_company", "value": "QA Garment"}]}, "Mine", "garment", True)
    assert r["verdict"] == "skip"


def test_plan_counts_and_run_anyway():
    o = {"company_mode": "mine", "company": "My Shop", "company_trade": "billing", "company_gst": False}
    p = cm.plan([GARM, GEN, GST_GEN], o)
    assert (p["run"], p["skip"], p["anyway"]) == (1, 2, 0)
    assert p["warnings"]
    p = cm.plan([GARM, GEN, GST_GEN], dict(o, run_all=True))
    assert (p["run"], p["skip"], p["anyway"]) == (3, 0, 2)


def test_apply_gives_the_script_its_company():
    c = cm.opts_of({"company_mode": "mine", "company": "My Garments", "company_trade": "garment"})
    case = dict(GARM, steps=[{"action": "use_company", "value": "QA Garment"}])
    ok, why, env = cm.apply(case, c)
    assert ok and not why
    assert env["COMPANY_MAP"] == "QA Garment=My Garments" and env["STUDIO_RUN_COMPANY"] == "My Garments"
    assert env["QA_AUTO_COMPANY"] == "0"
    assert case["company"] == "My Garments" and case["steps"][0]["value"] == "My Garments"
    ok, why, env = cm.apply(dict(GARM), cm.opts_of({"company_mode": "mine", "company": "Mine", "company_trade": "billing"}))
    assert not ok and "Garment" in why and env == {}


def test_guess_trade():
    assert cm.guess_trade("Sharma Garments") == "garment"
    assert cm.guess_trade("Apna Medical Store") == "chemist"
    assert cm.guess_trade("Head Office") == "billing"


def test_run_skips_and_maps_in_the_qa_company(monkeypatch):
    from ui_studio import executor, testdata
    job = {"id": "R-t", "log": "", "opts": {"company_mode": "mine", "company": "My Shop", "company_trade": "billing"}}
    monkeypatch.setattr(executor, "_log", lambda j, m: j.__setitem__("log", j["log"] + m + "\n"))
    keep = executor._in_own_company(job, [dict(GARM), dict(GEN), dict(GST_GEN)])
    assert [c["id"] for c in keep] == ["TC_CACC_126"]
    assert keep[0]["_env"]["COMPANY_MAP"] == "QA Billing General=My Shop"
    assert {s["id"] for s in job["skipped"]} == {"TC_GARM_034", "TC_CACC_110"}
    assert "Skipped TC_GARM_034" in job["log"] and "My Shop" in job["log"]
    # the test data is made in the QA's company (shown and confirmed under its name)
    assert testdata.target_of(keep) == {"QA Billing General": "My Shop"}


def test_default_run_is_unchanged():
    from ui_studio import executor
    cases = [dict(GARM), dict(GEN)]
    job = {"id": "R-t", "log": "", "opts": {"video": True}}
    assert executor._in_own_company(job, cases) == cases and "skipped" not in job and "_env" not in cases[0]
