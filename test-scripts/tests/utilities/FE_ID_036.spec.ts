// FE_ID_036: Designer format set per series prints for that series and not blank (MBC-12465)   (P2, Integration)
// Expected: series QA_SER prints QA_ID_Series (not blank); the default series prints QA_ID_Sale_01; switching Invoice
//           Format back to Template keeps the previously chosen template.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist. Preconditions (test data of the company, not made here): two sale series - the default one and
// QA_SER; designer format QA_ID_Series set for series QA_SER (series master / Invoice Layout, Invoice Template module);
// default designer format QA_ID_Sale_01. Designs QA_ID_Series / QA_ID_Sale_01 are made when missing.
// 'Invoice Format = Invoice Design / Template' = Manage Invoice Layout > Sale > Bill = Invoice Designer / Invoice Template
// (put back). Ctrl+F5 = page reload.
// TODO live: the 'Select Series' window of a new bill (several series) and the series row text 'QA_SER'; where the
// series-wise format is set; the bill lines use lib/invoiceDesignSteps saleBillLines (not run live).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const SERIES = 'QA_SER';
const SERIES_FMT = 'QA_ID_Series';
const TEMPLATE = 'Chemist Billing';

test('Series-wise designer format → Bill layout = Invoice Designer QA_ID_Sale_01 → sale bill in series QA_SER → Preview QA_ID_Series not blank → sale bill in the default series → QA_ID_Sale_01 → Invoice Format Template → Design → Template (Ctrl+F5) → earlier template still chosen',
  { tag: ['@FE_ID_036', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_036', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    await ids.openSaleDesign(app, SERIES_FMT);
    await ids.reopenSaleBill(app);
    await id.ensureDesign(app, id.DESIGN);
    await id.useBillLayout(app, 'designer', id.DESIGN);
    await app.reload();

    // 1. A bill of series QA_SER > Preview
    await ids.saleBillLines(app, ids.PARTY, [{ item: 'QA_Item_GST12', qty: 1 }], { series: SERIES });
    const s = await ids.selectedFormat(page);
    const sText = await id.previewWith(app, s);
    await app.screenshot('FE_ID_036_series');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    expect(s, `series ${SERIES} prints ${SERIES_FMT}`).toBe(SERIES_FMT);
    expect(sText.replace(/PDF_IMAGES=\d+/g, '').replace(/\s+/g, '').length, 'the series print is not blank').toBeGreaterThan(20);

    // 2. A bill of the default series > Preview
    await ids.saleBillLines(app, ids.PARTY, [{ item: 'QA_Item_GST12', qty: 1 }]);
    const d = await ids.selectedFormat(page);
    await id.previewWith(app, d);
    await app.screenshot('FE_ID_036_default');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    expect(d, 'the default series prints QA_ID_Sale_01').toBe(id.DESIGN);

    // 3. Template -> Design -> Template (Ctrl+F5 each time): the earlier chosen template stays selected
    await id.useBillLayout(app, 'template', TEMPLATE);
    await app.reload();
    await id.useBillLayout(app, 'designer', id.DESIGN);
    await app.reload();
    await id.openInvoiceLayout(app, 'Sale');
    const r = await id.readLayoutRow(page, 'Bill');
    await page.locator(`ngb-modal-window #chk-ismandatory-${r.row}`).last().click();   // back to Invoice Template only
    await app.sleep(2);
    const shown = await id.readLayoutRow(page, 'Bill');
    await page.keyboard.press('F10');
    await app.sleep(4);
    await id.closeLayout(page);
    await app.reload();
    const back = await id.billLayout(app);
    await app.note(`Format Name after Template -> Design -> Template: on the screen "${shown.format}", after save "${back.format}"`);
    expect(back.template || !back.designer, 'Invoice Template is chosen again').toBe(true);
    expect(back.format, 'the earlier chosen template is still selected').toBe(TEMPLATE);
  } finally {
    await id.putBackBillLayout(app);
  }
});
