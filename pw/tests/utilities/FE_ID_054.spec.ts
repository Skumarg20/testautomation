// FE_ID_054: Print preview of an existing sale bill using the custom design shows the edited field   (P1, Integration)
// Expected: the preview shows title 'QA Tax Invoice' and no HSN/SAC column; values come from the bill (the saved
//           customtemplate with @@...@@ tokens is filled server-side).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist. Preconditions: Invoice Format = Invoice Template (Manage Invoice Layout > Sale > Bill = Invoice
// Template / QA_ID_FullPage_Copy2, put back); custom design QA_ID_FullPage_Copy2 with title 'QA Tax Invoice' and HSN/SAC
// hidden (FE_ID_016/017; checked here, not made); a saved sale bill (the newest of the Sale Bill list).
// 'Values come from the bill': the bill number prints and no '@@' token is left in the print.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_FullPage_Copy2';

test('Preview a saved bill with the custom design → Bill layout = Invoice Template QA_ID_FullPage_Copy2 → Sale Bill list → the bill → Print → Select Format QA_ID_FullPage_Copy2 → Preview → title QA Tax Invoice, no HSN/SAC column, bill values filled',
  { tag: ['@FE_ID_054', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_054', createsData: false });
  const page = app.page;
  await id.enterCompany(app);
  try {
    // preconditions
    await id.openSaleBillTemplates(app);
    expect(await id.customNames(page), `precondition: ${NAME} exists (FE_ID_016/017)`).toEqual(expect.arrayContaining([expect.stringMatching(new RegExp(`^${NAME}$`, 'i'))]));
    await id.useBillLayout(app, 'template', NAME);

    // 1. Sale Bill list > the bill > Print > Select Format = QA_ID_FullPage_Copy2 > Preview (not sent)
    const p = await ids.printFromSaleList(app);
    expect(p.formats, 'the custom design is offered').toContain(NAME);
    const text = await ids.previewOpen(app, NAME);
    await app.screenshot('FE_ID_054');
    await id.closePrint(app);
    const flat = text.replace(/\s+/g, ' ');
    expect(flat, "title 'QA Tax Invoice'").toMatch(/QA Tax Invoice/i);
    expect(flat, 'no HSN/SAC column').not.toMatch(/HSN|SAC/i);
    expect(flat, 'the bill number is filled in').toContain(p.billNo);
    expect(flat, 'no unfilled @@ tokens').not.toContain('@@');
  } finally {
    await id.putBackBillLayout(app);
  }
});
