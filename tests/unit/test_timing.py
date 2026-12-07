import time

from framework import timing


def test_nested_phases_count_once_and_add_up():
    s = timing.snapshot()
    with timing.phase("settings"):
        time.sleep(0.05)
        with timing.phase("company"):
            time.sleep(0.1)
    d = timing.since(s)
    assert 0.08 <= d["company"] <= 0.3
    assert 0.03 <= d["settings"] <= 0.2           # the company part is not counted twice
    t = timing.split(1.0, {**d, "sign_in": 2.0})
    assert t["total"] == 3.0                       # sign in happens before the test's own clock
    assert abs(t["steps"] + t["settings"] + t["company"] - 1.0) < 0.15
    assert "sign in 2 s" in timing.line(t)


def test_exception_inside_a_phase_still_counts_and_unwinds():
    s = timing.snapshot()
    try:
        with timing.phase("sleep"):
            raise ValueError
    except ValueError:
        pass
    with timing.phase("evidence"):
        time.sleep(0.06)
    d = timing.since(s)
    assert d.get("evidence", 0) >= 0.05


def test_trace_is_kept_only_for_tests_that_did_not_pass(monkeypatch):
    from ui_studio.executor import keep_trace
    monkeypatch.delenv("STUDIO_TRACE_KEEP", raising=False)
    assert not keep_trace({"outcome": "passed"})
    assert keep_trace({"outcome": "failed"}) and keep_trace({"outcome": "blocked"}) and keep_trace({"outcome": "skipped"})
    monkeypatch.setenv("STUDIO_TRACE_KEEP", "always")
    assert keep_trace({"outcome": "passed"})


def test_run_order_keeps_every_test_and_puts_a_company_together(monkeypatch):
    from ui_studio.executor import order_for_run
    monkeypatch.delenv("STUDIO_RUN_REORDER", raising=False)
    mk = lambda i, co, need=None: {"id": i, "steps": [{"action": "use_company", "value": co}]
                                   + ([{"action": "ensure_setting", "value": need}] if need else [])
                                   + [{"action": "click", "target": "#x"}]}
    cases = [mk("A", "QA Chemist", "Vat On MRP = Yes"), mk("B", "QA Garment"), mk("C", "QA Chemist"),
             mk("D", "QA Garment"), mk("E", "QA Chemist", "Vat On MRP = Yes")]
    got = [c["id"] for c in order_for_run(cases)]
    assert sorted(got) == ["A", "B", "C", "D", "E"]                  # nothing dropped
    assert got == ["C", "A", "E", "B", "D"]                          # Chemist first (it came first), same need together
    monkeypatch.setenv("STUDIO_RUN_REORDER", "0")
    assert [c["id"] for c in order_for_run(cases)] == ["A", "B", "C", "D", "E"]
