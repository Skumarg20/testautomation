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
