// TC_PUR_003: If Item selected from Order,Challan Window then pertucular Item loaded in transaction grid   (P2; Purchase checklist row 9, PC-009)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Selectors: Purchase > Challan create, the pending window (rows with col-id entryNo, Space, Save) and 'Pending Challan
// Item' Save from purchase/TC_CPUR_007 and TC_CPUR_100 (the order twin, live TC_PUR_001); bill steps of lib/purchaseSteps.
// Settings: 'Purchase Challan' = Yes and 'Load Pending Challan' = Selection (Control Room; the fixture puts them back).
// Test data the script makes itself: a NEW supplier QA_Supp_PUR003_<time> (the sheet's QA_Supplier_Reg) and one pending
// Purchase Challan of it: QA_Item_GST12 qty 100 rate 50 (its number read from the form, or QAPC<time> typed when empty).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet allows any trade). The general trade has no batch
// column, so the batch part of expected 1 is not checked; item, quantity 100 and rate 50 are.
// QUESTION: the sheet's own refs mark 'the user can not add more items to a bill loaded from a challan' as UNVERIFIED;
// it is asserted as written (no 'Select Item' list and no second item line).
// QUESTION: the quantity warning (expected 3) has no sheet step of its own; it is checked in step 6 by raising the
// loaded quantity to 101.
// Destructive: saves a purchase challan (deleted at the end); the bill is closed unsaved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, itemStock, pickOrCreateSupplier } from '../../lib/testData';
const ITEM = 'QA_Item_GST12';
const QTY = 100;
const RATE = 50;
const PENDING = 'xpath=(//ngb-modal-window[contains(.,"Pending") and not(contains(.,"Pending Challan Item"))])[last()]';
const CHALLAN_ITEM = 'xpath=(//ngb-modal-window[contains(.,"Pending Challan Item")])[last()]';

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
/** Purchase > Challan list. */
async function challanList(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'Challan');
  await app.waitText('Purchase Challan List');
  await app.sleep(2);
}

/** Purchase > Challan > Create: `supplier`, line 1 ITEM QTY x RATE, saved. Returns the challan number. */
async function pendingChallan(app: App, supplier: string): Promise<string> {
  await challanList(app);
  await app.press('F2', { note: 'Create a Purchase Challan' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await pur.pickParty(app, supplier);
  await pur.closePendingWindow(app);
  let no = (await app.page.locator('[formcontrolname="entryNo"]').first().inputValue().catch(() => '')).trim();
  if (!no) {
    no = os.freshName('QAPC').replace('_', '');
    await app.fill('[formcontrolname="entryNo"]', no, { note: `Challan No. ${no}` });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('Enter', { optional: true, note: 'Date: today' });
  }
  await app.note(`TEST DATA: Purchase Challan No. ${no}`);
  await pur.pickItemAt(app, 0, ITEM);
  await pur.cellAt(app, 0, 'quantity', QTY);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await pur.cellAt(app, 0, 'salePurchaseRate', RATE);
  await app.click('#dontStore', { optional: true, insideModal: true });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  const toasts = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  for (let t = 0; t < 20 && !/saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), `TEST DATA: the pending Purchase Challan ${no} is saved`).toMatch(/saved successfully/i);
  await pur.leaveBill(app);
  return no;
}

test('If Item selected from Order,Challan Window then pertucular Item loaded in transaction grid → new supplier with a pending challan (QA_Item_GST12 100 x 50) → Purchase > Bill (+) → tick the challan, F10, Pending Challan Item F10 → item, qty 100, rate 50 loaded → no new item line can be filled → qty above 100 refused and put back → Esc: nothing saved',
  { tag: ['@TC_PUR_003', '@p2', '@purchase', '@challan'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_003', createsData: true });
  const supplier = os.freshName('QA_Supp_PUR003');
  const inv = os.freshName('QA003');

  // preconditions: settings, the supplier and its pending challan
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Purchase Challan = Yes');
  await app.ensureSetting('Load Pending Challan = Selection');
  await ensureItem(app, ITEM);
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, supplier);
  await pur.leaveBill(app);
  const challanNo = await pendingChallan(app, supplier);

  await test.step('1. Open Purchase > Bill and press + (new bill)', async () => {
    await pur.newPurchaseBill(app);
  });

  await test.step('2. In Party, select QA_Supplier_Reg and press Enter', async () => {
    await pur.pickParty(app, supplier);
    await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    // the Invoice No. is needed to reach the pending window and to prove later that nothing was saved
    await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('Enter', { unlessText: 'Pending', note: 'Invoice Date: today' });
    await app.sleep(2.5);
  });

  await test.step("3. The 'Pending Challans' (or 'Pending Orders') window opens: type the challan/order number in the search box", async () => {
    await app.waitText('Pending', { note: 'The pending window opens' });
    await app.assertVisible(PENDING, { note: "'Pending Challans' window" });
    await app.fill(`${PENDING}//input[@id="SearchBox" or contains(@placeholder,"Search")]`, challanNo, { insideModal: true, note: `Search ${challanNo}` });
    await app.sleep(2);
  });

  await test.step('4. Tick the row of that challan/order and press F10 (Save)', async () => {
    await app.click(`${PENDING}//div[@role="row"][contains(.,"${challanNo}")]//div[@col-id="entryNo"]`, { insideModal: true, note: `Challan ${challanNo}` });
    await app.press('Space', { note: 'Tick the challan' });
    await app.sleep(1);
    await app.press('F10', { note: 'Save' });
    await app.waitText('Pending Challan Item');
    await app.sleep(1.5);
  });

  await test.step("5. In the 'Pending Challan Item' window that opens, keep QA_Item_GST12 ticked and press F10 (Save)", async () => {
    await app.assertVisible(`${CHALLAN_ITEM}//div[@role="row"][contains(.,"${ITEM}")]`, { note: `${ITEM} is in the challan item window` });
    await app.press('F10', { note: 'Save' });
    await app.sleep(3);
  });

  await test.step('6. Look at the item grid of the purchase bill', async () => {
    await app.screenshot('TC_PUR_003_grid');
    // expected 1: the challan line is loaded (the general trade has no batch column)
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")]`, { note: `${ITEM} loaded from the challan` });
    await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][starts-with(normalize-space(.),"${QTY}")]`, { note: `Quantity ${QTY} of the challan` });
    await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1][starts-with(normalize-space(.),"${RATE}")]`, { note: `Rate ${RATE} of the challan` });
    // expected 3: a quantity above the challan's is refused and the challan quantity is put back
    const toasts = os.watchToasts(app);
    await pur.cellAt(app, 0, 'quantity', QTY + 1);
    for (let t = 0; t < 10 && !/Quantity should be less than or equals to Purchase Challan Quantity/i.test(await toasts()); t++) await app.sleep(0.5);
    const said = `${await toasts()} ${await app.page.locator('ngb-modal-window').allInnerTexts().then((t) => t.join(' ')).catch(() => '')}`;
    await app.note(`After qty ${QTY + 1}: ${said.replace(/\s+/g, ' ').slice(0, 300)}`);
    expect(said, `a quantity above ${QTY} is refused with the challan-quantity warning`).toMatch(new RegExp(`Quantity should be less than or equals to Purchase Challan Quantity i\\.e\\.?\\s*${QTY}`, 'i'));
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"]', { optional: true, insideModal: true, note: 'Close the warning (when it is a window)' });
    await app.sleep(1.5);
    await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][starts-with(normalize-space(.),"${QTY}") and not(starts-with(normalize-space(.),"${QTY + 1}"))]`, { note: `The challan quantity ${QTY} is put back` });
  });

  await test.step('7. Try to add one more line: go to the next empty row of the grid and press Enter on the Item cell', async () => {
    await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Item cell of row 2 (when the grid shows one)' });
    await app.press('Enter', { target: '#txt-itemLinkID-1', optional: true, note: 'Enter on the Item cell of row 2' });
    await app.sleep(2);
    await app.screenshot('TC_PUR_003_row2');
    // expected 2 (QUESTION, see the header): no new item line can be filled
    expect(await app.page.getByText('Select Item').first().isVisible().catch(() => false), "no 'Select Item' list opens for a new line").toBe(false);
    expect(await app.page.locator('#txt-itemLinkID-1').count(), 'row 2 has no Item box to type in').toBe(0);
    expect(await app.page.locator(`xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"][normalize-space(.)!=""]`).count(), 'no second item line is added').toBe(0);
  });

  await test.step('8. Close the bill with Esc without saving', async () => {
    await pur.leaveBill(app);
    await notSaved(app, inv);
  });

  // clean-up: the challan made for this run
  await challanList(app);
  await app.fill('#SearchBox >> visible=true', challanNo, { optional: true, note: `Search ${challanNo}` });
  await app.sleep(2);
  await pur.deleteListRow(app, challanNo);
  await os.home(app);
});
