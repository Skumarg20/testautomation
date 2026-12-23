// TC_PUR_011: After Entering batch name   (P2; Purchase checklist row 15, PC-015)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is overwritten.
// Selectors: purchase bill steps of lib/purchaseSteps.ts (newPurchaseBill, pickParty, billHeader, pickItem, leaveBill) and
// lib/testData.pickOrCreateSupplier; batch -> expiry (MMYY digits, Enter) -> #txt-quantity-0 from purchase/TC_PUR_013
// (passed 18-Nov-2026, QA GST Chemist).
// Test data the script makes itself: a NEW supplier QA_Supp_PUR011_<time> (created in Select Party) for the sheet's
// QA_Supplier_Reg; QA_Item_GST12 is created by lib/testData.ensureItem when the company does not have it.
// Data notes: company QA Chemist (the YAML's use_company). An Invoice No. QA011_<time> is typed to reach the grid (and to
// check that nothing is saved). The batch name gets a run suffix (QAB011<nnnn>) so it is always a new batch.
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
test('After entering a batch name in a purchase bill → QA Chemist, new supplier, QA_Item_GST12 → new batch + Enter (expiry 12/28 + Enter when asked) → the cursor is in the Qty cell of the same line (txt-quantity-0) and the batch name stays → Esc: nothing saved',
  { tag: ['@TC_PUR_011', '@p2', '@purchase', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_011', createsData: false });
  await app.useCompany(COMPANY);
  const supplier = os.freshName('QA_Supp_PUR011');
  const inv = os.freshName('QA011');
  const batch = `QAB011${String(Date.now()).slice(-4)}`;
  await ensureItem(app, ITEM);

  await test.step('1. Open Purchase > Bill and press + (new bill)', async () => {
    await pur.newPurchaseBill(app);
  });

  await test.step('2. Party: select QA_Supplier_Reg and press Enter; close any pending window with Esc', async () => {
    await pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
  });

  await test.step('3. Item cell: select QA_Item_GST12', async () => {
    await itemCell(app, ITEM);
  });

  await test.step('4. Batch cell: type a new batch name, e.g. QAB011, press Enter', async () => {
    await app.assertVisible('#txt-batchLinkID-0', { note: 'Batch cell' });
    await typeKeys(app, batch, `Batch ${batch}`);
    await app.press('Enter', { note: 'Enter' });
    await app.sleep(1.5);
  });

  await test.step('5. If the Expiry cell takes the cursor, type a future expiry (e.g. 12/28) and press Enter', async () => {
    const id = await focusId(app);
    await app.note(`After the batch the cursor is on #${id}`);
    if (/expiry/i.test(id)) {
      await typeKeys(app, '1228', 'Expiry 12/28');
      await app.press('Enter');
      await app.sleep(1.5);
    }
  });

  await test.step('6. Look at which grid cell holds the cursor', async () => {
    const id = await focusId(app);
    await app.note(`Focused element: #${id}`);
    expect(id, 'after the batch (and expiry) the cursor is in the Qty cell of the same line').toBe('txt-quantity-0');
    const shown = (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID"])[1]').innerText().catch(() => '')).trim();
    expect(shown, 'the batch name typed stays in the Batch cell').toContain(batch);
  });

  await test.step('7. Close the bill with Esc without saving', async () => {
    await pur.leaveBill(app);
    await notSaved(app, inv);
  });
});
