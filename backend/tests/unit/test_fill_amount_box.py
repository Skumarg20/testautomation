"""A MargBooks amount box (M.R.P, Purchase Rate on Create Item) re-formats itself at every key: typing "100" key by
key left "10.00" (TC-043). After typing, a number the box does not show is put in at once with Playwright's fill()."""
from framework.base_page import BasePage


class Box:
    def __init__(self, shown):
        self.shown, self.filled = shown, []

    def evaluate(self, js, *a, **k):
        return "INPUT"

    def input_value(self, timeout=None):
        return self.shown

    def fill(self, value):
        self.filled.append(value)
        self.shown = f"{float(value):.2f}"


def _bp():
    return BasePage.__new__(BasePage)


def test_a_number_the_box_lost_is_put_in_at_once():
    box = Box("10.00")
    _bp()._retype_number(box, "100")
    assert box.filled == ["100"] and box.shown == "100.00"


def test_a_number_the_box_shows_is_left_alone():
    for shown in ("100.00", "100", "1,000.00", "₹ 100.00"):
        box = Box(shown)
        _bp()._retype_number(box, "1000" if "1,000" in shown else "100")
        assert box.filled == []


def test_text_is_never_retyped():
    box = Box("QA_Ite")
    _bp()._retype_number(box, "QA_Item_GST5")
    assert box.filled == []
