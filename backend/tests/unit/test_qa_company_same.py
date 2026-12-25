from framework.qa_company import same_company


def test_branch_word_in_list_is_same_company():
    assert same_company("Generak Fhndf", "Generak Fhndf Primary")
    assert same_company("QA Chemist", "QA Chemist")


def test_other_company_is_not_same():
    assert not same_company("QA Chemist", "QA GST Chemist")
    assert not same_company("QA GST", "QA GST Chemist Primary")
    assert not same_company("", "QA Chemist")
