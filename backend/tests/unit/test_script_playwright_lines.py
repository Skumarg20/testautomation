"""Playwright lines a written test (e.g. Babu's specs rewritten for the Studio) needs beyond a recording:
toHaveValue, a value read into a const and used as ${name}, a click that may not be needed (.catch), clean-up in
finally, waiting for a text, and buttons of an open popup (owner's rule 2026-12-09: tests are Playwright, not YAML)."""
from ui_studio import script

CODE = """// studio: company QA GST Chemist
test('Modify Sale Bill → Save → Open Saved Bill', async ({ page }) => {
  try {
    await page.getByText('Select Party').waitFor();
    await expect(page.locator('[formcontrolname="ledgerName"]')).toHaveValue('QA_Party_Debtor');
    const billNo = await page.locator('input[formcontrolname="entryNo"]').inputValue();
    await page.locator(`xpath=//div[@col-id][normalize-space()="${billNo}"]`).click();
    await page.locator('ngb-modal-window #btnYes').click().catch(() => {});
    await page.screenshot({ path: 'x.png' });
  } finally {
    await page.keyboard.press('Alt+h');
  }
});"""


def test_the_new_lines_become_steps():
    r = script.to_steps(CODE)
    assert r["unknown"] == []
    st = [{k: v for k, v in s.items() if k not in ("_line", "note")} for s in r["steps"]]
    assert st[0] == {"action": "use_company", "value": "QA GST Chemist", "no_baseline": True}
    assert st[1] == {"action": "wait_text", "value": "Select Party"}
    assert st[2] == {"action": "assert_value", "target": '[formcontrolname="ledgerName"]', "value": "QA_Party_Debtor"}
    assert st[3] == {"action": "read_value", "target": 'input[formcontrolname="entryNo"]', "save_as": "billNo"}
    assert st[4] == {"action": "click", "target": 'xpath=//div[@col-id][normalize-space()="{ctx.billNo}"]'}
    assert st[5] == {"action": "click", "target": "ngb-modal-window #btnYes", "optional": True, "inside_modal": True}
    assert st[6] == {"action": "press", "value": "Alt+h", "always": True}          # finally: clean-up
    assert len(st) == 7                                                              # the screenshot is skipped


def test_a_recorded_script_reads_as_before():
    r = script.to_steps("test('t', async ({ page }) => {\n  await page.getByText('Sale').click();\n"
                        "  await page.locator('#txtQty').fill('5');\n});")
    assert [(s["action"], s.get("target")) for s in r["steps"]] == [("click", "text=Sale"), ("fill", "#txtQty")]
    assert not any(s.get("optional") or s.get("always") or s.get("inside_modal") for s in r["steps"])
