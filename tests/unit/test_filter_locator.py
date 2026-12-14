"""A recorded locator(...).filter({ hasText }) line keeps its text filter (it was the page's first, hidden div)."""
from ui_studio import livefix, script


def _targets(body: str) -> list[str]:
    code = "test('t', async ({ page }) => {\n" + body + "\n});"
    return [s["target"] for s in script.to_steps(code)["steps"]]


def test_regex_filter_is_kept():
    t = _targets(r"  await page.locator('div').filter({ hasText: /^Patient Mob\.\/IDPatient Name$/ }).first().click();")
    assert t == [r"div >> internal:has-text=/^Patient Mob\.\/IDPatient Name$/ >> nth=0"]


def test_text_filter_is_kept():
    assert _targets("  await page.locator('span').filter({ hasText: 'Sale' }).click();") == [
        'span >> internal:has-text="Sale"i']


def test_plain_locator_unchanged():
    assert _targets("  await page.locator('#txtCode').press('Enter');") == ["#txtCode"]


def test_hovered_grid_cell_is_the_focused_cell():
    t = ".ag-cell.ag-cell-not-inline-editing.ag-cell-with-height.ag-column-hover.ag-cell-focus"
    assert livefix.look_for(t) == ".ag-cell.ag-cell-not-inline-editing.ag-cell-with-height.ag-cell-focus"
    assert livefix.look_for(".ag-cell.ag-column-hover") == ".ag-cell.ag-column-hover"
