"""The Studio behind a proxy under a sub-path (https://radar.../testautomation): links must not jump to the root."""
import importlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent


def test_the_page_calls_the_api_relative_to_where_it_is_opened():
    html = (ROOT / "ui_studio" / "app.html").read_text(encoding="utf-8")
    assert not re.findall(r"""["'`]/api/""", html), "use 'api/...' (relative), not '/api/...'"
    for f in ("tests.py", "e2e.py", "team.py", "feedback.py"):
        src = (ROOT / "ui_studio" / f).read_text(encoding="utf-8")
        assert not re.findall(r"""["']/api/[a-z/]+\?""", src), f


def test_base_path_from_the_environment(monkeypatch):
    from ui_studio import mode
    try:
        for raw, want in (("", ""), ("/", ""), ("testautomation", "/testautomation"), ("/testautomation/", "/testautomation")):
            monkeypatch.setenv("STUDIO_BASE_PATH", raw)
            assert importlib.reload(mode).BASE_PATH == want
    finally:
        monkeypatch.delenv("STUDIO_BASE_PATH", raising=False)
        importlib.reload(mode)


def test_cookie_path_follows_the_base_path(monkeypatch):
    from ui_studio import mode, server
    h = server.Handler.__new__(server.Handler)
    monkeypatch.setattr(mode, "BASE_PATH", "/testautomation")
    assert "Path=/testautomation;" in h._cookie("t", 60)["Set-Cookie"]
    monkeypatch.setattr(mode, "BASE_PATH", "")
    assert "Path=/;" in h._cookie("t", 60)["Set-Cookie"]


def test_a_passed_run_shows_its_result_and_report_on_the_run_screen():
    """A passed run used to show only a 2-second toast: no result, no report button (the QA thought data was lost)."""
    html = (ROOT / "ui_studio" / "app.html").read_text(encoding="utf-8")
    body = html.split("async function finishRun(d, rid) {", 1)[1].split("\n/* ---------- reports", 1)[0]
    assert "passbox" in body and "resultList(d)" in body
    lst = html.split("function resultList(d) {", 1)[1].split("\nasync function finishRun", 1)[0]
    assert "data-open" in lst and "run_id" in lst


def test_run_screen_shows_ready_tests_first_and_counts_them_per_module():
    """The Run list mixed tests that cannot run (not automated, Python script, lines to fix) with ready ones."""
    html = (ROOT / "ui_studio" / "app.html").read_text(encoding="utf-8")
    assert "runFilt = 'ready'" in html and 'id="tcFilt"' in html
    body = html.split("async function renderRunList() {", 1)[1].split("\nfunction updRunBtn", 1)[0]
    assert "filter(runReady)" in body and "Not ready yet" in body and 'class="rd"' in body


def test_run_row_checkbox_ticks_and_the_rest_opens_the_test_case():
    html = (ROOT / "ui_studio" / "app.html").read_text(encoding="utf-8")
    assert 'data-tcopen="${esc(t.id)}"' in html and 'class="tc-ck"' in html
    handler = html.split("$('#tcList').addEventListener('click', e => {", 1)[1].split("});", 1)[0]
    assert ".tc-ck" in handler and "caseFromRun" in handler
    fn = html.split("async function caseFromRun(id) {", 1)[1].split("\nasync function backToCases", 1)[0]
    assert "openCase(el)" in fn and "saveCS()" not in fn          # the search is for this view only


def test_run_and_test_cases_lists_are_paged_and_run_ticks_survive_pages():
    html = (ROOT / "ui_studio" / "app.html").read_text(encoding="utf-8")
    assert 'id="tcPager"' in html and 'id="csPager"' in html and "CS.limit" not in html and "csMore" not in html
    assert "function pagerHtml(" in html and "function pageOf(" in html
    # Run uses every tick of the module (all pages), not only the boxes on the page on screen
    assert "runTests(runPicked())" in html and "RUNVIEW.forEach(id =>" in html
    # coming back to a case opens the page it is on
    assert "if (r) CS.focus = r.id;" in html and "function csPage(" in html
