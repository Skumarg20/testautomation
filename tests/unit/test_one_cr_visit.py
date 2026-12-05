"""A case's start (company baseline + its own preconditions) is ONE Control Room visit and at most one save."""
import pytest

from framework import control_room as cr, safety, qa_company, test_env


class FakeCR:
    def __init__(self, rows):
        self.rows = {r["css"]: dict(r) for r in rows}
        self.opens = self.saves = 0
        self.pending = {}

    def open(self, bp, verbose=False):
        self.opens += 1
        return True

    def rows_live(self, bp):
        return [dict(r) for r in self.rows.values()]

    def set_control(self, bp, css, want):
        self.pending[css] = want
        return {"ok": True, "changed": True}

    def save(self, bp, verbose=False):
        self.saves += 1
        for css, v in self.pending.items():
            self.rows[css]["value"] = v
        self.pending = {}
        return {"save": True}


ROWS = [
    {"css": "#a", "label": "Ask Party in Retail Billing", "value": "Ask", "options": ["Ask", "Don't Ask"]},
    {"css": "#b", "label": "Sale BackDate Billing", "value": "No", "options": ["Yes", "No"]},
    {"css": "#c", "label": "Barcode Required", "value": "No", "options": ["Yes", "No"]},
]


@pytest.fixture
def fake(monkeypatch):
    f = FakeCR(ROWS)
    monkeypatch.setattr(cr, "open_control_room", f.open)
    monkeypatch.setattr(cr, "_rows_live", f.rows_live)
    monkeypatch.setattr(cr, "_set_control", f.set_control)
    monkeypatch.setattr(cr, "_save_setting", f.save)
    monkeypatch.setattr(safety, "force_close_modal", lambda page: None)
    monkeypatch.setattr(qa_company, "require_test_company", lambda page, why: None)
    base = {"settings": [{"css": r["css"], "label": r["label"], "value": r["value"]} for r in ROWS]}
    monkeypatch.setattr(test_env, "load_baseline", lambda co: base)
    return f


class BP:
    page = None


def test_nothing_to_change_is_one_open_no_save(fake):
    done = test_env.prepare_company(BP(), "QA Chemist", ["Sale BackDate Billing = No"], [])
    assert fake.opens == 1 and fake.saves == 0
    assert done["sale backdate billing"]["changed"] is False


def test_baseline_and_precondition_in_one_save(fake):
    fake.rows["#c"]["value"] = "Yes"                    # an earlier test left Barcode on
    log = []
    done = test_env.prepare_company(BP(), "QA Chemist", ["Sale BackDate Billing = Yes for the test"], log)
    assert fake.saves == 1                             # one save for both
    assert fake.opens == 2                             # open + the check after the save
    assert fake.rows["#c"]["value"] == "No" and fake.rows["#b"]["value"] == "Yes"
    d = done["sale backdate billing"]
    assert d["changed"] and d["from"] == "No" and d["value"] == "Yes"


def test_wording_that_is_not_an_option_is_left_to_baseline(fake):
    done = test_env.prepare_company(BP(), "QA Chemist", ["Barcode Required = sometimes"], [])
    assert "skip" in done["barcode required"]


def test_unknown_or_repeated_label_is_settled_in_the_same_visit(fake):
    # its own step would open the Control Room twice more and then leave it to the baseline anyway
    fake.rows["#d"] = {"css": "#d", "label": "Calculation Type in Sale", "value": "Item Wise", "options": ["Item Wise", "Bill Wise"]}
    fake.rows["#e"] = {"css": "#e", "label": "Calculation Type in Sale", "value": "Item Wise", "options": ["Item Wise", "Bill Wise"]}
    done = test_env.prepare_company(BP(), "QA Chemist", ["No Such Setting = Yes", "Calculation type = Bill Wise"], [])
    assert "skip" in done["no such setting"] and "skip" in done["calculation type"]
    assert fake.opens == 1 and fake.saves == 0


def test_a_later_read_uses_the_rows_of_the_start_until_something_may_change(fake, monkeypatch):
    monkeypatch.setattr(qa_company, "current", lambda page: "QA Chemist")
    fake.rows.update({f"#x{i}": {"css": f"#x{i}", "label": f"Other {i}", "value": "No", "options": ["Yes", "No"]}
                      for i in range(60)})                  # a real Control Room has > 50 rows
    test_env.prepare_company(BP(), "QA Chemist", [], [])
    assert fake.opens == 1
    assert cr.read_setting(BP(), "Barcode Required")["value"] == "No"
    assert fake.opens == 1                                   # no second trip
    cr.forget_rows()                                         # e.g. a click or key step ran
    cr.read_setting(BP(), "Barcode Required")
    assert fake.opens == 2


def test_prepare_steps_hands_preconditions_to_the_company_step():
    case = {"steps": [{"action": "use_company", "value": "QA Chemist"}, {"action": "open_screen", "target": "sale"}],
            "preconditions": ["Setting: Sale BackDate Billing = Yes"]}
    steps = test_env.prepare_steps(case)
    assert steps[0]["preconds"] == ["Sale BackDate Billing = Yes"]
    assert steps[1]["action"] == "ensure_setting" and steps[1]["optional_env"]


def test_runner_skips_a_precondition_already_done(fake, monkeypatch):
    from framework.step_runner import StepRunner, RunContext
    from config.settings import settings as fs
    monkeypatch.setattr(qa_company, "switch", lambda page, co: None)
    monkeypatch.setattr(qa_company, "current", lambda page: "QA Chemist")
    monkeypatch.setattr(fs, "ALLOW_DESTRUCTIVE", True, raising=False)
    calls = []
    monkeypatch.setattr(cr, "set_setting", lambda *a, **k: calls.append(a) or {"label": "x", "changed": False, "value": "Yes"})
    monkeypatch.setattr(cr, "read_setting", lambda *a, **k: calls.append(a) or {})
    r = StepRunner.__new__(StepRunner)
    r.p, r.ctx = BP(), RunContext()
    r._pre_done, r._setting_orig, r._setting_last = {}, {}, {}
    r._dispatch_once("use_company", None, "QA Chemist", {"action": "use_company", "preconds": ["Sale BackDate Billing = Yes"]})
    opens = fake.opens
    r._dispatch_once("ensure_setting", None, "Sale BackDate Billing = Yes",
                     {"action": "ensure_setting", "optional_env": True})
    assert fake.opens == opens and not calls           # no second visit
    assert r._setting_orig["sale backdate billing"][1] == "No"     # undone after the test


def test_a_precondition_is_left_for_the_next_test_in_the_same_company(fake, monkeypatch):
    from framework.step_runner import StepRunner, RunContext
    calls = []
    monkeypatch.setattr(cr, "set_setting", lambda *a, **k: calls.append(a) or {"label": "x", "changed": True, "value": "No"})
    r = StepRunner.__new__(StepRunner)
    r.p, r.ctx = BP(), RunContext()
    r._pre_done = {"sale backdate billing": {"label": "Sale BackDate Billing", "value": "Yes", "from": "No",
                                             "changed": True, "css": "#b"}}
    r._setting_orig = {"sale backdate billing": ("Sale BackDate Billing", "No"),
                       "barcode required": ("Barcode Required", "No")}
    r._setting_last = {"sale backdate billing": "Yes", "barcode required": "Yes"}
    r.defer_undo = True
    r._undo_settings()
    assert [a[1] for a in calls] == ["Barcode Required"]          # set by a step: put back now
    assert r.deferred == [("Sale BackDate Billing", "No")]        # a precondition: the next start does it


def test_next_test_in_the_same_company(monkeypatch):
    """The next test in the same company puts back what this one changed, in its own Control Room visit; no
    baseline file is needed for that any more."""
    from ui_studio import executor
    from config.settings import settings as s
    monkeypatch.setattr(s, "ALLOW_DESTRUCTIVE", True, raising=False)
    c = lambda co, **kw: {"steps": [{"action": "use_company", "value": co, **kw}]}
    assert executor._next_starts_same([c("QA Chemist"), c("QA Chemist")], 0)
    assert executor._next_starts_same([c("QA Grocery"), c("QA Grocery")], 0)
    assert not executor._next_starts_same([c("QA Chemist"), c("QA Garment")], 0)
    assert not executor._next_starts_same([c("QA Chemist")], 0)
    assert not executor._next_starts_same([c("QA Chemist"), c("QA Chemist", no_baseline=True)], 0)
    monkeypatch.setattr(s, "ALLOW_DESTRUCTIVE", False, raising=False)
    assert not executor._next_starts_same([c("QA Chemist"), c("QA Chemist")], 0)


# ---- a test touches only the settings it needs (no company baseline unless STUDIO_BASELINE_EACH_TEST) ----

def test_a_case_that_needs_no_setting_does_not_open_the_control_room(fake):
    assert test_env.prepare_company(BP(), "QA Chemist", None, [], use_baseline=False) == {}
    assert fake.opens == 0 and fake.saves == 0


def test_only_the_case_preconditions_are_changed_not_the_baseline(fake):
    fake.rows["#c"]["value"] = "Yes"                    # differs from the baseline: left alone now
    test_env.prepare_company(BP(), "QA Chemist", ["Sale BackDate Billing = Yes"], [], use_baseline=False)
    assert fake.saves == 1
    assert fake.rows["#b"]["value"] == "Yes" and fake.rows["#c"]["value"] == "Yes"


def test_what_the_last_test_changed_is_put_back_in_the_same_save(fake):
    fake.rows["#b"]["value"] = "Yes"                    # the test before set it as its precondition (was No)
    done = test_env.prepare_company(BP(), "QA Chemist", ["Barcode Required = Yes"], [], use_baseline=False,
                                    restore=[("Sale BackDate Billing", "No")])
    assert fake.saves == 1
    assert fake.rows["#b"]["value"] == "No" and fake.rows["#c"]["value"] == "Yes"
    assert done["barcode required"]["changed"] is True


def test_the_case_precondition_wins_over_a_put_back(fake):
    fake.rows["#b"]["value"] = "Yes"
    done = test_env.prepare_company(BP(), "QA Chemist", ["Sale BackDate Billing = Yes"], [], use_baseline=False,
                                    restore=[("Sale BackDate Billing", "No")])
    assert fake.saves == 0 and fake.rows["#b"]["value"] == "Yes"   # kept: this case needs it too
    assert done["sale backdate billing"]["from"] == "No"            # and its own put-back goes to the true original


def test_use_company_without_preconditions_skips_the_control_room(fake, monkeypatch):
    from framework import step_runner
    from config.settings import settings as s
    monkeypatch.setattr(s, "ALLOW_DESTRUCTIVE", True, raising=False)
    monkeypatch.setattr(s, "BASELINE_EACH_TEST", False, raising=False)
    monkeypatch.setattr(qa_company, "switch", lambda page, co: None)
    monkeypatch.setattr(qa_company, "current", lambda page: "QA Chemist")
    called = []
    monkeypatch.setattr(test_env, "prepare_company", lambda *a, **k: called.append(1) or {})
    r = step_runner.StepRunner.__new__(step_runner.StepRunner)
    r.p = BP()

    class Ctx:
        vars, log = {}, []
    r.ctx = Ctx()
    r._dispatch("use_company", None, "QA Chemist", {"action": "use_company", "value": "QA Chemist"})
    assert called == []
    r.carry = [("Sale BackDate Billing", "No")]
    r._dispatch("use_company", None, "QA Chemist", {"action": "use_company", "value": "QA Chemist"})
    assert called == [1]                                # something to put back: one visit
