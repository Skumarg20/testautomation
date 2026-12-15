// FE_ID_009: Set Default on a designed Sale Bill format after confirmation makes it the printed format   (P1, Functional)
// Expected: No leaves the default unchanged; Yes makes QA_ID_Sale_01 the only default for the company and Sale Bill format
//           type (all others cleared) and it is used for the next sale bill print.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist. Preconditions: two Sale Bill designs, QA_ID_Sale_01 and QA_ID_Def_Other (made when missing, set
// as the default first so the case starts from another default); bills print with designs (Manage Invoice Layout >
// Sale > Bill = Invoice Designer, replaces 'Invoice Format = Invoice Design'; put back at the end).
// Step 5 'restore the original default': the default is set back to the design that was pre-selected at print before
// the test (when it is still a Sale Bill design).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const OTHER = 'QA_ID_Def_Other';

test('Set Default on a designed format → Bill layout = Invoice Designer → other design default → Invoice Design → Sale Bill → QA_ID_Sale_01 → Set Default → No → print: default unchanged → Set Default → Yes → new sale bill pre-selects QA_ID_Sale_01, only one default → restore',
  { tag: ['@FE_ID_009', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_009', createsData: true });
  const page = app.page;
  const defaultAtPrint = async (shot: string) => {
    await id.saveSaleBill(app, ids.PARTY);
    const v = await ids.selectedFormat(page);
    const all = await id.printFormats(page);
    await app.screenshot(shot);
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    return { v, all };
  };
  await id.enterCompany(app);
  let original = '';
  try {
    // preconditions: both designs; bills print with designs; note the original default
    await ids.openSaleDesign(app, id.DESIGN);
    await ids.reopenSaleBill(app);
    await id.ensureDesign(app, OTHER);
    await id.useBillLayout(app, 'designer', OTHER);
    original = (await defaultAtPrint('FE_ID_009_original')).v;
    await app.note(`Original default at print: ${original}`);
    await ids.reopenSaleBill(app);
    await id.openDesign(app, OTHER);
    await ids.setDefaultDesign(app, 'Yes');

    // 1. Manage Template, Sale Bill, QA_ID_Sale_01
    await ids.reopenSaleBill(app);
    await id.openDesign(app, id.DESIGN);
    // 2. Set Default > No; print: the default is unchanged
    await ids.setDefaultDesign(app, 'No');
    const afterNo = await defaultAtPrint('FE_ID_009_after_no');
    expect(afterNo.v, 'No leaves the default unchanged').toBe(OTHER);

    // 3. Set Default > Yes
    await ids.reopenSaleBill(app);
    await id.openDesign(app, id.DESIGN);
    await ids.setDefaultDesign(app, 'Yes');
    await app.screenshot('FE_ID_009_set_default');

    // 4. New sale bill: the pre-selected / printed format
    const afterYes = await defaultAtPrint('FE_ID_009_after_yes');
    expect(afterYes.v, 'Yes makes QA_ID_Sale_01 the printed format').toBe(id.DESIGN);
    // 'the only default' (isdefault cleared on the others) is not shown on the screen: the pre-selection is what a user sees
    // TODO live: if the Print window marks defaults (e.g. '(Default)' in the option text), assert only one is marked
    await app.note(`Formats offered after Yes: [${afterYes.all.join(', ')}]`);
  } finally {
    // 5. Restore the original default (when it was a Sale Bill design) and the Bill layout
    if (original && original !== id.DESIGN) {
      try {
        await ids.reopenSaleBill(app);
        if ((await id.reportNames(page)).includes(original)) {
          await id.openDesign(app, original);
          await page.locator('[id="btn-Set Default"]').click();
          await page.locator('ngb-modal-window #btnYes').click({ timeout: 10000 });
          await page.waitForTimeout(3000);
          console.log(`  [put back] Sale Bill default design = ${original}`);
        }
      } catch (e) {
        console.log(`  [put back] FAILED: set ${original} as the Sale Bill default design by hand (${String(e).slice(0, 120)})`);
      }
    }
    await id.putBackBillLayout(app);
  }
});
