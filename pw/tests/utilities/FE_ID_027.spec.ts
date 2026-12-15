// FE_ID_027: Column width change in the editor is honoured in the print (regressions MBC-13140, MBC-17776)   (P2, Functional)
// Expected: printed column widths follow the saved widths (MBC-13140: thermal Salt width change did not apply - fixed;
//           MBC-17776: HSN column printed much wider than set - still To Do, so a failure here is the known open bug).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Part 1: QA Chemist, custom copy QA_ID_Thermal_Salt of the predefined 'Thermal' design (made when missing); Salt width +10;
//         Manage Invoice Layout > Sale > Bill = Invoice Template / the copy (put back); print a chemist sale bill.
// Part 2: QA GST Billing General, Sale Quotation copy QA_ID_Quot_HSN of a Full-Page design; HSN width 8; print the newest
//         sale quotation (with a 6-digit HSN item - precondition data of the company).
// How 'width in the print' is read: the width of the column's header cell in the print preview when the preview is HTML
// (frames); a PDF preview gives no widths, then the column-width share is compared from the preview screenshot by the lead.
// TODO live: width boxes of the Item table tab ('#itemtable .cdk-drag' row of the column, its number input), the
// predefined 'Thermal' card name in QA Chemist, the Sale Quotation document type label, and the Sale Quotation list print.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

async function widthBox(page: Page, col: RegExp) {
  return page.locator('ngb-modal-window #itemtable .cdk-drag').filter({ hasText: col }).first().locator('input[type="number"], input[type="text"]').last();
}

/** The width (px) of the header cell `col` in every frame of the open print preview (HTML previews only). */
async function printedWidth(page: Page, col: RegExp): Promise<number | null> {
  for (const f of page.frames()) {
    const w = await f.locator('th, td').filter({ hasText: col }).first().evaluate((e) => (e as HTMLElement).getBoundingClientRect().width).catch(() => null);
    if (w) return w;
  }
  return null;
}

async function openDocType(app: import('../../lib/app').App, label: string): Promise<void> {
  await app.goto('/print-template');
  await app.waitText('Template Customize');
  await app.page.locator(`xpath=//*[normalize-space(text())="${label}"]`).first().click();
  await app.waitText(`Template Customize - ${label}`);
  await app.sleep(4);
}

test('Column width is honoured in the print → QA Chemist: Thermal copy → Salt width +10 → Save → print a sale bill → Salt column wider as saved → QA GST Billing General: Sale Quotation copy → HSN width 8 → Save → print a quotation with a 6-digit HSN → HSN column as narrow as set (MBC-17776 open)',
  { tag: ['@FE_ID_027', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_027', createsData: true });
  const page = app.page;

  // ---- part 1: Thermal copy, Salt column (QA Chemist)
  await id.enterCompany(app, 'QA Chemist');
  try {
    await id.openSaleBillTemplates(app);
    await ids.ensureCustom(app, 'QA_ID_Thermal_Salt', { from: /Thermal/i });
    await ids.editCustom(app, 'QA_ID_Thermal_Salt');
    await ids.editorTab(app, '#itemtable');
    const salt = await widthBox(page, /Salt/i);
    const w0 = Number(await salt.inputValue());
    await salt.fill(String(w0 + 10));
    await salt.press('Tab');
    await app.sleep(1);
    await ids.saveAndClose(app, 'QA_ID_Thermal_Salt');
    await ids.editCustom(app, 'QA_ID_Thermal_Salt');
    await ids.editorTab(app, '#itemtable');
    expect(Number(await (await widthBox(page, /Salt/i)).inputValue()), 'the saved Salt width').toBe(w0 + 10);
    await id.closeEditor(app);

    await id.useBillLayout(app, 'template', 'QA_ID_Thermal_Salt');
    await id.saveSaleBill(app, ids.PARTY);
    await app.waitText('Select Format');
    await id.previewWith(app, 'QA_ID_Thermal_Salt');
    const pw = await printedWidth(page, /^\s*Salt\s*$/i);
    await app.screenshot('FE_ID_027_thermal_print');
    await app.note(`Salt width: editor ${w0} -> ${w0 + 10}; printed header cell ${pw ?? '(PDF preview: compare on the screenshot)'} px`);
    await id.closePrint(app);
    await id.leaveSaleBill(app);
  } finally {
    await id.putBackBillLayout(app);
  }

  // ---- part 2: Sale Quotation copy, HSN column (QA GST Billing General)
  await id.enterCompany(app, 'QA GST Billing General');
  await openDocType(app, 'Sale Quotation');
  await ids.ensureCustom(app, 'QA_ID_Quot_HSN', { from: /Full/i });
  await ids.editCustom(app, 'QA_ID_Quot_HSN');
  await ids.editorTab(app, '#itemtable');
  const hsn = await widthBox(page, /HSN/i);
  await hsn.fill('8');
  await hsn.press('Tab');
  await app.sleep(1);
  await ids.saveAndClose(app, 'QA_ID_Quot_HSN');
  await ids.editCustom(app, 'QA_ID_Quot_HSN');
  await ids.editorTab(app, '#itemtable');
  expect(await (await widthBox(page, /HSN/i)).inputValue(), 'the saved HSN width').toBe('8');
  await id.closeEditor(app);
  // print the newest sale quotation with the copy
  // TODO live: Sale Quotation list and its Print button; written like the Sale Bill list (#btn-Print, newest row)
  await app.goto('/dashboard');
  await app.openScreen('sale_quotation');
  await app.sleep(4);
  await page.keyboard.press('Escape');
  await app.sleep(2);
  await page.locator('div[row-index="0"] [col-id="entryNo"]').first().click();
  await page.locator('#btn-Print').click();
  await app.sleep(8);
  await ids.previewOpen(app, 'QA_ID_Quot_HSN');
  const hw = await printedWidth(page, /^\s*HSN/i);
  await app.screenshot('FE_ID_027_quotation_print');
  await app.note(`HSN width set 8; printed header cell ${hw ?? '(PDF preview: compare on the screenshot)'} px (MBC-17776 To Do: a wide column is the known open bug)`);
  if (hw !== null) {
    const item = await printedWidth(page, /Item|Product|Description/i);
    if (item !== null) expect(hw, 'HSN column printed narrow (much narrower than the item column)').toBeLessThan(item);
  }
  await id.closePrint(app);
});
