// TC_CPUR_138: Purchase return of more than the stock is refused when Stock Negative = No   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Rewritten 16-Dec-2026: the old AI script typed the quantity and only looked for any message; this one makes the
//   balance stock of 2 itself and checks the message, that nothing is saved and that the stock stays 2.
// Test data made: a fresh item QA_Item_CPUR138_<time> (td.ensureItem: PCS, first HSN, a GST category) and purchase
//   bill QA-PB-<time> of QA_Supplier buying 2 of it at 100, so its balance stock is exactly 2. The bill is deleted in
//   the clean-up; the item stays (no stock left).
// Data notes: the sheet reaches balance 2 with "QA_Item_GST12 purchased 10 and 8 sold"; QA_Item_GST12's stock is
//   shared with every other run, so a fresh item bought 2 gives the same balance 2 without a sale.
//   Company QA GST Billing General (os.COMPANY).
// Settings: Control Room 'Stock Negative allowed' = No (app.ensureSetting: put back by the teardown).
// The sheet says the refusal comes on Save (exact text UNVERIFIED in the sheet); a message already shown when the
//   quantity is typed is collected too and the same checks are made on all the app said.
// Destructive: yes (bill saved and deleted again; a return is tried and must not be saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ---------------------------------------------------------------- local helpers
const OK_BD = 'xpath=//ngb-modal-window//button[@id="ok"]';

/** Stock of `item` from the Item List (Alt+I), column 'Opening' (live in purchase/TC_PUR_063). */
async function stockOf(app: App, item: string, note: string): Promise<number> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(2.5);
  const v = await app.readValue(`xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="${item}"]]//div[@col-id="Opening"]`, 'stock', { note });
  await os.home(app);
  return os.num(v);
}

/** Purchase > Bill > Create: `sup`, Invoice No. `inv`, one line `item` qty x rate; saved (the 3-click save) and checked. */
async function buyBill(app: App, sup: string, inv: string, item: string, qty: number, rate: number): Promise<void> {
  const toasts = os.watchToasts(app);
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, sup);
  await pur.closePendingWindow(app);
  await pur.billHeader(app, inv);
  await pur.itemLine(app, 0, item, qty, 0, rate);
  await pur.savePurchaseBill(app);
  for (let t = 0; t < 20 && !app.failed && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  if (!app.failed) expect(await toasts(), `purchase bill ${inv} is saved`).toMatch(/Purchase Bill saved successfully/i);
  await pur.leaveBill(app);
}

/** Purchase > Return > Create (live purchase/TC_PUR_020): Start Manual Entry when asked, Enter on the date (today), the
 *  Bill Details window opened for the default party closed with x. */
async function newReturn(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('purchase_return');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Bill Date: today' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { optional: true, insideModal: true, note: 'Close Bill Details opened for the default party' });
  await app.sleep(1);
}

/** Party Name + Space -> Select Party -> `sup` -> Enter: the 'Bill Details' window ('Returns of Bills') opens. */
async function returnParty(app: App, sup: string): Promise<void> {
  await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
  await app.press('Space', { note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', sup, { insideModal: true, note: `Search ${sup}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${sup}"]`, { insideModal: true, note: sup });
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  await app.sleep(1.5);
}

/** Debit Note No. of this run (live FE_OS_042: the offered number could already exist): typed and read back. */
async function debitNoteNo(app: App): Promise<string> {
  const given = `DN${Date.now().toString().slice(-7)}`;
  await app.fill('[formcontrolname="entryNo"]', given, { note: `Debit Note No. ${given}` });
  await app.press('Enter');
  await app.sleep(1);
  return app.readValue('[formcontrolname="entryNo"]', 'drNo', { note: 'Debit Note No.' });
}

/** Bill Details: Return of Bills Single, Bill No. `inv`, Ok -> 'Loading Bills' -> Ok: the bill's lines are loaded. */
async function singleBill(app: App, inv: string): Promise<void> {
  await app.assertValue('#returnOfBill', 'Single', { note: 'Return of Bills: Single' });
  await app.fill('#txtbillNo', inv, { insideModal: true, note: `Bill No. ${inv}` });
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2);
  await app.click(OK_BD, { insideModal: true, note: 'Ok' });
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true, note: 'Ok: load the items' });
  await app.sleep(2);
}

/** Bill Details: Return of Bills Manual, Ok. */
async function manualBill(app: App): Promise<void> {
  await app.select('#returnOfBill', 'Manual', { insideModal: true, note: 'Return of Bills: Manual' });
  await app.click(OK_BD, { insideModal: true, note: 'Ok' });
  await app.sleep(2);
}

/**
 * Save of the open return / return challan: F10 until a window or the saved message comes. Bill Adjustment: the row
 * `adjust` is ticked first (when given), then Save (advance prompt Yes); Mode Of Payment: SAVE (nothing paid = credit);
 * Proceed when asked. Any other window is the app's answer and ends the loop. Returns the windows and toasts seen.
 */
async function saveDoc(app: App, want: RegExp, adjust?: string): Promise<{ said: string; windows: string[]; mop: boolean }> {
  const toasts = os.watchToasts(app);
  const windows: string[] = [];
  let mop = false;
  let ticked = false;
  for (let i = 0; i < 8 && !app.failed; i++) {
    if (want.test(await toasts())) break;
    const w = (await om.windowsText(app)).replace(/\s+/g, ' ').trim();
    if (w) windows.push(w.slice(0, 200));
    if (/Mode Of Payment/i.test(w)) {
      mop = true;
      await app.screenshot('mode_of_payment');
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE (credit, nothing paid)' });
    } else if (/Bill Adjustment/i.test(w)) {
      if (adjust && !ticked) { await os.adjTick(app, adjust); ticked = true; }
      await os.adjSave(app, 'Yes');
    } else if (/Proceed/.test(w)) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { insideModal: true, note: 'Proceed' });
    } else if (/Select Party/.test(w) || w) {
      break;                                                // saved (a new one opened) or the app's answer
    } else {
      await app.press('F10', { note: i ? 'F10 again (Bill Discount / Bill Value)' : 'F10 Save' });
    }
    await app.sleep(2.5);
  }
  for (let t = 0; t < 20 && !app.failed && !want.test(await toasts()); t++) await app.sleep(0.5);
  const said = `${await toasts()} | ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
  await app.note(`Save: windows ${JSON.stringify(windows)}; said: ${said}`);
  return { said, windows, mop };
}

/** In the open list: search `no`; how many rows show it. */
async function rowsWith(app: App, no: string): Promise<number> {
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2.5);
  return app.page.evaluate((n) => new Set([...document.querySelectorAll('.ag-row [col-id]')]
    .filter((c) => !c.closest('ngb-modal-window') && ((c as HTMLElement).innerText || '').trim() === n)
    .map((c) => c.closest('.ag-row')!.getAttribute('row-index'))).size, no).catch(() => 0);
}

/** Clean-up: in the open list, search `no` and delete its row (three dots -> Delete -> Yes; all optional). */
async function deleteListed(app: App, no: string): Promise<void> {
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2);
  await pur.deleteListRow(app, no);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Answer a second question (when shown)' });
  await app.sleep(2);
}
const SUP = 'QA_Supplier';
// ---------------------------------------------------------------- end of local helpers

test('Purchase return of more than the stock is refused when Stock Negative = No → item balance 2 → Return > Create → QA_Supplier → Bill Details Manual → Qty 5 → Save → refused with a stock message naming the item and 2 → no return saved, stock stays 2',
  { tag: ['@TC_CPUR_138', '@p2', '@purchase', '@return', '@stock', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_138', createsData: true });
  const item = os.freshName('QA_Item_CPUR138');
  const inv = `QA-PB-${Date.now().toString().slice(-8)}`;
  let billMade = false;
  let dn = '';
  const said: string[] = [];

  try {
    await test.step("Preconditions: Control Room 'Stock Negative allowed' = No; the item purchased, balance 2", async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Stock Negative allowed = No');
      await td.ensureSupplierGstin(app, SUP);
      await td.ensureItem(app, item);
      await buyBill(app, SUP, inv, item, 2, 100);
      if (!app.failed) billMade = true;
      const stock = await stockOf(app, item, `Stock of ${item} before the return`);
      if (!app.failed) expect(stock, `balance stock of ${item} is 2`).toBe(2);
    });

    await test.step('1. Open Purchase > Return, click Create', async () => {
      await newReturn(app);
    });

    await test.step('2. Select QA_Supplier, Debit Note no., Enter; Bill Details: Manual, Ok', async () => {
      await returnParty(app, SUP);
      await manualBill(app);
      dn = await debitNoteNo(app);
    });

    await test.step('3. Pick the item, Qty 5', async () => {
      const toasts = os.watchToasts(app);
      await pur.pickItemAt(app, 0, item);
      await pur.cellAt(app, 0, 'quantity', 5);
      await app.sleep(1.5);
      const w = `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
      if (w) said.push(w);
      await app.note(`After Qty 5: ${w || '(no message)'}`);
      await app.screenshot('TC_CPUR_138_qty');
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'OK on a message shown on the quantity (when shown)' });
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: Enter' });
      await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Rate: keep' });
      await app.sleep(1);
    });

    await test.step('4-5. Click Save; read the message', async () => {
      const r = await saveDoc(app, /Saved successfully/i);
      said.push(r.said, ...r.windows);
      await app.screenshot('TC_CPUR_138_save');
      const all = said.join(' | ');
      if (!app.failed) {
        expect(all, 'the save is refused: no saved message').not.toMatch(/Saved successfully/i);
        expect(all, `the stock message names ${item}`).toContain(item);
        expect(all, 'the stock message gives the balance stock 2').toMatch(/(^|[^\d.])2(\.0+)?([^\d.]|$)/);
        expect(all, 'it is a stock message').toMatch(/stock/i);
      }
      await pur.leaveBill(app);
    });

    await test.step('No return is saved; stock stays 2', async () => {
      await om.purchaseList(app, 'Return');
      await app.waitText('Purchase Return');
      const n = await rowsWith(app, dn);
      if (!app.failed) expect(n, `debit note ${dn} is not in the Purchase Return list`).toBe(0);
      const stock = await stockOf(app, item, `Stock of ${item} after the refused return`);
      if (!app.failed) expect(stock, `stock of ${item} stays 2`).toBe(2);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (dn) {                                           // only when a return got saved after all
        await om.purchaseList(app, 'Return');
        await deleteListed(app, dn);
      }
      if (billMade) {
        const r = await om.deletePurchaseBill(app, inv);
        if (r.stillListed) await app.note(`Clean-up: bill ${inv} is still listed: ${r.said}`);
      }
      await os.home(app);
    });
  }
});
