"""A test that repeats a saved one is not saved silently: the QA opens it, replaces it, or saves a new one with
a reason (tagged as a variant)."""
from __future__ import annotations

import pytest

from ui_studio import script, server, tests as studio_tests
from tests.unit.test_studio_release_fixes import isolated, store_tmp  # noqa: F401  (fixtures)

LINES = ["Open Sale Bill", 'select party "Cash"', 'enter quantity "5"', "click save"]


def _code(lines=LINES):
    return script.generate("x", "Sale", "QA", lines)["code"]


def _body(**kw):
    b = {"code": _code(), "name": "Cash sale of one item", "module": "Sale", "priority": "High", "description": "",
         "author": "QA Two", "source": "written", "lines": LINES}
    b.update(kw)
    return b


def test_the_same_steps_with_other_data_are_found(store_tmp):  # noqa: F811
    a = studio_tests.save(_code(), "Cash sale", "Sale", "High", "", "QA One", "written", LINES)
    other = [l.replace('"5"', '"10"').replace('"Cash"', '"Ravi"') for l in LINES]
    got = studio_tests.find_similar(_code(other), "Sale to Ravi")
    assert got and got[0]["id"] == a["id"] and got[0]["score"] == 1.0
    assert any("10" in d or "Ravi" in d for d in got[0]["diff"])


def test_a_different_test_is_not_flagged(store_tmp):  # noqa: F811
    studio_tests.save(_code(), "Cash sale", "Sale", "High", "", "QA One", "written", LINES)
    other = ["Open Purchase Bill", 'select party "Supplier"', 'enter quantity "5"', "click save"]
    assert studio_tests.find_similar(_code(other), "Purchase from supplier") == []


def test_save_asks_first_then_saves_a_variant_with_its_reason(store_tmp):  # noqa: F811
    a = studio_tests.save(_code(), "Cash sale", "Sale", "High", "", "QA One", "written", LINES)
    r = server.save_test(_body())
    assert r["ok"] is False and r["duplicate"][0]["id"] == a["id"]
    with pytest.raises(server.Bad):
        server.save_test(_body(dup_ok=True, variant_of=a["id"]))           # a reason is needed
    r = server.save_test(_body(dup_ok=True, variant_of=a["id"], dup_reason="Chemist trade"))
    assert r["id"] != a["id"]
    from ui_studio import store
    saved = store.get(studio_tests.yaml_id(r["id"]))
    assert f"variant-of:{a['id']}" in saved.tags
    assert "Chemist trade" in (studio_tests._meta(r["id"])["description"] or "")


def test_replacing_updates_the_existing_test(store_tmp):  # noqa: F811
    a = studio_tests.save(_code(), "Cash sale", "Sale", "High", "", "QA One", "written", LINES)
    r = server.save_test(_body(id=a["id"]))
    assert r["id"] == a["id"] and r["updated"]


def test_titles_that_differ_on_purpose_are_not_the_same():
    assert studio_tests._title_alike("Sale bill with discount", "Purchase bill with discount") == 0.0
    assert studio_tests._title_alike("Sale bill with discount", "Sale bill without discount") == 0.0
    assert studio_tests._title_alike("Create a new ledger", "Create new ledger") >= 0.8
