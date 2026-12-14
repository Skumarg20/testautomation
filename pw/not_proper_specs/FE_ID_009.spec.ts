// FE_ID_009: Set Default on a designed Sale Bill format after confirmation makes it the printed format
// Source: Downloads/invoice_design_2_reviewed.xlsx - reviewer: "Not proper - we have now invoice layout option": printing
//   with designs needs Control Room > Manage Invoice Layout > Sale > Bill = Invoice Designer (the old 'Invoice Format =
//   Invoice Design' is gone); the Set Default steps of Manage Template are kept.
// Module: utilities (Invoice Designer)   Priority: p1   Type: Functional
// Preconditions: two designs for Sale Bill: QA_ID_Sale_01 and another (Report 1); Bill prints with designs
// Expected: No leaves the default unchanged; Yes makes QA_ID_Sale_01 the default and it is used for the next sale bill print.
//           Put back: the Bill row as it was.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const OTHER = 'Report 1';

test('Set Default on a designed format → Manage Invoice Layout Bill = Invoice Designer Report 1 → Invoice Design → Sale Bill → QA_ID_Sale_01 → Set Default → No → print still Report 1 → Set Default → Yes → new sale bill prints QA_ID_Sale_01 → put back',
  { tag: ['@FE_ID_009', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_009', createsData: true });
  const page = app.page;
  const defaultAtPrint = async () => {
    await id.saveSaleBill(app, 'QA_Party_Debtor');
    await id.printFormats(page);
    const v = await page.locator('ngb-modal-window select#format').evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text.trim());
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    return v;
  };
  await id.enterCompany(app);
  try {
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.ensureDesign(app, id.DESIGN);
    expect(await id.reportNames(page), `precondition: a second design ${OTHER}`).toContain(OTHER);
    // precondition: bills print with designs; the current default is the other design
    await id.useBillLayout(app, 'designer', OTHER);
    const before = await defaultAtPrint();
    await app.note(`Default at print before: ${before}`);

    // 1. Invoice Design > Sale Bill > QA_ID_Sale_01
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.openDesign(app, id.DESIGN);

    // 2. Set Default > No; print: default unchanged
    await page.locator('[id="btn-Set Default"]').click();
    await app.waitText('Are you sure you want to set this as a default template?');
    await app.click('#btnNo', { insideModal: true });
    await app.sleep(2);
    expect(await defaultAtPrint(), 'No leaves the default unchanged').toBe(before);

    // 3. Set Default > Yes
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.openDesign(app, id.DESIGN);
    await page.locator('[id="btn-Set Default"]').click();
    await app.waitText('Are you sure you want to set this as a default template?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.screenshot('FE_ID_009_set_default');
    const layout = await id.billLayout(app);
    await app.note(`Manage Invoice Layout after Set Default: ${JSON.stringify(layout)}`);

    // 4. New sale bill: the pre-selected format
    const after = await defaultAtPrint();
    await app.note(`Default at print after Yes: ${after}`);
    expect(after, 'Yes makes QA_ID_Sale_01 the printed format').toBe(id.DESIGN);
  } finally {
    // 5. Restore
    await id.putBackBillLayout(app);
  }
});
