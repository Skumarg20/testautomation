// TC_GRBI_027: Packing column hidden on purchase and sale bills when Control Room Packing = No   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) did not check Packing on the sale bill nor that it is read-only.
// Settings: Control Room 'Packing Required?' (ddl1008) is set with app.setSetting (the Control Room open / search / Esc +
// Save Changes flow of lib/controlRoom); the fixture puts the value found back after the test, pass or fail.
// Purchase flow as TC_GRBI_030 (passed): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual Entry. Sale flow as
// lib/invoiceTemplateSteps.groceryBill (Alt+N, Select Party QA_Party_Debtor, type the item, 'Closing Qty.' lot window).
// Packing column: header text 'Packing', col-id tmp_packing (knowledge/purchase.yaml); grid header check of TC_GRBI_012.
// QUESTION: QA_Item_GST12's packing in the item master is not known; 'filled from the item' is asserted as a non-empty cell.
// Destructive: changes a Control Room setting (put back by the fixture); no bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const PARTY = 'QA_Party_Debtor';
const ITEM = 'QA_Item_GST12';
const PACKING_HEAD = 'xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Packing"]';
const PACKING_CELL = 'xpath=(//div[@row-index="0"]//div[@col-id="tmp_packing"])[1]';

/** Leave the open bill without saving (Esc + Yes), then the dashboard. */
async function closeBill(app: App): Promise<void> {
  for (let i = 0; i < 2; i++) {
    await app.press('Escape', { optional: true, note: 'Esc' });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
    await app.sleep(1.5);
  }
  await os.home(app);
}

async function purchaseBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

async function saleBill(app: App): Promise<void> {
  await os.newSaleBill(app);
  await os.pickParty(app, PARTY);
  await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party ${PARTY}` });
  await app.sleep(2);
}

/** The Packing cell of line 1 shows a value and does not open an editor on double-click. */
async function packingReadOnly(app: App, where: string): Promise<void> {
  const v = await app.readValue(PACKING_CELL, 'packing', { note: `${where}: Packing of line 1` });
  await app.dblclick(PACKING_CELL, { note: `${where}: try to edit Packing` });
  await app.sleep(1);
  const editing = await app.page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    return !!a && a.tagName === 'INPUT' && !!a.closest('[col-id="tmp_packing"]');
  }).catch(() => false);
  if (app.failed) return;
  expect.soft(v.trim(), `${where}: Packing is filled from the item`).not.toBe('');
  expect.soft(editing, `${where}: Packing cannot be edited`).toBe(false);
}

test('Packing column hidden on purchase and sale bills when Control Room Packing = No',
  { tag: ['@TC_GRBI_027', '@p2', '@purchase', '@grocery', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_027', createsData: false });
  await app.useCompany(CO);

  try {
    await test.step("1-3. Settings icon > 'Dashboard Setting' > Configure on the 'Control Room' card; search 'Packing', set 'Packing Required?' = No; Esc > 'Save Changes' > Yes; press Ctrl+F5", async () => {
      await app.setSetting('Packing Required? = No');
      await app.assertSetting('Packing Required? = No');
      await app.reload();
      await os.home(app);
    });

    await test.step("4-5. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await purchaseBill(app);
    });

    await test.step('6. Look at the grid column headers; close with Esc + Yes', async () => {
      await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Qty"]', { note: 'the item grid is shown' });
      await app.assertNotVisible(PACKING_HEAD, { note: 'No: Packing column is not shown on the purchase bill' });
      await closeBill(app);
    });

    await test.step('7. Press Alt+N and look at the sale bill grid; close with Esc + Yes', async () => {
      await saleBill(app);
      await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Qty"]', { note: 'the item grid is shown' });
      await app.assertNotVisible(PACKING_HEAD, { note: 'No: Packing column is not shown on the sale bill' });
      await closeBill(app);
    });

    await test.step("8. Set 'Packing Required?' = Yes again and save (Esc > Yes, Ctrl+F5)", async () => {
      await app.setSetting('Packing Required? = Yes');
      await app.assertSetting('Packing Required? = Yes');
      await app.reload();
      await os.home(app);
    });

    await test.step('9. Open Purchase and Sale bills again, add QA_Item_GST12 and look at Packing', async () => {
      await purchaseBill(app);
      await app.fill('input[id^="txtentryNo"]', os.freshName('QA-G27'), { note: 'Invoice No. (QA-G27 + run time)' });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
      await app.assertVisible(PACKING_HEAD, { note: 'Yes: Packing column is shown on the purchase bill' });
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
      for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
      await app.press('Enter', { note: `Take ${ITEM}` });
      await app.sleep(2);
      await packingReadOnly(app, 'Purchase bill');
      await closeBill(app);

      await saleBill(app);
      await app.assertVisible(PACKING_HEAD, { note: 'Yes: Packing column is shown on the sale bill' });
      for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
      await app.sleep(1.5);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
      await app.press('Enter', { note: `Take ${ITEM}` });
      await app.sleep(2);
      await app.press('Enter', { optional: true, ifText: 'Closing Qty.', note: 'Take the M.R.P lot' });
      await app.sleep(2);
      await packingReadOnly(app, 'Sale bill');
      await closeBill(app);
      if (!app.failed) expect(test.info().errors, 'Yes: Packing is shown, filled from the item, and cannot be edited').toHaveLength(0);
    });
  } finally {
    await app.cleanup(async () => {
      await closeBill(app);   // the fixture puts 'Packing Required?' back to the value found
    });
  }
});
