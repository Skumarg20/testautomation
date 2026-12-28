"""Opening a QA company from the company list survives a row that is redrawn under the loader between reading it and
the double click (27-Dec-2026 QA pass: 'ElementHandle.dblclick: Element is not attached to the DOM' failed a run's
first step, "use_company QA GST Billing General")."""
from __future__ import annotations

import pytest

from framework import qa_company

NAME = "QA GST Billing General"


class Handle:
    def __init__(self, page, fail):
        self.page, self.fail = page, fail

    def inner_text(self):
        return NAME

    def dblclick(self, timeout=None):
        if self.fail:
            raise RuntimeError("ElementHandle.dblclick: Element is not attached to the DOM")
        self.page.opened = True
        self.page.url = "https://books.example.test/dashboard"


class Loc:
    def __init__(self, page, kind):
        self.page, self.kind = page, kind

    @property
    def first(self):
        return self

    def nth(self, i):
        return self

    def wait_for(self, **kw):
        return None

    def count(self):
        return 3

    def all_inner_texts(self):
        return ["QA Chemist", NAME, "QA Garment"]

    def is_visible(self, timeout=None):
        return False

    def element_handle(self, timeout=None):
        self.page.handles += 1
        return Handle(self.page, fail=self.page.handles <= self.page.fail_first)

    def inner_text(self, timeout=None):
        if self.page.opened:
            return f"{NAME} (QAGB) Books From 01-04-2026"
        return "QA Chemist (QACH) Books From 01-04-2026"

    def evaluate(self, *a):
        return None


class Page:
    def __init__(self, fail_first):
        self.fail_first, self.handles, self.opened = fail_first, 0, False
        self.url = "https://books.example.test/user-company"

    def goto(self, *a, **kw):
        return None

    def locator(self, sel):
        return Loc(self, sel)

    def wait_for_timeout(self, ms):
        return None

    def wait_for_url(self, *a, **kw):
        return None


def test_a_detached_row_is_read_again_and_opened():
    p = Page(fail_first=2)
    qa_company._open_from_list(p, NAME)
    assert p.opened and p.handles == 3


def test_another_click_error_still_fails():
    class Bad(Handle):
        def dblclick(self, timeout=None):
            raise RuntimeError("something else broke")

    p = Page(fail_first=0)
    p.locator = lambda sel: type("L", (Loc,), {"element_handle": lambda self, timeout=None: Bad(p, False)})(p, sel)
    with pytest.raises(RuntimeError, match="something else"):
        qa_company._open_from_list(p, NAME)
