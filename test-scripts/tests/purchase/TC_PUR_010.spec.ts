// TC_PUR_010: After selecting Item   (P2; Purchase checklist row 14, PC-014)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is overwritten.
// Selectors: purchase bill steps of lib/purchaseSteps.ts (newPurchaseBill, pickParty, billHeader, pickItem, leaveBill) and
// lib/testData.pickOrCreateSupplier; the batch cell #txt-batchLinkID-0 right after the item from purchase/TC_PUR_013
// (passed 18-Nov-2026, QA GST Chemist: item -> batch -> expiry -> qty).
// Test data the script makes itself: a NEW supplier QA_Supp_PUR010_<time> (created in Select Party) for the sheet's
// QA_Supplier_Reg; QA_Item_GST12 is created by lib/testData.ensureItem when the company does not have it.
// Data notes: company QA Chemist (the YAML's use_company). An Invoice No. QA010_<time> is typed to reach the grid (and to
// check that nothing is saved). The batch name gets a run suffix (QAB010<nnnn>) so it is always a new batch.
// Not destructive: the bill is closed with Esc, unsaved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, itemStock, pickOrCreateSupplier } from '../../lib/testData';
const COMPANY = 'QA Chemist';
const ITEM = 'QA_Item_GST12';

// ---------------------------------------------------------------- local steps (lib/purchaseSteps, purchase/TC_PUR_013 passed 18-Nov-2026)

/** id of the focused element ('' when none). */
const focusId = (app: App) => app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');

/** Sheet steps 1-2: Purchase > Bill, Create/F2 ('Select Party'); the supplier (created when missing); Invoice No. `inv`
 *  (needed to reach the grid, and to prove later that nothing was saved), Invoice Date; a pending window closed (Esc). */
async function startBill(app: App, supplier: string, inv: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
}

/** Item cell of row 1: Enter / Space opens 'Select Item'; `item` is taken. */
async function itemCell(app: App, item: string): Promise<void> {
  await app.press('Enter', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Item cell: Enter' });
  await app.sleep(1.5);
  await pur.pickItem(app, item);
}

/** Type `text` key by key into the focused cell (as a user does). */
async function typeKeys(app: App, text: string, note: string): Promise<void> {
  for (const ch of text) await app.press(ch, { note });
}

/** The bill `inv` is not in the Purchase Bill List (nothing saved). */
async function notSaved(app: App, inv: string): Promise<void> {
  await pur.purchaseBillList(app);
  await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { optional: true, note: `Search ${inv}` });
  await app.sleep(2.5);
  expect(await app.page.locator(pur.billRow(inv)).count(), `nothing is saved: bill ${inv} is not in the list`).toBe(0);
  await pur.home(app);
}
test('After selecting an item in a purchase bill → QA Chemist, new supplier → Item cell: QA_Item_GST12 → the cursor moves to the Batch cell of the same line → a batch name can be typed there → Esc: nothing saved',
  { tag: ['@TC_PUR_010', '@p2', '@purchase', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_010', createsData: false });
  await app.useCompany(COMPANY);
  const supplier = os.freshName('QA_Supp_PUR010');
  const inv = os.freshName('QA010');
  const batch = `QAB010${String(Date.now()).slice(-4)}`;
  await ensureItem(app, ITEM);

  await test.step('1. Open Purchase > Bill and press + (new bill)', async () => {
    await pur.newPurchaseBill(app);
  });

  await test.step('2. Party: select QA_Supplier_Reg and press Enter; close any pending order/challan window with Esc', async () => {
    await pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
  });

  await test.step('3. On the Item cell of row 1 press Enter, search QA_Item_GST12 in the item window and select it', async () => {
    await itemCell(app, ITEM);
  });

  await test.step('4. Look at which grid cell holds the cursor', async () => {
    await app.sleep(1);
    const id = await focusId(app);
    await app.note(`Focused element: #${id}`);
    expect(id, 'after the item is selected the cursor is in the Batch cell of the same line (batch input open)').toBe('txt-batchLinkID-0');
  });

  await test.step('5. Type a batch name, e.g. QAB010', async () => {
    await typeKeys(app, batch, `Batch ${batch}`);
    await app.assertValue('#txt-batchLinkID-0', batch, { note: 'the batch name can be typed in the Batch cell' });
  });

  await test.step('6. Close the bill with Esc without saving', async () => {
    await pur.leaveBill(app);
    await notSaved(app, inv);
  });
});
