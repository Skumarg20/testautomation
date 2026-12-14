// FE_ID_008: Bill printed right after save and from the Sale Bill list use the same designed format
// Source: Downloads/invoice_design_2_reviewed.xlsx - reviewer: "Not proper - we have now invoice layout option": the
//   precondition 'Invoice Format = Invoice Design; QA_ID_Sale_01 default' is Control Room > Manage Invoice Layout > Sale >
//   Bill = Invoice Designer / QA_ID_Sale_01.
// Module: utilities (Invoice Designer)   Priority: p2   Type: Regression (MBC-7326, MBC-16252)
// Test data: new sale bill to QA_Party_Debtor
// Expected: both paths print QA_ID_Sale_01 with the same layout. Put back: the Bill row as it was.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const norm = (t: string) => t.replace(/PDF_IMAGES=\d+/g, '').replace(/\s+/g, ' ').trim();

test('Same designed format after save and from the list → Manage Invoice Layout Bill = Invoice Designer QA_ID_Sale_01 → save sale bill → Select Format default = QA_ID_Sale_01 → Preview → Sale Bill list → same bill → Print → same layout',
  { tag: ['@FE_ID_008', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_008', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.ensureDesign(app, id.DESIGN);
    await id.useBillLayout(app, 'designer', id.DESIGN);

    // 1. Save a sale bill; the Select Format window after save: default format > Preview
    await id.saveSaleBill(app, 'QA_Party_Debtor');
    await id.printFormats(page);
    const chosen = await page.locator('ngb-modal-window select#format').evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text.trim());
    await app.note(`Select Format after save shows "${chosen}" by default`);
    expect(chosen, 'the default format after save is the design').toBe(id.DESIGN);
    const afterSave = await id.previewWith(app, chosen!);
    await app.screenshot('FE_ID_008_after_save');
    await id.closePrint(app);
    await id.leaveSaleBill(app);

    // 2. Sale Bill list > the same bill > Print > Preview
    await app.openScreen('sale_list');
    await app.sleep(4);
    const row = page.locator('div[row-index="0"]').filter({ hasText: /\d{5}/ }).first();
    await row.locator('[col-id="entryNo"]').click();
    await page.locator('#btn-Print').click();
    await app.sleep(10);
    if (await page.locator('ngb-modal-window select#format').isVisible().catch(() => false)) {
      const listChosen = await page.locator('ngb-modal-window select#format').evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text.trim());
      await app.note(`Select Format from the list shows "${listChosen}"`);
      expect(listChosen, 'the list print uses the same format').toBe(id.DESIGN);
      await page.locator('ngb-modal-window button[title="Preview"]').click();
      await app.sleep(10);
    }
    const fromList = await id.previewText(page);
    await app.screenshot('FE_ID_008_from_list');
    await id.closePrint(app);

    // 3. Compare: same layout (same printed text)
    expect(norm(fromList).length, 'the list print is not blank').toBeGreaterThan(20);
    expect(norm(fromList), 'print from the list = print after save').toBe(norm(afterSave));
  } finally {
    await id.putBackBillLayout(app);
  }
});
