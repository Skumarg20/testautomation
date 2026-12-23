// TC_CPUR_140: Purchase return challan lowers the stock and leaves the supplier ledger unchanged   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Rewritten 16-Dec-2026: the old AI script did not check the stock or the ledger; this one does, with an item whose
//   stock is exactly 10.
// Test data made: a fresh item QA_Item_CPUR140_<time> (td.ensureItem) bought 10 at 100 from QA_Supplier (purchase bill
//   QA-PB-<time>), so its stock is 10 as the sheet asks; the return challan of 2 of it. Clean-up: the return challan
//   and then the bill are deleted (the item stays, no stock left).
// Data notes: the sheet names QA_Item_GST12 "stock 10"; its stock is shared with every other run, so a fresh item with
//   exactly 10 is used. Rate 100 on the challan line = the purchase rate of the bill. Company QA GST Billing General.
// Settings: Control Room 'Purchase Return Challan' = Yes (app.ensureSetting: put back by the teardown).
// Live flow: purchase/TC_PUR_027 (Return Challan: F2, date Enter, Start Manual Entry, party, Store Enter, Bill Details).
// Destructive: yes (bill and return challan saved, both deleted again).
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

/** Purchase > Return Challan: the 'Purchase Return Challan List'. */
async function returnChallanList(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'Return Challan');
  await app.waitText('Purchase Return Challan List');
  await app.sleep(2);
}

/** Create (F2), Bill Date today (Enter), Start Manual Entry when asked, Party `sup` (Enter), Store kept: the 'Bill Details'
 *  window opens (live purchase/TC_PUR_027). Returns the Return Challan No. shown. */
async function newReturnChallan(app: App, sup: string): Promise<string> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.press('Enter', { unlessText: 'Select Party', note: 'Bill Date: today' });
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await app.sleep(1);
  await td.pickOrCreateSupplier(app, sup);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'rcNo', { note: 'Return Challan No.' });
  await app.press('Enter', { target: 'input[formcontrolname="tmp_StoreName"]', optional: true, unlessText: 'Bill Details', note: 'Store: keep' });
  await app.waitText('Bill Details');
  await app.sleep(1);
  return no;
}

/** In the list: the row of `no` opened for modify (row + Enter; Modify icon as the fallback). */
async function openFromList(app: App, no: string): Promise<void> {
  await app.click(`xpath=${pur.listRow(no)}//div[@col-id][1]`, { note: `Select ${no}` });
  await app.sleep(1);
  await app.press('Enter', { note: `Enter on ${no}` });
  await app.sleep(4);
  await app.click(`xpath=${pur.listRow(no)}//button[contains(@class,"edit") or starts-with(@id,"Grideditbtn")]`, { optional: true, unlessText: 'Modify', note: 'Modify icon (when Enter did not open it)' });
  await app.sleep(3);
  await app.assertValue('[formcontrolname="entryNo"]', no, { note: `${no} is open` });
}

/** Quantity of grid line `row` of the open document. */
async function lineQty(app: App, row: number): Promise<number | null> {
  const cells = await app.page.evaluate((r) => ([...document.querySelectorAll(`.ag-row[row-index="${r}"] [col-id]`)] as HTMLElement[])
    .filter((e) => !e.closest('ngb-modal-window')).map((e) => [e.getAttribute('col-id') || '', (e.innerText || '').trim()]), row);
  await app.note(`Line ${row + 1} cells: ${cells.map((c) => c.join('=')).join(', ')}`);
  const hit = cells.find(([id, t]) => /^(quantity|unitToEnteredValue)$/.test(id) && t);
  return hit ? os.num(hit[1]) : null;
}
// ---------------------------------------------------------------- end of local helpers

test('Purchase return challan lowers the stock and leaves the supplier ledger unchanged → Purchase Return Challan = Yes → item stock 10 → Return Challan > Create → QA_Supplier → Bill Details Manual → Qty 2 → Save → Purchase Return Challan Saved successfully → stock 8 → ledger unchanged',
  { tag: ['@TC_CPUR_140', '@p2', '@purchase', '@return-challan', '@stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_140', createsData: true });
  const item = os.freshName('QA_Item_CPUR140');
  const inv = `QA-PB-${Date.now().toString().slice(-8)}`;
  let billMade = false;
  let no = '';
  let ledgerBefore = '';

  try {
    await test.step("Preconditions: Control Room 'Purchase Return Challan' = Yes; the item's stock 10; note QA_Supplier's ledger balance", async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Purchase Return Challan = Yes');
      await td.ensureSupplierGstin(app, SUP);
      await td.ensureItem(app, item);
      await buyBill(app, SUP, inv, item, 10, 100);
      if (!app.failed) billMade = true;
      const stock = await stockOf(app, item, `Stock of ${item} before`);
      if (!app.failed) expect(stock, `stock of ${item} is 10`).toBe(10);
      ledgerBefore = await om.ledgerBalance(app, SUP);
      await app.note(`${SUP} ledger balance before: ${ledgerBefore}`);
    });

    await test.step("1. Open Purchase > Return Challan; the 'Purchase Return Challan List' opens; click Create", async () => {
      await returnChallanList(app);
    });

    await test.step("2-3. Bill Date: today; Party Name: QA_Supplier, Enter; the 'Bill Details' window opens", async () => {
      no = await newReturnChallan(app, SUP);
    });

    await test.step('4. Return of Bills: Manual; click Ok', async () => {
      await manualBill(app);
    });

    await test.step('5-6. Press Enter, select the item (and its batch if asked); Qty 2, Enter', async () => {
      await pur.itemLine(app, 0, item, 2, 0, 100);
    });

    await test.step('7-8. Click Save; read the message; read the stock and the supplier ledger', async () => {
      const r = await saveDoc(app, /Purchase Return Challan Saved successfully/i);
      if (!app.failed) expect(r.said, "message 'Purchase Return Challan Saved successfully'").toMatch(/Purchase Return Challan Saved successfully/i);
      await pur.leaveBill(app);
      const stock = await stockOf(app, item, `Stock of ${item} after the return challan`);
      if (!app.failed) expect(stock, 'stock falls by 2 (to 8)').toBe(8);
      const ledgerAfter = await om.ledgerBalance(app, SUP);
      await app.note(`${SUP} ledger balance after: ${ledgerAfter}`);
      if (!app.failed) expect(ledgerAfter, `${SUP} ledger unchanged`).toBe(ledgerBefore);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (no) {
        await returnChallanList(app);
        await deleteListed(app, no);
      }
      if (billMade) {
        const r = await om.deletePurchaseBill(app, inv);
        if (r.stillListed) await app.note(`Clean-up: bill ${inv} is still listed: ${r.said}`);
      }
      await os.home(app);
    });
  }
});
