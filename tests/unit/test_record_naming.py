"""The name of a recorded test, step by step like Babu's cases; and the cut-down Test cases filters."""
from pathlib import Path

from ui_studio import naming, state

CODE = """test('test', async ({ page }) => {
  await page.goto('https://books6.margbooks.com/dashboard');
  await page.getByRole('link', { name: 'Sale Sale' }).click();
  await page.getByRole('link', { name: 'Stock Issue' }).click();
  await page.getByRole('button', { name: 'Create/F2' }).click();
  await page.locator('#txtptmobile98').fill('9876543234');
  await page.locator('#txtdrmobile98').fill('8765432345');
  await page.locator('#txt-unitToEnteredValue-0').fill('876');
  await page.getByRole('button', { name: 'F10 / End Save' }).click();
});"""


def test_readable_steps_use_business_words():
    st = naming.readable(CODE)
    assert st[0] == "click link Sale Sale"
    assert "fill patient mobile = 9876543234" in st
    assert "fill doctor mobile = 8765432345" in st
    assert "fill quantity = 876" in st
    assert not any("goto" in s for s in st)


def test_local_name_without_ai(monkeypatch):
    def blocked(*a, **k):
        raise state.AIBlocked("Monthly AI token limit reached.")
    monkeypatch.setattr(state, "ai_json", blocked)
    r = naming.suggest(CODE)
    assert r["by"] == "local"
    assert r["name"] == "Create Stock Issue → Open Stock Issue → Enter Patient Mobile, Doctor Mobile, Quantity → Save"


def test_ai_name_is_cleaned(monkeypatch):
    seen = {}

    def fake(feature, system, user, max_tokens=1200, case_id=""):
        seen.update(feature=feature, user=user)
        return ({"name": "Create Stock Issue -> Open Stock Issue ->  Enter Patient And Doctor -> Save",
                 "module": "Sale", "description": "A stock issue  is saved."}, 120, False)
    monkeypatch.setattr(state, "ai_json", fake)
    r = naming.suggest(CODE, ["Sale", "Purchase"])
    assert r == {"name": "Create Stock Issue → Open Stock Issue → Enter Patient And Doctor → Save", "module": "Sale",
                 "by": "ai", "tokens": 120, "description": "A stock issue is saved."}
    assert seen["feature"] == "record.name" and "fill patient mobile" in seen["user"]


def test_ai_name_without_steps_falls_back(monkeypatch):
    monkeypatch.setattr(state, "ai_json", lambda *a, **k: ({"name": "Stock issue", "module": "Nope"}, 5, False))
    r = naming.suggest(CODE, ["Sale"])
    assert r["by"] == "local" and "→" in r["name"]


def test_case_filters_are_the_useful_ones():
    html = (Path(__file__).resolve().parents[2] / "ui_studio" / "app.html").read_text(encoding="utf-8")
    for gone in ('id="csVer"', 'id="csGst"', 'id="csSrc"', 'id="csRev"', 'data-show="scripts"'):
        assert gone not in html
    for kept in ('id="csTrade"', 'id="csBy"', 'id="csFind"', 'data-show="usable"', 'data-show="needsfix"'):
        assert kept in html
