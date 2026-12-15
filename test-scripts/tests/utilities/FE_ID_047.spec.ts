// FE_ID_047: MRP and Old MRP fields print the current and pre-revision M.R.P   (P3, Integration; MBC-13082, MBC-4466, MBC-4506)
// Expected: MRP prints 105.00 and Old MRP prints 112.00.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Grocery. Preconditions (company data, not made here): item QA_Item_MRP whose M.R.P. was revised
// 112 -> 105 (Revise MRP). Design QA_ID_MRP_01 (Manage Template, Sale Bill; made when missing) gets the item MRP and Old
// MRP fields in the item band; bills print with it (Manage Invoice Layout > Sale > Bill = Invoice Designer / QA_ID_MRP_01,
// put back). Test data: sale bill 1 x QA_Item_MRP to QA_Party_Debtor.
// TODO live: the data source / field names in the designer ('ItemsData' > 'MRP' / 'Old_MRP') and the item band name
// ('Data1'); QA_Party_Debtor in QA GST Grocery; the Old MRP source is still unknown (open question of the original case).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const DESIGN = 'QA_ID_MRP_01';
const SRC = 'ItemsData';
const BAND = 'Data1';

test('MRP and Old MRP print → QA GST Grocery → Invoice Design → Sale Bill → QA_ID_MRP_01 → ItemsData MRP and Old MRP into the item band → Report > Save → Bill layout = Invoice Designer → sale bill 1 x QA_Item_MRP → Preview → MRP 105.00, Old MRP 112.00',
  { tag: ['@FE_ID_047', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_047', createsData: true });
  await id.enterCompany(app, 'QA GST Grocery');
  try {
    // 1. MRP and Old MRP fields in a Sale Bill design
    const fr = await ids.openSaleDesign(app, DESIGN);
    let changed = false;
    if (!(await id.designText(fr)).includes(`[${SRC}.MRP]`)) { await id.dragFieldIntoBand(app, fr, SRC, 'MRP', BAND, 300); changed = true; }
    if (!(await id.designText(fr)).includes(`[${SRC}.Old_MRP]`)) { await id.dragFieldIntoBand(app, fr, SRC, 'Old_MRP', BAND, 500); changed = true; }
    const t = await id.designText(fr);
    expect(t, 'MRP is on the design').toContain(`[${SRC}.MRP]`);
    expect(t, 'Old MRP is on the design').toContain(`[${SRC}.Old_MRP]`);
    if (changed) await id.saveDesign(app);

    // 2. Print the sale bill > Preview
    await id.useBillLayout(app, 'designer', DESIGN);
    await ids.saleBillLines(app, ids.PARTY, [{ item: 'QA_Item_MRP', qty: 1 }]);
    await app.waitText('Select Format');
    const text = await id.previewWith(app, DESIGN);
    await app.screenshot('FE_ID_047');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    const flat = text.replace(/\s+/g, ' ');
    expect(flat, 'MRP prints 105.00').toContain('105.00');
    expect(flat, 'Old MRP prints 112.00').toContain('112.00');
  } finally {
    await id.putBackBillLayout(app);
  }
});
