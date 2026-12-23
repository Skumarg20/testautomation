// TC_CHEM_149: Purchase with an already expired batch shows a warning   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it used QA_Item_GST12).
// Companies: QA Chemist, repeated in QA Pharma Distribution (sheet precondition 1): one test per company.
// Setting: Control Room 'Near Expired Items on Billing' = Indicate, later Ban; the fixture puts the old value back.
// Test data the script makes itself: a NEW supplier (QA_Supp_CHEM_149_<time>, in place of QA_Supplier_Reg), fresh
// Invoice Nos. and NEW batch names (in place of QA_B_EXP, whose real expiry would decide the case). Exp Date = last month
// = 11/2026 (today 16-Dec-2026). QA_BATCH_ITEM is created when missing.
// Grid order (live TC_CHEM_145): Batch -> Exp. Date -> Qty -> Free -> Rate -> Batch Details (MRP), so the expiry check
// comes on Enter in Exp. Date; Pur. Rate 80 and MRP 120 are typed after it when the row goes on.
// KB: 09-inventory-barcode-batch-serial.md 2.4 (purchase side: value 1 shows a confirmation, otherwise bans).
// Destructive: no (nothing is saved; checked in the Purchase Bill List).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_BATCH_ITEM';
const SETTING = 'Near Expired Items on Billing';
const CONFIRM_WINDOW = 'xpath=//ngb-modal-window[contains(translate(.,"EXPIRED","expired"),"expir")]';
const lineBatch = (b: string) => `xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"${b}")])[1]`;
const focusedId = (app: App) => app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');

/** Steps 1-3: Purchase > Bill > Create, the supplier, QA_BATCH_ITEM, new batch `batch` with Exp Date last month, Enter. */
async function expiredLine(app: App, supplier: string, inv: string, batch: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  await pur.pickItem(app, ITEM);
  await pur.newBatch(app, batch);
  await pur.expiry(app, '1126', 'Enter');
  await app.sleep(1.5);
}

for (const company of ['QA Chemist', 'QA Pharma Distribution']) test(`Purchase with an already expired batch shows a warning (${company})`,
  { tag: ['@TC_CHEM_149', '@p2', '@purchase', '@expiry'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_149', createsData: false });
  const supplier = os.freshName('QA_Supp_CHEM_149');
  const invI = os.freshName('P149I').replace('_', '-');
  const invB = os.freshName('P149B').replace('_', '-');
  const batchI = os.freshName('E149').replace('_', '');
  const batchB = os.freshName('F149').replace('_', '');

  try {
    await app.useCompany(company);
    await app.ensureSetting(`${SETTING} = Indicate`);
    await td.ensureItem(app, ITEM);

    await test.step('1-2. Open Purchase > Bill > Create (Alt+N), pick QA_Supplier_Reg; add QA_BATCH_ITEM; batch window: Batch QA_B_EXP, Exp Date = last month, Pur. Rate 80, MRP 120', async () => {
      await expiredLine(app, supplier, invI, batchI);
    });

    await test.step('3. Press Enter and read the confirmation', async () => {
      await app.screenshot('TC_CHEM_149_indicate');
      await app.assertVisible(CONFIRM_WINDOW, { note: 'Indicate: a confirmation about the expired batch is shown' });
      const said = await app.page.locator(CONFIRM_WINDOW).first().innerText().catch(() => '');
      await app.note(`Confirmation: ${said.replace(/\s+/g, ' ')}`);
    });

    await test.step('4. Answer Yes and check the row is added; Esc without saving', async () => {
      await app.click('xpath=//ngb-modal-window//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: 'Yes' });
      await app.sleep(2);
      expect(await focusedId(app), 'Yes continues: the cursor left Exp. Date').not.toMatch(/expiry/i);
      await pur.cell(app, 'quantity', 1);
      await pur.cell(app, 'free', 0);
      await pur.cell(app, 'salePurchaseRate', 80);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
      await app.fill('#txtmrp', 120, { optional: true, ifText: 'Batch Details', insideModal: true, note: 'MRP 120' });
      for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Enter: close the batch window' });
      await app.assertVisible(lineBatch(batchI), { note: 'Indicate: the row with the expired batch is added' });
      await pur.leaveBill(app);
    });

    await test.step('5. Set the setting to Ban and repeat steps 1-3', async () => {
      await app.setSetting(`${SETTING} = Ban`);
      await expiredLine(app, supplier, invB, batchB);
      await app.screenshot('TC_CHEM_149_ban');
      // Ban: the row is refused - a message may be shown and OK'd, the cursor does not go on to Qty
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'OK on the message (when shown)' });
      await app.sleep(1.5);
      await app.assertNotVisible('#txt-quantity-0:focus', { note: 'Ban: the row does not go on to Qty' });
      expect(await focusedId(app), 'Ban: the row is refused (cursor kept in the batch / expiry cell)').toMatch(/expiry|batch/i);
      await pur.leaveBill(app);
      // Expected 3: nothing is saved
      await pur.purchaseBillList(app);
      for (const inv of [invI, invB]) {
        await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
        await app.sleep(2.5);
        await app.assertNotVisible(pur.billRow(inv), { note: `Bill ${inv} is not saved` });
      }
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await os.home(app);
    });
  }
});
