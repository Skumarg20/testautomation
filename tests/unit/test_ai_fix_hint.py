"""Fix with AI using the manual QA's note, and the MargBooks code knowledge base given to the AI fix."""
import json

import pytest

from ui_studio import executor, kb_fields, state

CODE = ("test('t', async ({ page }) => {\n  await page.locator('#txt-itemLinkID-0').press('Enter');\n"
        "  await page.locator('#txt-unitToEnteredValue-0').fill('1');\n});")


def test_the_knowledge_base_knows_the_fields_of_a_recorded_line():
    t = kb_fields.context_for("  await page.locator('#txtmrp').fill('100');", "", "/item-master/item-create",
                              ["  await page.locator('#txtProduct').fill('anuj');"])
    assert "M.R.P" in t and "Product" in t and "Create Item" in t
    sale = kb_fields.context_for("  await page.locator('#txt-itemLinkID-0').press('Enter');", "", "/sale/salebook/bill")
    assert "Sale Bill" in sale and "batch" in sale.lower()            # Enter on the item: the batch step
    assert kb_fields.context_for("  await page.locator('#zz').click();", "", "/no/such/page") == ""
    assert len(t) <= kb_fields.MAX_CHARS


def test_a_route_with_only_a_parameter_names_no_screen():
    assert kb_fields._routes("/report/stock-dump , results /:type and /:type/:urldata") == ["/report/stock-dump"]


@pytest.mark.parametrize("kind,new,old,hint,ok", [
    ("insert_before", "await page.locator('#txtBatch').press('Enter');", "x", True, True),     # the QA asked for it
    ("insert_before", "await page.locator('#txtBatch').press('Enter');", "x", False, False),   # not without a note
    ("insert_before", "await closePopup(page);", "x", False, True),
    ("insert_before", "await expect(page.getByText('Saved')).toBeVisible();", "x", True, False),  # no checks added
    ("insert_before", "await page.getByRole('row').nth(1).click();", "x", True, False),          # never by position
    ("replace", "await page.locator('#txtQty').fill('5');", "await page.locator('#txtQty').fill('1');", True, True),
    ("replace", "await expect(page.getByText('Total 90')).toBeVisible();",
     "await expect(page.getByText('Total 100')).toBeVisible();", True, False),                    # a check stays
])
def test_what_a_fix_with_the_qa_note_may_change(kind, new, old, hint, ok):
    assert (executor._check_fix(kind, new, old, {"elements": []}, hint=hint) == "") is ok


def test_fix_with_hint_sends_the_note_and_the_code_knowledge_then_replays(monkeypatch, tmp_path):
    (tmp_path / "R_SCREEN.json").write_text(json.dumps({"path": "/sale/salebook/bill", "elements": []}), encoding="utf-8")
    asked, replayed = {}, []

    def fake_ai(feature, system, user, n, case_id):
        asked.update(system=system, user=user)
        return {"kind": "insert_before", "why": "the Batch window needs Enter",
                "lines": ["await page.keyboard.press('Enter');", "await page.waitForTimeout(1000);"]}, 5, False
    monkeypatch.setattr(state, "ai_json", fake_ai)
    monkeypatch.setattr(executor, "retry", lambda jid: replayed.append(jid) or jid)
    monkeypatch.setitem(executor.JOBS, "r-hint", {"id": "r-hint", "state": "failed", "code": CODE, "fixedLines": [], "dir": str(tmp_path),
                               "tokens": {"local": 0, "ai": 0}, "case_id": "",
                               "err": {"lineText": "await page.locator('#txt-unitToEnteredValue-0').fill('1');",
                                       "err": "Timeout 30000ms exceeded"}})
    out = executor.fix_with_hint("r-hint", CODE, "After the item a Batch window opens: press Enter to take it")
    assert out["ok"] and replayed == ["r-hint"]
    lines = out["code"].split("\n")
    assert lines[2].strip() == "await page.keyboard.press('Enter');" and lines[3].strip() == "await page.waitForTimeout(1000);"
    assert "Batch window opens" in asked["user"] and "follow the QA's note" in asked["system"]
    assert "MargBooks code says" in asked["user"]                     # the knowledge base went to the AI
    job = executor.JOBS["r-hint"]
    assert job["orig_code"] == CODE and job["hint"].startswith("After the item")   # a failed replay goes back to CODE


def test_fix_with_hint_needs_a_note_and_a_stopped_replay(monkeypatch):
    monkeypatch.setitem(executor.JOBS, "r-h2", {"id": "r-h2", "state": "running", "code": CODE, "err": {}})
    with pytest.raises(ValueError):
        executor.fix_with_hint("r-h2", CODE, "x")
    with pytest.raises(ValueError):
        executor.fix_with_hint("r-h2", CODE, "please wait for the list")


def test_only_the_owner_can_fix_a_replay_with_a_note():
    import inspect
    from ui_studio import server
    assert '"/api/replay/hint": lambda b: executor.fix_with_hint(_mine(' in inspect.getsource(server)
