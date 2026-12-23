// FE_IT_011: Manage Invoice Layout refuses Save when a row has no Template/Designer choice or no Format Name   (P2, Negative)
// Expected: step 1 warning 'Please Select Template Or Designer'; step 2 warning 'Please Select Format Name'. Nothing saved.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; Sale > Bill row. Messages from invoice-layout.component.ts:804-856 (not in the KB).
// Check of 'nothing saved': the row is read again after Close and must be as before.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceDesign.ts (Manage Invoice Layout)
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';
import type { Locator } from '@playwright/test';
import type { App } from '../../lib/app';

/**
 * Save of the open Manage Invoice Layout window (its 'F10 Save' button) and every message the app shows for it: toasts
 * (read as they come - live 17-Dec-2026 F10 alone left no text on the page to assert) and the text of a message window.
 * A message window is closed with OK so the layout window stays open.
 */
async function saveAndRead(app: App, g: Locator): Promise<string> {
  const read = tpl.watchMessages(app);
  await g.locator('xpath=.//button[contains(normalize-space(),"Save")]').first().click();
  await app.sleep(3);
  const toasts = await read();
  const box = app.page.locator('ngb-modal-window').filter({ hasNotText: 'Manage Invoice Layout' });
  const boxText = (await box.allInnerTexts().catch(() => [])).join(' | ').replace(/\s+/g, ' ').trim();
  await app.note(`Save answered: toasts [${toasts}] window [${boxText}]`);
  if (boxText) await app.page.locator('ngb-modal-window #btnOk, ngb-modal-window #btnYes').last().click({ timeout: 2000 }).catch(() => undefined);
  await app.sleep(1);
  return `${toasts} | ${boxText}`;
}

test('Manage Invoice Layout refuses an incomplete row → Sale > Bill: untick Invoice Template and Invoice Designer → Save → Please Select Template Or Designer → tick Invoice Template, Format empty → Save → Please Select Format Name → Close without saving → row unchanged',
  { tag: ['@FE_IT_011', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_011', createsData: false });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await id.openInvoiceLayout(app, 'Sale');
  const before = await id.readLayoutRow(page, 'Bill');
  await app.note(`Bill row before: ${JSON.stringify(before)}`);
  const g = page.locator('ngb-modal-window', { hasText: 'Manage Invoice Layout' }).last();
  try {
    // 1. Clear both check boxes; Save
    for (const box of [`#chk-ismandatory-${before.row}`, `#chk-isattachment-${before.row}`]) {
      if (await g.locator(box).isChecked()) await g.locator(box).click();
      await app.sleep(1);
    }
    const said1 = await saveAndRead(app, g);
    expect(said1, "step 1 warning 'Please Select Template Or Designer'").toMatch(/Please Select Template Or Designer/i);
    await app.screenshot('FE_IT_011_step1');
    // 2. Tick Invoice Template, Format empty; Save
    await g.locator(`#chk-ismandatory-${before.row}`).click();
    await app.sleep(1.5);
    await g.locator(`div[row-index="${before.row}"] div[col-id="formatlinkid"]`).first().click();
    await app.sleep(1);
    // TODO live: how the Format Name is emptied (an empty first option of select#formatlinkid assumed)
    const sel = g.locator(`div[row-index="${before.row}"] select#formatlinkid`);
    if (await sel.isVisible().catch(() => false)) await sel.selectOption({ index: 0 });
    await app.sleep(1);
    const said2 = await saveAndRead(app, g);
    expect(said2, "step 2 warning 'Please Select Format Name'").toMatch(/Please Select Format Name/i);
    await app.screenshot('FE_IT_011_step2');
  } finally {
    // 3. Close without saving (No on a save question)
    // TODO live: the close question and its 'No' button of this window
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1000);
    await page.locator('ngb-modal-window #btnNo').last().click({ timeout: 1500 }).catch(() => undefined);
    await id.closeLayout(page);
  }
  // Nothing saved
  const after = await id.billLayout(app, 'Bill');
  if (after.template !== before.template || after.designer !== before.designer || after.format !== before.format) {
    // an incomplete row was saved: put the Bill row back first (the check below still fails the test)
    await id.openInvoiceLayout(app, 'Sale');
    await id.setLayoutRow(app, 'Bill', before.designer ? 'designer' : 'template', before.format).catch((e) =>
      console.log(`  [put back] FAILED: Manage Invoice Layout Sale > Bill back to ${JSON.stringify(before)} by hand. ${String(e).slice(0, 160)}`));
    await id.closeLayout(page);
  }
  expect(after, 'nothing saved: the Bill row is as before').toEqual(before);
});
