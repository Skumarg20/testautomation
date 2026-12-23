// FE_ID_052: 'Same Item Merge In Single Line' setting and designer output   (P3, Integration; observation case)
// Expected: not stated in sources beyond the setting name (client profiler key itemMergeInInvoiceDesigner) - record
//           whether the two lines print as one line of 5.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist. Control Room 4310 'Same Item Merge In Single Line' (QA value No) is changed with app.setSetting
// and put back automatically. Bills print with the design (Manage Invoice Layout > Sale > Bill = Invoice Designer /
// QA_ID_Sale_01, put back). Test data: one sale bill with QA_Item_GST12 on two lines (2 + 3), printed twice.
// The spec RECORDS the outcome (how often QA_Item_GST12 prints, with Merge = No and = Yes); the only assertion is that
// Merge = No prints the two lines (the QA value, no merge).
// TODO live: the setting label is from backend/knowledge/control_room.yaml (select#ddl4310, 'label not captured on screen');
// if setSetting cannot find it the test is BLOCKED (environment).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const ITEM = 'QA_Item_GST12';
const count = (t: string) => (t.match(new RegExp(ITEM, 'g')) ?? []).length;

test('Same Item Merge In Single Line → Merge = No → sale bill QA_Item_GST12 2 + 3 → Preview with QA_ID_Sale_01 → two lines → Merge = Yes → Ctrl+F5 → print the bill again → one line of 5 or two lines recorded → Merge back to No',
  { tag: ['@FE_ID_052', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_052', createsData: true });
  await id.enterCompany(app);
  try {
    await ids.openSaleDesign(app, id.DESIGN);
    await id.useBillLayout(app, 'designer', id.DESIGN);

    // 1. Merge = No: print
    await app.setSetting('Same Item Merge In Single Line = No');
    await ids.saleBillLines(app, ids.PARTY, [{ item: ITEM, qty: 2 }, { item: ITEM, qty: 3 }]);
    await app.waitText('Select Format');
    const t1 = await id.previewWith(app, id.DESIGN);
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    const billNo = await ids.newestBillNo(app);
    await app.screenshot('FE_ID_052_no');

    // 2. Merge = Yes; Ctrl+F5; print the same bill again
    await app.setSetting('Same Item Merge In Single Line = Yes');
    await app.reload();
    await ids.printFromSaleList(app, billNo);
    const t2 = await ids.previewOpen(app, id.DESIGN);
    await app.screenshot('FE_ID_052_yes');
    await id.closePrint(app);

    await app.note(`OBSERVATION: ${ITEM} printed ${count(t1)} time(s) with Merge = No, ${count(t2)} time(s) with Merge = Yes (one line of 5 = ${/\b5(\.0+)?\b/.test(t2) && count(t2) === 1})`);
    expect(count(t1), 'Merge = No prints the two lines').toBe(2);
    // 3. Restore No: done by the fixture (setting put back)
  } finally {
    await id.putBackBillLayout(app);
  }
});
