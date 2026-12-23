// FE_ID_013: Deleting the default designed format that bills print with is not blocked; check printing afterwards
// Source: Downloads/invoice_design_2_reviewed.xlsx (reviewer: "No change - same as Steps")
// Module: utilities (Invoice Designer)   Priority: p1   Type: Risk
// Preconditions: design QA_ID_Def_01 set as Sale Bill default (Set Default > Yes, done by the set-up below); a saved sale bill
// Expected: Delete is accepted (no check that the design is the default / in use). What the print falls back to is not
//           documented - it is recorded in the step log; a failed or blank print is a defect.
// Note: 'Invoice Format = Invoice Design' is now Control Room > Manage Invoice Layout > Sale > Bill = Invoice Designer
// (reviewer, FE_ID_006-009). Put back: the Bill row as it was before the test.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const NAME = 'QA_ID_Def_01';

test('Delete the default designed format → Invoice Design → Sale Bill → QA_ID_Def_01 (default) → Delete → Yes → print saved bill from Sale Bill list → save new sale bill and print → prints are not blank → restore default',
  { tag: ['@FE_ID_013', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_013', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  try {
  // Precondition: QA_ID_Def_01 exists and is the Sale Bill default
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.ensureDesign(app, NAME);
  await id.openDesign(app, NAME);
  await page.locator('[id="btn-Set Default"]').click();
  await app.waitText('Are you sure you want to set this as a default template?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(4);
  // bills print with designs (old 'Invoice Format = Invoice Design' = Manage Invoice Layout > Sale > Bill = Invoice Designer)
  await id.useBillLayout(app, 'designer', NAME);
  // the screen is opened again after Set Default: choose the design again
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.openDesign(app, NAME);

  // 1. Sale Bill, QA_ID_Def_01 > Delete > Yes
  await page.locator('[id="btn-Delete"]').click();
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(4);
  await app.goto('/dashboard');
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  expect(await id.reportNames(page), 'the default design was deleted (not blocked)').not.toContain(NAME);

  // 2. Print the saved sale bill from the Sale Bill list
  await app.openScreen('sale_list');
  await app.sleep(4);
  const row = page.locator('div[row-index="0"]').filter({ hasText: /\d{5}/ }).first();
  const billNo = (await row.locator('[col-id="entryNo"]').innerText()).trim();
  await row.locator('[col-id="entryNo"]').click();
  await app.sleep(1.5);
  await page.locator('#btn-Print').click();
  await app.sleep(10);
  const offered1 = await page.locator('ngb-modal-window select#format option').allTextContents().catch(() => []);
  const listPrint = await id.previewText(page);
  await app.note(`Print from the list (bill ${billNo}): formats offered = [${offered1.map((s) => s.trim()).join(', ')}]; printed text starts: ${listPrint.replace(/\s+/g, ' ').slice(0, 160)}`);
  await app.screenshot('FE_ID_013_list_print');
  expect(listPrint.replace(/\s+/g, '').length, 'print from the list is not blank').toBeGreaterThan(20);
  await id.closePrint(app);

  // 3. Save a new sale bill and print
  await id.saveSaleBill(app, 'QA_Party_Debtor');
  await app.waitText('Select Format');
  const offered2 = await id.printFormats(page);
  await app.note(`Print after save: formats offered = [${offered2.join(', ')}]`);
  expect(offered2.length, 'a format is offered after the default was deleted').toBeGreaterThan(0);
  expect(offered2, 'the deleted design is not offered').not.toContain(NAME);
  const text = await id.previewWith(app, offered2[0]);
  await app.screenshot('FE_ID_013_new_bill_print');
  expect(text.replace(/\s+/g, '').length, 'print of the new bill is not blank').toBeGreaterThan(20);
  } finally {
    // put back: Manage Invoice Layout Bill row as it was (runs after a failure too)
    await id.putBackBillLayout(app);
  }
});
