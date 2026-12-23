// TC_CHEM_199: Regression MBC-3312: near-expiry batch picked in POS is not reported as expired   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: item QA_NE_ITEM (created when missing) and, every run, 2 pcs of a batch that expires
// at the end of NEXT month (inside the 90 near-expiry days, not expired), named QA_NE_<MMYY>, bought from QA_Supplier
// (lib/testData buyBatch). The sheet allows picking the item from the item list instead of scanning its barcode.
// Settings: 'POS?' = Yes and 'Near Expired Items on Billing' = Indicate (put back after the test). NOTE: 'POS?' is a
// one-way setting (lib/controlRoom ONE_WAY): when QA Chemist has POS? = No the lib refuses to change it and the test is
// reported as skipped by the lib with that reason (it does not hide a missing screen).
// Data notes: the POS screen (Sale > POS, lib screen key 'sale_pos') was never recorded; its grid is assumed to work
// like the Sale Bill grid (Product cell, Select Item, batch window). TODO live.
// Not destructive: POS is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as id from '../../lib/invoiceDesign';
import * as bs from '../../lib/barcodeSteps';

const CO = 'QA Chemist';
const ITEM = 'QA_NE_ITEM';

/** MMYY of next month (a batch that ends next month is inside 90 days and not expired). */
function nextMonth(): string {
  const d = new Date();
  const n = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return `${String(n.getMonth() + 1).padStart(2, '0')}${String(n.getFullYear()).slice(2)}`;
}

test('Regression MBC-3312: near-expiry batch picked in POS is not reported as expired → QA Chemist, POS? = Yes, Near Expired Items on Billing = Indicate → POS, QA_NE_ITEM, near-expiry batch → warning "Near Expiry => <date>" → item added → no Expired / Batch Expired error',
  { tag: ['@TC_CHEM_199', '@p2', '@sales', '@expiry', '@pos'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_199', createsData: true });
  const mmyy = nextMonth();
  const batch = `QA_NE_${mmyy}`;
  let since = 0;
  let said = '';

  await app.useCompany(CO);
  await app.ensureSetting('POS? = Yes');
  await app.ensureSetting('Near Expired Items on Billing = Indicate');
  await td.ensureItem(app, ITEM);
  await td.buyBatch(app, { item: ITEM, batch, mmyy, qty: 2, supplier: 'QA_Supplier' });
  await os.home(app);

  try {
    await test.step('1. Open the POS billing screen', async () => {
      await app.openScreen('sale_pos', { note: 'Sale > POS' });
      await app.sleep(3);
    });

    await test.step('2. Scan / type the barcode of QA_NE_ITEM (or pick it from the item list)', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
      await app.press('Enter', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Product Enter: Select Item' });
      await app.waitText('Total no of items');
      await app.sleep(1.5);
      await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
      await app.sleep(2);
      await app.press('Enter', { target: 'input#searchItems', note: `Take ${ITEM}` });
      await app.sleep(2);
    });

    await test.step('3. Pick the near-expiry batch if the batch window opens', async () => {
      since = await bs.mark(app);
      const row = `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${batch}"]]`;
      await app.click(`xpath=(${row}//div[@col-id="batchName"])[1]`, { insideModal: true, optional: true, ifText: 'Closing Qty.', note: `Batch ${batch} (exp ${mmyy})` });
      await app.press('Enter', { ifText: 'Closing Qty.', note: 'Take the batch' });
      await app.sleep(2.5);
    });

    await test.step('4. Read the warning popup text', async () => {
      said = await bs.said(app, since);
      await app.note(`POS after the near-expiry batch: ${said || '(nothing shown)'}`);
      await app.screenshot('TC_CHEM_199_warning');
      if (app.failed) return;
      // QUESTION: the exact AlertMsg.NearExbatch text is UNVERIFIED (the case quotes 'Near Expiry => Expired on : => <date>')
      expect(said, "Warning 'Near Expiry => <date>' is shown").toMatch(/Near\s*Expiry\s*=>.*\d/i);
    });

    await test.step('5. Close the warning and look at the grid', async () => {
      await bs.okAlert(app);
      await app.sleep(1.5);
      await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")])[1]`, { note: 'The item is added to the grid' });
      if (app.failed) return;
      const all = `${said} | ${await bs.said(app, since)}`;
      expect(all, "No 'Expired' / 'Batch Expired' error").not.toMatch(/Batch Expired|\bExpired!|is Expired/i);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('6. Close POS without saving', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
      });
    });
  }
});
