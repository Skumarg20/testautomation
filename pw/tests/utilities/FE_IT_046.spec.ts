// FE_IT_046: Bulk print of selected bills with Original and Duplicate copies   (P3, Functional)
// Expected: preview has 6 pages (2 copies x 3 bills) with copy names.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; the 3 newest bills of the Sale Bill list (none created). 'ASK ORIGINAL/DUPLICATE FOR PRINT' = Yes
// (ensureSetting, put back automatically). careportal:309478. TODO live: row check boxes, 'Bulk Action' menu entry for
// print, and the copy check boxes of the copies window were not read on screen.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Bulk print with copies → ASK ORIGINAL/DUPLICATE FOR PRINT = Yes → Sale > Bill → tick 3 bills → Bulk Action → Print → Original + Duplicate → Preview: 6 pages with copy names',
  { tag: ['@FE_IT_046', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_046', createsData: false });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await app.ensureSetting('ASK ORIGINAL/DUPLICATE FOR PRINT = Yes');
  // 1. Sale > Bill list; select 3 bills
  await app.press('Alt+m', { note: 'Sale Bill list (Alt+M)' });
  await app.waitText('Bill No.');
  await app.sleep(4);
  for (const r of [0, 1, 2]) {
    await app.click(`xpath=(//div[@role="row"][@row-index="${r}"]//*[contains(@class,"ag-selection-checkbox") or contains(@class,"checkbox")])[1]`, { note: `Tick bill row ${r + 1}` });
    await app.sleep(0.5);
  }
  // bulk print
  await app.click('xpath=//button[contains(normalize-space(.),"Bulk Action")]', { note: 'Bulk Action' });
  await app.sleep(1);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[contains(normalize-space(.),"Print")]', { note: 'Bulk print' });
  await app.sleep(3);
  // Original + Duplicate
  for (const c of ['Original Copy', 'Duplicate copy']) {
    await app.click(`xpath=(//ngb-modal-window//*[normalize-space(text())="${c}"]/preceding::input[@type="checkbox"][1] | //ngb-modal-window//label[normalize-space()="${c}"])[1]`, { insideModal: true, note: c });
  }
  await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Preview") or contains(normalize-space(.),"Ok") or contains(normalize-space(.),"Print")]', { insideModal: true, note: 'Preview' });
  await app.sleep(12);
  const pdf = await tpl.previewPdfInfo(page);
  const text = await id.previewText(page);
  await app.screenshot('FE_IT_046');
  await app.note(`Bulk preview: ${JSON.stringify(pdf)}`);
  expect(pdf?.pages, '6 pages (2 copies x 3 bills)').toBe(6);
  expect((tpl.flat(text).match(/Original/gi) ?? []).length, 'Original copy name on 3 pages').toBeGreaterThanOrEqual(3);
  expect((tpl.flat(text).match(/Duplicate/gi) ?? []).length, 'Duplicate copy name on 3 pages').toBeGreaterThanOrEqual(3);
  await id.closePrint(app);
  await id.toDashboard(page);
});
