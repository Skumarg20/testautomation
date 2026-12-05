import sys
from pathlib import Path

from ui_studio.executor import _typing_on

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools"))
import trade_duplicates as td  # noqa: E402


def test_typing_letter_by_letter_takes_one_picture_at_the_last_letter():
    steps = [{"action": "click", "target": "#a"}] + [{"action": "press", "value": ch} for ch in "PARA"] + \
            [{"action": "press", "value": "Enter"}]
    assert not _typing_on(steps, 0)
    assert _typing_on(steps, 1) and _typing_on(steps, 3)
    assert not _typing_on(steps, 4)          # the last letter: its picture is taken
    assert not _typing_on(steps, 5)


def _c(i, trade, title, flow=None, exp="", module="sale"):
    return {"id": i, "trade": trade, "title": title, "file": "f", "module": module, "expected": exp,
            "flow": flow or []}


def test_same_steps_in_two_trades_is_a_group_and_one_trade_is_not():
    f = ["click|#a|", "fill|#b|#", "press||enter"]
    gs = td.groups([_c("A", "chemist", "Zero qty in bill", f), _c("B", "garment", "Zero qty in bill", f),
                    _c("C", "chemist", "Zero qty in bill again", f)])
    assert len(gs) == 1 and {c["id"] for c in gs[0]["cases"]} == {"A", "B", "C"}
    assert not td.groups([_c("A", "chemist", "x y", f), _c("B", "chemist", "x y", f)])


def test_same_title_in_another_trade_is_listed_but_opposites_are_not():
    gs = td.groups([_c("A", "chemist", "Zero quantity", exp="refused"), _c("B", "pharma", "Zero quantity", exp="other")])
    assert gs and gs[0]["kind"] == "same title, steps differ"
    assert not td.groups([_c("A", "pharma", "Negative stock allowed", exp="saved"),
                          _c("B", "billing", "Negative stock not allowed", exp="refused")])
