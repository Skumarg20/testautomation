// FE_ID_006: Grand Total printed by an invoice design equals the saved bill and the invoice-template print   (P1, Integration; MBC-5441)
// Expected: both prints show the same Grand Total, equal to the saved bill's net amount.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist. 'Control Room > Invoice Format = Invoice Design / Invoice Template, Ctrl+F5' is done with
// Control Room > Manage Invoice Layout > Sale > Bill = Invoice Designer / Invoice Template (the old setting is not on
// the screen any more); step 4 'put back' = the Bill row as it was (putBackBillLayout, also after a failure).
// Test data: 3 x QA_Item_GST12 @ 100, bill discount 5%, party QA_Party_Debtor; template = predefined 'Chemist Billing'.
// Precondition design QA_ID_Sale_01 gets FooterData.Grand_Total when it lacks it (the other footer fields are not needed
// for the assertion).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const TEMPLATE = 'Chemist Billing';

test('Grand Total of design = saved bill = template print → save sale bill 3 x QA_Item_GST12 @ 100, bill discount 5% → Bill layout = Invoice Designer QA_ID_Sale_01 → Preview Grand Total → Bill layout = Invoice Template → print same bill → Preview Grand Total → both equal the saved net amount → put back',
  { tag: ['@FE_ID_006', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_006', createsData: true });
  await id.enterCompany(app);
  try {
    // precondition: the design prints Grand Total
    const fr = await ids.openSaleDesign(app, id.DESIGN);
    if (!(await id.designText(fr)).includes('[FooterData.Grand_Total]')) {
      await id.dragFieldIntoBand(app, fr, 'FooterData', 'Grand_Total', 'ReportSummary1', 700);
      await id.saveDesign(app);
    }

    // 1-2. Bills print with the design; save the bill; Preview with QA_ID_Sale_01
    await id.useBillLayout(app, 'designer', id.DESIGN);
    const d = await ids.billAndPreview(app, id.DESIGN, { qty: '3', rate: '100', billDiscount: '5' });
    await app.screenshot('FE_ID_006_design_print');
    //    the saved bill's net amount: last money value of its row in the Sale Bill list
    const row = app.page.locator('div[row-index]').filter({ hasText: d.billNo }).first();
    const net = ids.money((await row.innerText()).match(/([0-9][0-9,]*\.\d{2})\s*$/m)?.[1]);
    // TODO live: confirm the last amount of the list row is the Invoice Value / Net Amount column

    // 3. Bills print with the template; print the same bill from the list > Preview
    await id.useBillLayout(app, 'template', TEMPLATE);
    await ids.printFromSaleList(app, d.billNo);
    const tText = await ids.previewOpen(app, TEMPLATE);
    await app.screenshot('FE_ID_006_template_print');
    await id.closePrint(app);

    const gDesign = ids.grandTotal(d.text);
    const gTemplate = ids.grandTotal(tText);
    await app.note(`Bill ${d.billNo}: net ${net}; Grand Total design ${gDesign}, template ${gTemplate}`);
    expect(net, 'the saved bill has a net amount').not.toBeNull();
    expect(gDesign, 'the design print shows a Grand Total').not.toBeNull();
    expect(gTemplate, 'the template print shows a Grand Total').not.toBeNull();
    expect(gDesign, 'design Grand Total = template Grand Total').toBeCloseTo(gTemplate!, 2);
    expect(gDesign, 'design Grand Total = saved net amount').toBeCloseTo(net!, 2);
  } finally {
    // 4. put Invoice Format (Manage Invoice Layout Bill row) back
    await id.putBackBillLayout(app);
  }
});
