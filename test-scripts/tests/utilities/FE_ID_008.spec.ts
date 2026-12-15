// FE_ID_008: Bill printed right after save and from the Sale Bill list use the same designed format   (P2, Integration; MBC-7326, MBC-16252)
// Expected: both paths print QA_ID_Sale_01 with the same layout.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist. Precondition 'Invoice Format = Invoice Design; QA_ID_Sale_01 default' = Manage Invoice Layout >
// Sale > Bill = Invoice Designer / QA_ID_Sale_01 (put back at the end) and Manage Template Set Default > Yes on it.
// Test data: a new sale bill to QA_Party_Debtor (1 x QA_Item_GST12).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const norm = (t: string) => t.replace(/PDF_IMAGES=\d+/g, '').replace(/\s+/g, ' ').trim();

test('Same designed format after save and from the list → QA_ID_Sale_01 default + Bill layout = Invoice Designer → save sale bill → Select Format default = QA_ID_Sale_01 → Preview → Sale Bill list → same bill → Print → QA_ID_Sale_01 → Preview → same layout',
  { tag: ['@FE_ID_008', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_008', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    // preconditions
    await ids.openSaleDesign(app, id.DESIGN);
    await ids.setDefaultDesign(app, 'Yes');
    await id.useBillLayout(app, 'designer', id.DESIGN);

    // 1. Save a sale bill; the Select Format window after save: Preview the default format
    await id.saveSaleBill(app, ids.PARTY);
    const chosen = await ids.selectedFormat(page);
    await app.note(`Select Format after save pre-selects "${chosen}"`);
    expect(chosen, 'the format after save is QA_ID_Sale_01').toBe(id.DESIGN);
    const afterSave = await id.previewWith(app, chosen);
    await app.screenshot('FE_ID_008_after_save');
    await id.closePrint(app);
    await id.leaveSaleBill(app);

    // 2. Sale Bill list > the same bill > Print > Preview
    const billNo = await ids.newestBillNo(app);
    const l = await ids.printFromSaleList(app, billNo);
    if (l.formats.length) expect(l.selected, 'the list print uses the same format').toBe(id.DESIGN);
    const fromList = await ids.previewOpen(app);
    await app.screenshot('FE_ID_008_from_list');
    await id.closePrint(app);

    // 3. Compare the layout (the printed text of both paths)
    expect(norm(fromList).length, 'the list print is not blank').toBeGreaterThan(20);
    expect(norm(fromList), 'print from the list = print after save').toBe(norm(afterSave));
  } finally {
    await id.putBackBillLayout(app);
  }
});
