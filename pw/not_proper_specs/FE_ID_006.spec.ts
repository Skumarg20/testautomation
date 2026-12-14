// FE_ID_006: Grand Total printed by an invoice design equals the saved bill and the invoice-template print
// Source: Downloads/invoice_design_2_reviewed.xlsx - reviewer: "not proper - we have now invoice layout option": the
//   'Control Room > Invoice Format = Invoice Design / Invoice Template, Ctrl+F5' steps are done with Control Room >
//   Manage Invoice Layout > Sale > Bill = Invoice Designer / Invoice Template (the old setting is not on the screen any more).
// Module: utilities (Invoice Designer)   Priority: p1   Type: Functional (MBC-5441)
// Preconditions: design QA_ID_Sale_01 with FooterData.Grand_Total (FE_ID_002); predefined template 'Chemist Billing'
// Test data: sale bill: 3 x QA_Item_GST12 @ 100, bill discount 5%
// Expected: both prints show the same Grand Total, equal to the saved bill's Invoice Value. Put back: the Bill row as it was.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const money = (t: string) => Number(t.replace(/,/g, ''));
/** The amount printed after 'Grand Total' (template) or the [FooterData.Grand_Total] value (design). */
function grandTotal(text: string): number | null {
  const m = text.replace(/\s+/g, ' ').match(/Grand\s*Total[^0-9]{0,30}([0-9][0-9,]*\.\d{2})/i);
  return m ? money(m[1]) : null;
}

test('Grand Total of design = saved bill = template print → save sale bill 3 x QA_Item_GST12 @ 100, bill discount 5% → Manage Invoice Layout Bill = Invoice Designer QA_ID_Sale_01 → print → Grand Total → Bill = Invoice Template Chemist Billing → print same bill → same Grand Total = Invoice Value → put back',
  { tag: ['@FE_ID_006', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_006', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    // precondition: the design has Grand Total
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.ensureDesign(app, id.DESIGN);
    const fr = await id.openDesign(app, id.DESIGN);
    if (!(await id.designText(fr)).includes('[FooterData.Grand_Total]')) {
      await id.dragFieldIntoBand(app, fr, 'FooterData', 'Grand_Total', 'ReportSummary1', 700);
      await id.saveDesign(app);
    }

    // 2. Bill prints with the design
    await id.useBillLayout(app, 'designer', id.DESIGN);

    // 1. Save the sale bill; note its Invoice Value
    await id.saveSaleBill(app, 'QA_Party_Debtor', undefined, { qty: '3', rate: '100', billDiscount: '5' });
    await app.waitText('Select Format');
    const designText = await id.previewWith(app, id.DESIGN);
    await app.screenshot('FE_ID_006_design_print');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    await app.openScreen('sale_list');
    await app.sleep(4);
    const row = page.locator('div[row-index="0"]').filter({ hasText: /\d{5}/ }).first();
    const billNo = (await row.locator('[col-id="entryNo"]').innerText()).trim();
    const invoiceValue = money((await row.innerText()).match(/([0-9][0-9,]*\.\d{2})\s*$/m)?.[1] ?? 'NaN');
    await app.note(`Bill ${billNo}: Invoice Value ${invoiceValue}`);

    // 3. Bill prints with the template; print the same bill from the list
    await id.useBillLayout(app, 'template', 'Chemist Billing');
    await app.openScreen('sale_list');
    await app.sleep(4);
    await page.locator('div[row-index]').filter({ hasText: billNo }).first().locator('[col-id="entryNo"]').click();
    await page.locator('#btn-Print').click();
    await app.sleep(10);
    const templateText = await id.previewText(page);
    await app.screenshot('FE_ID_006_template_print');
    await id.closePrint(app);

    const gDesign = grandTotal(designText);
    const gTemplate = grandTotal(templateText);
    await app.note(`Grand Total: design ${gDesign}, template ${gTemplate}, saved bill ${invoiceValue}`);
    expect(gDesign, 'the design print shows a Grand Total').not.toBeNull();
    expect(gTemplate, 'the template print shows a Grand Total').not.toBeNull();
    expect(gDesign, 'design Grand Total = saved Invoice Value').toBeCloseTo(invoiceValue, 2);
    expect(gTemplate, 'template Grand Total = saved Invoice Value').toBeCloseTo(invoiceValue, 2);
  } finally {
    // 4. Put the Bill layout back
    await id.putBackBillLayout(app);
  }
});
