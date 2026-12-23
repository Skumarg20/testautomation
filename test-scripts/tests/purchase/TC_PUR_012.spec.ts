// TC_PUR_012: After Discount   (P2; Purchase checklist row 33, PC-033)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is overwritten.
// Selectors: purchase bill steps of lib/purchaseSteps.ts (newPurchaseBill, billHeader, pickItem, newBatch, expiry, cell,
// leaveBill) as in lib/testData.buyBatch (live 15-Dec-2026, QA Chemist); 'Batch Details' #txtmrp / #txtratea (buyBatch;
// code transactioninbatch.component.ts :154 / :194). The Rate B..H boxes and the margin table are found by their text
// (no live ids yet).
// Test data the script makes itself: a NEW supplier QA_Supp_PUR012_<time> (the sheet's QA_Supplier_Reg); a new batch
// QAB012<nnnn> (the sheet's QAB012 made unique, so the Batch Details window is for a new batch).
// Data notes: company QA GST Chemist (the YAML's use_company; the sheet names QA Chemist, both have batch and expiry).
// QUESTION: expected 3 (rate checks such as 'Rate A should be less than or equal to M.R.P.') only applies when Control
// Room field 4163 enforces them; the sheet has no step that types a rate, so it is not asserted.
// Not destructive: the bill is closed with Esc, unsaved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, itemStock, pickOrCreateSupplier } from '../../lib/testData';
const COMPANY = 'QA GST Chemist';
const ITEM = 'QA_Item_GST12';
const BATCH_WIN = 'xpath=(//ngb-modal-window[contains(.,"Batch Details")])[last()]';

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
test("After Discount → QA GST Chemist, new supplier → QA_Item_GST12, new batch, exp 12/28, qty 10, free 0, rate 100, discounts 0 → the 'Batch Details' window opens with M.R.P., Rate A to Rate H and a margin table ending in 'New' → Esc: nothing saved",
  { tag: ['@TC_PUR_012', '@p2', '@purchase', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_012', createsData: false });
  await app.useCompany(COMPANY);
  const supplier = os.freshName('QA_Supp_PUR012');
  const inv = os.freshName('QA012');
  const batch = `QAB012${String(Date.now()).slice(-4)}`;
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

  await test.step('4. Batch: type a new batch name, e.g. QAB012, press Enter', async () => {
    await pur.newBatch(app, batch);
  });

  await test.step('5. Expiry: type 12/28, press Enter', async () => {
    await pur.expiry(app, '1228', 'Enter');
  });

  await test.step('6. Qty: 10, Enter; Free: 0, Enter; Rate: 100, Enter', async () => {
    await pur.cell(app, 'quantity', 10);
    await pur.cell(app, 'free', 0);
    await pur.cell(app, 'salePurchaseRate', 100);
    await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    expect(await app.page.getByText('Batch Details').first().isVisible().catch(() => false), "the 'Batch Details' window is not open before the discount cells").toBe(false);
  });

  await test.step('7. Discount cell(s) (when shown): type 0 and press Enter on each', async () => {
    for (let d = 1; d <= 3; d++) {
      await app.fill(`#txt-discount${d}-0`, '0', { optional: true, unlessText: 'Batch Details', note: `Discount ${d}: 0` });
      await app.press('Enter', { target: `#txt-discount${d}-0`, optional: true, unlessText: 'Batch Details', note: `Discount ${d}: Enter` });
      await app.sleep(1);
    }
  });

  await test.step('8. Look at the screen', async () => {
    // expected 1: after Enter on the last discount cell the 'Batch Details' window opens
    await app.waitText('Batch Details');
    await app.sleep(1.5);
    await app.screenshot('TC_PUR_012_batch_details');
    // expected 2: M.R.P., sale rates Rate A to Rate H, and a margin table whose last row is 'New'
    await app.assertVisible(`${BATCH_WIN}//input[@id="txtmrp"]`, { note: 'M.R.P. box (txtmrp)' });
    await app.assertVisible(`${BATCH_WIN}//input[@id="txtratea"]`, { note: 'Rate A box (txtratea)' });
    const text = (await app.page.locator(BATCH_WIN).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    await app.note(`Batch Details: ${text.slice(0, 400)}`);
    for (const r of 'ABCDEFGH') expect(text, `the window shows sale rate 'Rate ${r}'`).toMatch(new RegExp(`Rate\\s*-?\\s*${r}\\b`, 'i'));
    const lastRow = await app.page.locator(`${BATCH_WIN}//div[@role="row"][@row-index]`).last().innerText().catch(() => '');
    await app.note(`Margin table, last row: ${lastRow.replace(/\s+/g, ' ')}`);
    expect(lastRow, "the margin table's last row is 'New' (the new batch)").toMatch(/\bNew\b/);
  });

  await test.step('9. Press Esc to close the window, then Esc to close the bill without saving', async () => {
    await app.press('Escape', { note: "Esc: close the 'Batch Details' window" });
    await app.sleep(1.5);
    await pur.leaveBill(app);
    await notSaved(app, inv);
  });
});
