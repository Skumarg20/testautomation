"""Companies a QA types on the Record screen join the test companies (owner's decision 2026-12-08: anyone may add
one; tests may then save in it)."""
import json

import pytest

from framework import qa_company


@pytest.fixture
def extra(tmp_path, monkeypatch):
    f = tmp_path / "extra_companies.json"
    monkeypatch.setenv("STUDIO_EXTRA_COMPANIES", str(f))
    return f


def test_a_typed_company_becomes_a_test_company(extra):
    assert not qa_company.is_test_company("Ajay Test Pharma")
    name, new = qa_company.add_extra_company("  Ajay   Test Pharma ", by="qa1@qa.test")
    assert (name, new) == ("Ajay Test Pharma", True)
    assert qa_company.is_test_company("Ajay Test Pharma") and "Ajay Test Pharma" in qa_company.all_test_companies()
    saved = json.loads(extra.read_text(encoding="utf-8"))
    assert saved[0]["name"] == "Ajay Test Pharma" and saved[0]["by"] == "qa1@qa.test" and saved[0]["at"]


def test_the_same_name_in_other_case_is_the_one_in_the_list(extra):
    qa_company.add_extra_company("Ajay Test Pharma")
    assert qa_company.add_extra_company("ajay test PHARMA") == ("Ajay Test Pharma", False)
    assert qa_company.add_extra_company("qa gst chemist") == ("QA GST Chemist", False)     # a built-in one
    assert len(json.loads(extra.read_text(encoding="utf-8"))) == 1


@pytest.mark.parametrize("bad", ["", "x", "a" * 81, "<script>", "bad\x01name"])
def test_a_name_that_cannot_be_a_company_is_refused(extra, bad):
    with pytest.raises(ValueError):
        qa_company.add_extra_company(bad)


def test_no_file_means_only_the_qa_companies(extra):
    assert qa_company.all_test_companies() == qa_company.TEST_COMPANIES


def test_the_write_guard_lets_an_added_company_write(extra, monkeypatch):
    qa_company.add_extra_company("Ajay Test Pharma")
    monkeypatch.setattr(qa_company, "current", lambda page: "Ajay Test Pharma")
    assert qa_company.require_test_company(object(), "save") == "Ajay Test Pharma"
    monkeypatch.setattr(qa_company, "current", lambda page: "A Real Customer Pvt Ltd")
    with pytest.raises(qa_company.NotATestCompany):
        qa_company.require_test_company(object(), "save")


def test_the_studio_lists_added_companies_and_has_the_add_route():
    import inspect
    from ui_studio import server
    src = inspect.getsource(server)
    assert '"qa_companies": sorted(__import__("framework.qa_company", fromlist=["x"]).all_test_companies())' in src
    assert '"/api/companies/add": lambda b: add_company(' in src
