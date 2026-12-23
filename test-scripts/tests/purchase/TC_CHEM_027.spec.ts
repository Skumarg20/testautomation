// TC_CHEM_027: Expiry date format MM/YYYY: purchase batch window accepts 12/2027 and rejects 13/2027   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it typed the item letter
// by letter and depended on the shared batch QA_B_N27).
// Company: QA Pharma Distribution (sheet); expiry date format MM/YYYY is the default (registry setting 176) and is not
// changed.
// Test data the script makes itself: a NEW supplier (QA_Supp_CHEM_027_<time>, created from 'Select Party'), a fresh
// Party Bill No. (QA-PB-<time>) and a NEW batch name (N027<time>) instead of the fixed QA_B_NEW1, so an existing batch of
// that name can never fill the expiry by itself. QA_BATCH_ITEM is created when missing (testData.ensureItem).
// Grid order (live TC_CHEM_145, 11-Dec-2026): Batch -> Exp. Date (typed as MMYY digits) -> Qty -> Free -> Rate -> Batch
// Details (MRP). So the expiry steps 5-7 come right after the batch; Qty 1, Rate 70 and MRP 100 of step 4 are typed after.
// The expiry box is #txt-expiryDate-0 (lib/purchaseSteps.cellAt note, live 15-Dec).
// QUESTION: the sale batch window showed an expiry as '12-2027' (TC_CHEM_145, live 11-Dec); the sheet expects the purchase
// line to show '12/2027' and that is asserted.
// Destructive: no (the bill is left without saving).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const focusedId = (app: App) => app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');

test('Expiry date format MM/YYYY: purchase batch window accepts 12/2027 and rejects 13/2027',
  { tag: ['@TC_CHEM_027', '@p2', '@purchase', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_027', createsData: false });
  const supplier = os.freshName('QA_Supp_CHEM_027');
  const pb = os.freshName('QA-PB').replace('_', '-');
  const batch = os.freshName('N027').replace('_', '');

  try {
    await app.useCompany('QA Pharma Distribution');
    await td.ensureItem(app, ITEM);

    await test.step('1. Open Purchase > Bill > Create; enter Entry Date; pick supplier QA_Supplier', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, supplier);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    });

    await test.step('2. Type Party Bill No. QA-PB-<date>', async () => {
      await pur.billHeader(app, pb);
    });

    await test.step('3. In Product type QA_BATCH_ITEM and pick it; the batch window opens', async () => {
      await pur.pickItem(app, ITEM);
      await app.assertVisible('#txt-batchLinkID-0', { note: 'Batch cell' });
    });

    await test.step('4. Batch: QA_B_NEW1; MRP: 100; Purchase Rate: 70; Qty: 1', async () => {
      // the batch now; Qty / Rate / MRP are asked after the expiry (see the grid order note at the top)
      await pur.newBatch(app, batch);
    });

    await test.step('5. Expiry: type 13/2027 and press Enter; read the message', async () => {
      await pur.expiry(app, '1327', 'Enter');
      const said = await app.page.locator('ngb-modal-window:visible, .notifier__notification').allInnerTexts().catch(() => [] as string[]);
      await app.note(`Message for 13/2027: ${said.join(' | ').replace(/\s+/g, ' ') || '(none)'}`);
      await app.screenshot('TC_CHEM_027_13_2027');
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Close the message (when shown)' });
      expect(await focusedId(app), '13/2027 is rejected: the cursor stays on Expiry').toMatch(/expiry/i);
      await app.assertNotVisible('#txt-quantity-0:focus', { note: '13/2027 is rejected: the cursor did not move on to Qty' });
    });

    await test.step('6. Expiry: type 12/2027 and press Enter', async () => {
      await app.press('Control+a', { target: '#txt-expiryDate-0', optional: true, note: 'Select the typed expiry' });
      await pur.expiry(app, '1227', 'Enter');
      expect(await focusedId(app), '12/2027 is accepted: the cursor moved on from Expiry').not.toMatch(/expiry/i);
    });

    await test.step('7. Look at the Expiry shown on the batch line', async () => {
      await app.screenshot('TC_CHEM_027_12_2027');
      await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="expiryDate"][contains(normalize-space(.),"12/2027")])[1]', { note: 'Expiry shown as 12/2027' });
      // the rest of step 4: Qty 1, Purchase Rate 70, MRP 100
      await pur.cell(app, 'quantity', 1);
      await pur.cell(app, 'free', 0);
      await pur.cell(app, 'salePurchaseRate', 70);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
      await app.fill('#txtmrp', 100, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'MRP 100' });
    });

    await test.step('8. Press Esc and leave the bill without saving', async () => {
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await os.home(app);
    });
  }
});
