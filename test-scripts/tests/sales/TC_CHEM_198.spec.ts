// TC_CHEM_198: Regression MBC-5470: batch expiring years ahead is not flagged near-expiry   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used QA Pharma Distribution; the sheet's company is QA Chemist.
// Test data the script makes itself (only when missing, kept as QA data): item QA_LONGEXP_ITEM with batch QA_B2028,
// expiry 02/2028, bought from QA_Supplier (lib/testData ensureItem + buyBatch).
// Settings: Control Room 'Near Expiry Days' = 90 and 'Near Expired Items on Billing' = Indicate (put back after the test).
// Batch picker cells as seen live (sales/TC_CHEM_018, passed): batch name col-id 'batchName', status col-id 'deal'
// ('NE' near expiry, red 'EXP' expired).
// Not destructive: no bill is saved (Esc + Yes).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as id from '../../lib/invoiceDesign';
import * as bs from '../../lib/barcodeSteps';

const CO = 'QA Chemist';
const ITEM = 'QA_LONGEXP_ITEM';
const BATCH = 'QA_B2028';
const ROW = `//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${BATCH}"]]`;

async function ensureBatch(app: App): Promise<void> {
  const created = await td.ensureItem(app, ITEM);
  const stock = created ? 0 : await td.itemStock(app, ITEM);
  if (created || (stock !== null && stock <= 0)) await td.buyBatch(app, { item: ITEM, batch: BATCH, mmyy: '0228', qty: 20, supplier: 'QA_Supplier' });
}

test('Regression MBC-5470: batch expiring years ahead is not flagged near-expiry → QA Chemist, Near Expiry Days 90, Near Expired Items on Billing = Indicate → Sale Bill, QA_LONGEXP_ITEM → batch QA_B2028 (02/2028) not NE / not red EXP → picked with no near-expiry warning → item added',
  { tag: ['@TC_CHEM_198', '@p2', '@sales', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_198', createsData: false });
  let since = 0;

  await app.useCompany(CO);
  await app.ensureSetting('Near Expiry Days = 90');
  await app.ensureSetting('Near Expired Items on Billing = Indicate');
  await ensureBatch(app);

  try {
    await test.step('1. Open Sale > Bill and press F2 (or click Create): a new Sale Bill tab opens with Party Name = Cash Account', async () => {
      await os.home(app);
      await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
      await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
      await app.press('Enter');
      await app.sleep(2);
      await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party Name = Cash Account' });
    });

    await test.step('2. Press Enter to the grid; Product Enter, pick QA_LONGEXP_ITEM', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
      await app.press('Enter', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Product Enter: Select Item' });
      await app.waitText('Total no of items');
      await app.sleep(1.5);
      await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
      await app.sleep(2);
      await app.press('Enter', { target: 'input#searchItems', note: `Take ${ITEM}` });
      await app.waitText('Closing Qty.', { note: 'Batch window' });
      await app.sleep(1.5);
    });

    await test.step('3. Look at the batch window: the colour / tag of batch QA_B2028', async () => {
      await app.assertVisible(`xpath=${ROW}`, { note: `Batch ${BATCH} is listed` });
      await app.screenshot('TC_CHEM_198_batch_window');
      if (app.failed) return;
      const deal = (await app.page.locator(`xpath=(${ROW}//div[@col-id="deal"])[1]`).innerText().catch(() => '')).trim();
      const style = `${await app.page.locator(`xpath=(${ROW}//div[@col-id="batchName"])[1]`).getAttribute('style').catch(() => '')} ${await app.page.locator(`xpath=(${ROW}//div[@col-id="deal"])[1]`).getAttribute('style').catch(() => '')}`;
      await app.note(`Batch ${BATCH}: status "${deal}", style "${style}"`);
      expect(deal, `Batch ${BATCH} is not tagged 'NE'`).not.toBe('NE');
      expect(deal, `Batch ${BATCH} is not tagged 'EXP'`).not.toBe('EXP');
      expect(style, `Batch ${BATCH} is not red`).not.toMatch(/color:\s*red/i);
    });

    await test.step('4. Pick QA_B2028 and press Enter', async () => {
      since = await bs.mark(app);
      await app.click(`xpath=(${ROW}//div[@col-id="batchName"])[1]`, { insideModal: true, note: `Batch ${BATCH}` });
      await app.press('Enter', { note: 'Take the batch' });
      await app.sleep(2.5);
    });

    await test.step('5. Watch for a warning popup', async () => {
      await app.screenshot('TC_CHEM_198_after_pick');
      if (app.failed) return;
      const said = await bs.said(app, since);
      await app.note(`After picking ${BATCH}: ${said || '(nothing shown)'}`);
      expect(said, 'No near-expiry warning appears when it is picked').not.toMatch(/near\s*expir|expired/i);
      expect(await app.page.locator(`xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID"][contains(.,"${BATCH}")])[1]`).count(),
        `Item is added normally: line 1 has batch ${BATCH}`).toBeGreaterThan(0);
      expect(await app.page.locator(`xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")])[1]`).count(),
        `Item is added normally: line 1 is ${ITEM}`).toBeGreaterThan(0);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('6. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
      });
    });
  }
});
