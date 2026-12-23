// TC_CPUR_135: Bill Adjustment of a modified purchase return shows the invoice once (MBC-18367)   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (case text only; no old script) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Test data made: a fresh supplier QA_Sup_CPUR135_<time>; purchase bill QA-PB-<time> of 1,000.00 (QA_Item_Exempt 20 x 50,
//   om.purchaseBill); purchase return DN<time> of 500.00 (10 of them) made against that bill (Bill Details Single) and
//   adjusted against it in Bill Adjustment; payment voucher of 300 against the bill (om.paymentAgainst).
//   Clean-up: the return is deleted. The payment voucher and the bill stay (nothing in lib deletes a payment voucher,
//   and the bill cannot be deleted while a payment is adjusted against it); they belong to this run's own supplier only.
// Data notes: the sheet names QA_Supplier_Reg and QA_Item_GST12; a fresh supplier is used so the Bill Adjustment window
//   shows only this run's invoice, and QA_Item_Exempt (no tax) so the bill is exactly 1,000.00 and the return 500.00.
//   Company QA GST Billing General (os.COMPANY).
// QUESTION: the sheet's expected pending amount is "1,000 - 300 paid, with this return's 500 shown as adjusted" and is
//   marked UNVERIFIED; checked as: one row of the invoice, Invoice Amt 1,000, Balance Amt 700 (1,000 - 300), Adjusted
//   Amt 500. Product owner to confirm the Balance Amt shown while the return is modified.
// Known bug: jira MBC-18367 (open): the invoice may appear twice; then this test fails, as it should.
// Destructive: yes (bill, return and payment saved; the return deleted again).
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
  // live 21-Dec-2026: the item's purchase-history panel (shown while the focus is on a line) lies over the header, so a
  // click on the field times out; the field is filled directly (no click) and Enter pressed in it
  const box = app.page.locator('[formcontrolname="entryNo"]').first();
  await box.fill(given, { timeout: 15000 });
  await app.note(`Debit Note No. ${given} typed`);
  await box.press('Enter');
  // own number typed: the app asks 'Change Dr. Note? Are you sure want to change Dr. Note.' - Yes (as TC_PUR_020/027)
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Change Dr. Note', note: "'Change Dr. Note?': Yes" });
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
  // live 19-Dec-2026 (run 1, fail_step_98): Ok with nothing ticked loaded no item (empty grid, focus on Product).
  // TC_PUR_028 (live): tick the header 'select all' box of the bill's item list first, then Ok.
  await app.click('xpath=//ngb-modal-window//div[contains(@class,"ag-header")]//span[contains(@class,"checkbox")]', { optional: true, insideModal: true, note: 'Select all items (when not already selected)' });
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
    } else if (/Change Dr\. Note/i.test(w)) {
      // own Debit Note No. typed: the save asks 'Change Dr. Note? Are you sure want to change Dr. Note.' - Yes (22-Dec-2026)
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: "'Change Dr. Note?': Yes" });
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

/** Purchase > Return list: debit note `dn` selected and opened with Enter (live purchase/TC_PUR_038: the 'Modify' window). */
async function openDebitNote(app: App, dn: string): Promise<void> {
  await om.purchaseList(app, 'Return');
  await app.waitText('Purchase Return');
  await app.sleep(2);
  const n = await rowsWith(app, dn);
  if (!app.failed) expect(n, `debit note ${dn} is in the Purchase Return list`).toBe(1);
  await app.click(`xpath=${pur.listRow(dn)}//div[@col-id][1]`, { note: `Select ${dn}` });
  await app.sleep(1);
  await app.press('Enter', { note: `Enter on ${dn}` });
  await app.waitText('Modify');
  await app.sleep(3);
}

/** A purchase return of `qty` against bill `inv` of `sup` (Bill Details Single), adjusted against that bill on save. */
async function returnAgainst(app: App, sup: string, inv: string, qty: number): Promise<string> {
  await newReturn(app);
  await returnParty(app, sup);
  await singleBill(app, inv);
  // live 20-Dec-2026 (run 2, fail_step_97): after loading the bill the focus sits on line 2 and line 1 holds the app's
  // offered qty (925 for a bill of 20 - the same app bug as TC_ACC_060). Click line 1's Qty cell, open it, type our qty.
  await app.note(`Return line 1 as loaded by the app: ${((await app.page.locator('xpath=(//div[@row-index="0"])[1]').innerText().catch(() => '')) || '').replace(/\s+/g, ' ')}`);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
  await app.sleep(0.8);
  if (!(await app.page.locator('#txt-quantity-0').count())) await app.press('Enter', { note: 'Open the Qty cell' });
  await pur.cellAt(app, 0, 'quantity', qty);
  await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: Enter' });
  await app.sleep(1);
  const dn = await debitNoteNo(app);
  const r = await saveDoc(app, /Saved successfully/i, inv);
  if (!app.failed) expect(r.said, `the return ${dn} against ${inv} is saved`).toMatch(/Saved successfully/i);
  await os.home(app);
  return dn;
}
// ---------------------------------------------------------------- end of local helpers

test('Bill Adjustment of a modified purchase return shows the invoice once → bill 1,000; return 500 against it; payment 300 against the bill → Return > Modify → Bill Adjustment → the invoice once, 1,000 - 300 pending with 500 adjusted',
  { tag: ['@TC_CPUR_135', '@p2', '@purchase', '@return', '@adjustment'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_135', createsData: true });
  const sup = os.freshName('QA_Sup_CPUR135');
  const inv = `QA-PB-${Date.now().toString().slice(-8)}`;
  let dn = '';

  try {
    await test.step('Data: purchase bill 1,000; purchase return 500 against it; payment voucher 300 against the bill', async () => {
      await app.useCompany(os.COMPANY);
      await om.purchaseBill(app, sup, inv, 1000);
      dn = await returnAgainst(app, sup, inv, 10);
      await om.paymentAgainst(app, sup, 300, inv);
    });

    await test.step('1. Open Purchase > Return, select the 500 return and click Modify', async () => {
      await openDebitNote(app, dn);
      await app.assertVisible('xpath=//*[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"500.00")]', { note: 'the return of 500.00 is open' });
    });

    await test.step('2. Go to Bill Adjustment', async () => {
      // the saved return opens in VIEW mode (F3 Modify / Print / Delete buttons; live 22-Dec-2026): Modify first
      await app.click('xpath=//button[contains(normalize-space(),"Modify")] >> visible=true', { optional: true, note: 'F3 Modify (the return opened in view mode)' });
      await app.sleep(2);
      for (let i = 0; i < 4 && !app.failed && !/Bill Adjustment/.test(await om.windowsText(app)); i++) {
        await app.press('F10', { note: i ? 'F10 again (Bill Discount / Bill Value)' : 'F10' });
        await app.sleep(2.5);
      }
      await app.waitText('Bill Adjustment');
      await app.sleep(2);
    });

    await test.step('3. Read the rows of the Bill Adjustment window', async () => {
      const rows = await os.adjRows(app);
      await app.note(`Bill Adjustment rows: ${JSON.stringify(rows)}`);
      await app.screenshot('TC_CPUR_135_adjustment');
      const mine = rows.filter((r) => r.ref === inv);
      if (!app.failed) {
        expect(mine.length, `the invoice ${inv} appears only once`).toBe(1);
        expect(mine[0].invoice, 'Invoice Amt 1,000').toBe(1000);
        expect(mine[0].balance, 'pending amount 1,000 - 300 paid').toBe(700);
        expect(mine[0].adjusted, "this return's 500 shown as adjusted").toBe(500);
      }
    });

    await test.step('4. Esc without saving', async () => {
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (dn) {
        await om.purchaseList(app, 'Return');
        await deleteListed(app, dn);
      }
      await os.home(app);
    });
  }
});
