// TC_CPUR_043: 'Billing rate greater then M.R.P on purchase' = No refuses an MRP below Rate B / Rate C   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"), but the case needs the
// 'Batch Details' window of a NEW batch; the batch flow of a purchase line was verified live in QA GST Pharma
// Distribution (TC_CPUR_037, passed: batch, expiry MMYY, Qty, Free, Rate, Batch Details), so that company is used.
// Test data the script makes itself: a fresh batch per run (B43<time>) and a fresh Invoice No. (P043-<time>); supplier
// QA_Supplier_Reg / item QA_Item_GST12 created when missing (testData). Nothing is saved.
// Setting: Control Room 'Billing rate greater then M.R.P on purchase' (4163) = No for steps 1-9, Yes for the sheet's third
// expected result; the fixture puts it back.
// QUESTION: expected 3 ("With the setting Yes the lower MRP is accepted") has no sheet step; it is checked in an added
// step after step 9 (same line, setting Yes).
// Screen facts NOT recorded live (TODO live): the Rate B box of the Batch Details window (input id starting 'txtrateb';
// Rate A is #txtratea, M.R.P. #txtmrp - lib/testData.buyBatch).
// Destructive: no data saved; one Control Room setting changed and put back by the fixture.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA GST Pharma Distribution';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const SETTING = 'Billing rate greater then M.R.P on purchase';
const RATE_B = 'input[id^="txtrateb" i]';
const MRP_ERROR = /M\.?R\.?P\.? should be greater than or equal to Rate [BC]\.?/i;

/** Body text plus the toasts seen since `toasts` was armed. */
async function shown(app: App, toasts: () => Promise<string>): Promise<string> {
  return `${await app.page.locator('body').innerText().catch(() => '')} ${await toasts()}`;
}

/** New bill line 1: item, new batch `batch`, expiry 12/28, Qty 10, Free 0, Rate 100 (Enter): the 'Batch Details' window opens. */
async function batchLine(app: App, batch: string): Promise<void> {
  await pur.pickItemAt(app, 0, ITEM);
  await pur.newBatch(app, batch);
  await pur.expiry(app, '1228', 'Enter');
  await pur.cell(app, 'quantity', 10);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', 100);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, unlessText: 'Batch Details', note: 'Disc: Enter' });
  await app.waitText('Batch Details');
  await app.sleep(1);
}

async function rateBAndMrp(app: App, rateB: number, mrp: number): Promise<void> {
  await app.press('Control+a', { target: RATE_B });
  await app.fill(RATE_B, rateB, { insideModal: true, note: `Rate B ${rateB}` });
  await app.press('Control+a', { target: '#txtmrp' });
  await app.fill('#txtmrp', mrp, { insideModal: true, note: `M.R.P. ${mrp}` });
  await app.press('Enter', { target: '#txtmrp' });
  await app.sleep(2);
}

/** Enter through the rest of the Batch Details window until it closes (at most 6). */
async function finishBatch(app: App): Promise<void> {
  for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter' });
  await app.sleep(1.5);
}

test("'Billing rate greater then M.R.P on purchase' = No refuses an MRP below Rate B / Rate C",
  { tag: ['@TC_CPUR_043', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_043', createsData: false });
  const batch = os.freshName('B43').replace('_', '');
  const batch2 = `${batch}Y`;
  const inv = os.freshName('P043').replace('_', '-');

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(COMPANY);   // see the company note at the top
      await td.ensureItem(app, ITEM);
      await app.setSetting(`${SETTING} = No`);
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('4. Invoice No.: type QA-CPUR-043 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5. Line 1: QA_Item_GST12, new batch QAB043, Qty 10, Rate 100 (Enter): the 'Batch Details' window opens", async () => {
      await batchLine(app, batch);
    });

    const toasts = os.watchToasts(app);
    await test.step('6. Type Rate B 120, then M.R.P. 100, press Enter', async () => {
      await rateBAndMrp(app, 120, 100);
    });

    await test.step('7. Read the field error', async () => {
      await app.screenshot('TC_CPUR_043_error');
      expect(await shown(app, toasts), "Error 'M.R.P should be greater than or equal to Rate B.' (or '... Rate C.')").toMatch(MRP_ERROR);
      await app.assertVisible('#txtmrp', { note: 'The Batch Details window does not accept the row (still open)' });
    });

    await test.step('8. Change Rate B to 90 and press Enter', async () => {
      await app.press('Control+a', { target: RATE_B });
      await app.fill(RATE_B, 90, { insideModal: true, note: 'Rate B 90' });
      await app.press('Enter', { target: RATE_B });
      await app.sleep(1.5);
      await finishBatch(app);
      await app.screenshot('TC_CPUR_043_accepted');
      await app.assertNotVisible('#txtmrp', { note: 'With Rate B 90 the row is accepted (the Batch Details window closed)' });
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[contains(.,"${batch}")]`, { note: `Line 1 holds batch ${batch}` });
    });

    await test.step('9. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await pur.leaveBill(app);
    });

    await test.step('9b. (Expected 3, no sheet step: see the QUESTION) With the setting Yes, the same line with Rate B 120 and M.R.P. 100', async () => {
      await app.setSetting(`${SETTING} = Yes`);
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, `${inv}Y`.slice(0, 16));
      await batchLine(app, batch2);
      const t2 = os.watchToasts(app);
      await rateBAndMrp(app, 120, 100);
      expect(await shown(app, t2), 'With the setting Yes no M.R.P error comes').not.toMatch(MRP_ERROR);
      await finishBatch(app);
      await app.assertNotVisible('#txtmrp', { note: 'With the setting Yes the lower MRP is accepted' });
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
    });
  }
});
