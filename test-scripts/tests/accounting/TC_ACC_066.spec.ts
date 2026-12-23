// TC_ACC_066: Verify purchase return without qty or with 0 qty   (P2; scenario PR-007)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Purchase > Return (+) / list / Bill Details / Select Item / '#txt-quantity-0' from
// lib/outstandingMoreSteps.ts purchaseReturn (FE_OS_042, live 14-Dec-2026); stock from lib/testData.ts itemStock.
// Test data: none made (nothing may be saved); the item is QA_Item_Exempt, party the default ledger 'Cash Account'.
// Data notes: the sheet's company QA Billing General and item QA_Item_GST12 are replaced by QA GST Billing General
// (os.COMPANY) and QA_Item_Exempt (trade:all; the stock only has to stay unchanged, so no stock is bought).
// The sheet (UNVERIFIED) assumes an empty Qty gives the same toast as 0: checked as the sheet says.
// Destructive: no data is expected to be saved; the unsaved return is left with Esc.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import { itemStock } from '../../lib/testData';

const PARTY = 'Cash Account';
const QTY_REFUSED = /Quantity should be greater than 0/i;

/** Toast text matching `re` within `ms` (toasts last ~3 s: read from the watcher). */
async function toastLike(app: App, toasts: () => Promise<string>, re: RegExp, ms = 10000): Promise<string> {
  for (let t = 0; t < ms && !re.test(await toasts()); t += 500) await app.sleep(0.5);
  return toasts();
}

/** Purchase > Return list ('Purchase Return debit Note List'); returns how many return rows it draws. */
async function returnList(app: App): Promise<number> {
  await omore.purchaseList(app, 'Return');
  await app.waitText('Purchase Return');
  await app.sleep(2);
  return app.page.evaluate(() => new Set([...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => !r.closest('ngb-modal-window') && /\S/.test((r as HTMLElement).innerText || '')).map((r) => r.getAttribute('row-index'))).size);
}

/** In the open 'Select Party' window: search `name`, take it; the 'Bill Details' window opens. */
async function returnParty(app: App, name: string): Promise<void> {
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${name}"]`, { insideModal: true, note: `Party ${name}` });
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.sleep(1);
}

/** Bill-details window: 'Return of Bill' = Manual, OK. */
async function manualReturn(app: App): Promise<void> {
  await app.select('#returnOfBill', 'Manual', { note: 'Return of Bill: Manual' });
  await app.sleep(1);
  await app.click('role=button:Ok', { insideModal: true, note: 'OK' });
  await app.sleep(2);
}

test('Verify purchase return without qty or with 0 qty → Purchase > Return: Cash Account, Manual → QA_Item_Exempt Qty 0 → Tab → "Quantity should be greater than 0!" → empty Qty → same → stock unchanged, no return saved',
  { tag: ['@TC_ACC_066', '@p2', '@accounting', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_066', createsData: true });
  let rowsBefore = 0;
  let stockBefore: number | null = null;
  let seenAll = '';

  await test.step('1. Log in and open the QA company', async () => {
    await app.useCompany(os.COMPANY);
    stockBefore = await itemStock(app, os.ITEM);   // precondition: note the item's current stock
    expect(stockBefore, `stock of ${os.ITEM} is noted`).not.toBeNull();
  });

  await test.step("2. Open Purchase > Return (the 'Purchase Return debit Note List' opens)", async () => {
    rowsBefore = await returnList(app);
  });

  await test.step("3. Click Create (or press F2): the tab 'Purchase Return Debit Note 1' opens and the 'Select Party' window may open by itself", async () => {
    await omore.purchaseList(app, 'Return', true);   // Purchase > Return > + (Create)
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  });

  await test.step("4. In the 'Select Party' window choose 'Cash Account' (or type it in Party Name and press Enter)", async () => {
    await returnParty(app, PARTY);
  });

  await test.step("5. In the bill-details window set 'Return of Bill' = Manual (the Bill No. field stays hidden) and click OK", async () => {
    await manualReturn(app);
  });

  await test.step('6. Keep Entry Date = today', async () => {
    await app.note('Entry Date: today, unchanged');
  });

  await test.step("7. Click the first Product cell, press Enter and choose the item in 'Select Item' (batch trade: also pick the batch)", async () => {
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
    await app.waitText('Select Item');
    await app.fill('input#searchItems', os.ITEM, { insideModal: true, note: `Search ${os.ITEM}` });
    await app.sleep(3);
    await app.press('Enter', { target: 'input#searchItems', note: `Take ${os.ITEM}` });
    await app.sleep(3);
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${os.ITEM}")]`, { note: `Line 1 is ${os.ITEM}` });
  });

  await test.step('8. In Qty type 0 and press Tab', async () => {
    const toasts = os.watchToasts(app);
    await app.press('Control+a', { target: '#txt-quantity-0' });
    await app.fill('#txt-quantity-0', '0', { insideModal: true, note: 'Qty 0' });
    await app.press('Tab', { target: '#txt-quantity-0' });
    seenAll = await toastLike(app, toasts, QTY_REFUSED, 8000);
  });

  await test.step('9. Read the warning toast', async () => {
    await app.note(`Qty 0 said: ${seenAll || '(nothing)'}`);
    await app.screenshot('TC_ACC_066_qty0');
    expect(seenAll, "Qty 0 is refused with 'Quantity should be greater than 0!'").toMatch(QTY_REFUSED);
  });

  await test.step('10. Clear Qty (leave it empty) and press Tab; read the toast again', async () => {
    const toasts = os.watchToasts(app);
    await app.press('Control+a', { target: '#txt-quantity-0' });
    await app.press('Backspace', { target: '#txt-quantity-0', note: 'Qty empty' });
    await app.press('Tab', { target: '#txt-quantity-0' });
    const said = await toastLike(app, toasts, QTY_REFUSED, 8000);
    seenAll += ' ' + said;
    await app.note(`Empty Qty said: ${said || '(nothing)'}`);
    await app.screenshot('TC_ACC_066_empty');
    expect(said, 'an empty Qty is refused the same way').toMatch(QTY_REFUSED);
  });

  await test.step('11. Close the tab with Esc without saving', async () => {
    await os.home(app);
  });

  // expected 3: stock unchanged; no row added; nothing saved
  expect(seenAll, 'the return is not saved').not.toMatch(/saved successfully/i);
  expect(await returnList(app), 'no row is added to the Purchase Return list').toBe(rowsBefore);
  expect(await itemStock(app, os.ITEM), 'item stock is unchanged').toBe(stockBefore);
  await os.home(app);
});
