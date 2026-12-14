"""Write view: a plain-English step goes to the field it means, or the tester is asked - never a guess."""
from __future__ import annotations

from ui_studio import grammar, memory


def _f(name, kind, sel, aliases, stab=90, seen=1):
    return {"name": name, "kind": kind, "sel": sel, "aliases": aliases, "stab": stab, "seen": seen, "xpath": "",
            "loc": {}}


FIELDS = [
    _f("Party Name", "input", '[formcontrolname="ledgerName"]', ["party name", "party", "ledger"]),
    _f("Ledger", "button", "#btn-Ledger", ["ledger"]),
    _f("Save", "button", "#btn-Save", ["save", "f10"]),
    _f("Disc 1.%", "grid", '[id^="txt-discount1-"]', ["disc 1", "discount"]),
    _f("Bill Discount", "input", "#billDisc", ["bill discount", "discount"]),
    _f("Barcode", "grid", '[id^="txt-tmp_barcode-"]', ["barcode"]),
]
M = grammar.Memory({"screens": {"Sale Bill": {"key": "sale_bill", "aliases": ["sale bill"], "route": "",
                                              "fields": FIELDS}}, "taught": {}})


def _check(*lines):
    res, _ = grammar.parse_all(["Open Sale Bill", *lines], M)
    return res[1:]


def test_pick_goes_to_the_box_not_the_button_with_the_same_word():
    r = _check('select ledger "Cash Account"')[0]
    assert r["status"] == "ok" and r["field"]["name"] == "Party Name"


def test_typing_into_a_button_is_refused():
    r = _check('enter "5" in save')[0]
    assert r["status"] == "bad" and "button" in r["note"]


def test_two_fields_with_the_same_word_are_not_guessed():
    r = _check("set discount to 10")[0]
    assert r["status"] == "bad" and set(r["fixes"]) == {"Disc 1.%", "Bill Discount"}
    assert {c["kind"] for c in r["choices"]} == {"grid", "input"}


def test_picking_a_choice_by_its_name_maps_it():
    r = _check('set Bill Discount to 10')[0]
    assert r["status"] == "ok" and r["field"]["name"] == "Bill Discount"


def test_the_exact_field_name_beats_a_shared_word():
    r = _check("click ledger")[0]
    assert r["status"] == "ok" and r["field"]["name"] == "Ledger"


def test_a_taught_word_wins():
    m = grammar.Memory({"screens": M.screens, "taught": {"Sale Bill::discount": {"field": "Bill Discount"}}})
    res, _ = grammar.parse_all(["Open Sale Bill", "set discount to 10"], m)
    assert res[1]["status"] == "ok" and res[1]["field"]["name"] == "Bill Discount"


def test_one_element_with_two_names_is_one_field():
    rows = [_f("Mobile No.", "input", "#m", ["mobile no"], stab=90, seen=3),
            _f("Patient Mob./ID", "input", "#m", ["patient mob./id"], stab=90, seen=1)]
    out = memory._one_per_element(rows)
    assert len(out) == 1 and out[0]["name"] == "Mobile No." and "patient mob./id" in out[0]["aliases"]


def test_settings_and_seen_data_are_not_fields():
    assert memory._not_a_field({"tag": "select", "id": "ddl3022"}, "Calculation Type in Sale")
    assert memory._not_a_field({"tag": "div"}, "QA_Item_NoStock")
    assert memory._not_a_field({"tag": "span"}, "Total no of items: 5")
    assert not memory._not_a_field({"tag": "input", "id": "txtbillDate"}, "Bill Date")
