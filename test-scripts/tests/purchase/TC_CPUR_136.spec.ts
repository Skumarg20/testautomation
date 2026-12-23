// TC_CPUR_136: Print of a purchase return shows the adjusted purchase bill no. and date (MBC-15350)   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (case text only; no old script) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Test data made: purchase bill QA-PB-<time> of QA_Supplier, QA_Item_GST12 5 x 100, and purchase return DN<time> of 1
//   of it, made against the bill (Bill Details Single) and adjusted against it in Bill Adjustment. Clean-up: the
//   return and then the bill are deleted.
// Data notes: company QA GST Billing General (os.COMPANY); QA_Supplier registered (td.ensureSupplierGstin). The bill
//   date is today (the bill is made now); the print is read from the preview (invoiceDesign.previewText, PDF too),
//   with the format the window offers first (the sheet names none). Nothing is printed or sent.
// Live flow: purchase/TC_PUR_038 (return list: row + Enter -> 'Modify'; Print button -> 'Select Format' -> Preview).
// Destructive: yes (bill and return saved, both deleted again).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as invoiceDesign from '../../lib/invoiceDesign';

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
  await pur.cellAt(app, 0, 'quantity', qty);
  await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: Enter' });
  await app.sleep(1);
  const dn = await debitNoteNo(app);
  const r = await saveDoc(app, /Saved successfully/i, inv);
  if (!app.failed) expect(r.said, `the return ${dn} against ${inv} is saved`).toMatch(/Saved successfully/i);
  await os.home(app);
  return dn;
}
const SUP = 'QA_Supplier';
const ITEM = 'QA_Item_GST12';

/** Today in the print: dd-mm-yyyy, dd/mm/yyyy, dd.mm.yyyy or dd-Mon-yyyy. */
function todayRe(): RegExp {
  const [d, m, y] = os.todayDash().split('-');
  const mon = new Date().toLocaleString('en-US', { month: 'short' });
  return new RegExp(`${d}[-/.]${m}[-/.]${y}|${d}[-/ ]${mon}[-/ ,]*${y}`, 'i');
}
// ---------------------------------------------------------------- end of local helpers

test('Print of a purchase return shows the adjusted purchase bill no. and date → return adjusted against a bill of QA_Supplier → Purchase > Return → select the debit note → Print preview → bill no. and bill date in the print',
  { tag: ['@TC_CPUR_136', '@p3', '@purchase', '@return', '@print'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_136', createsData: true });
  const inv = `QA-PB-${Date.now().toString().slice(-8)}`;
  let billMade = false;
  let dn = '';
  let text = '';

  try {
    await test.step('Data: purchase return debit note adjusted against a purchase bill of QA_Supplier; note the bill no. and date', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureSupplierGstin(app, SUP);
      await td.ensureItem(app, ITEM);
      await buyBill(app, SUP, inv, ITEM, 5, 100);
      if (!app.failed) billMade = true;
      dn = await returnAgainst(app, SUP, inv, 1);
      await app.note(`Bill ${inv} of ${os.todayDash()}; debit note ${dn}`);
    });

    await test.step('1-2. Open Purchase > Return; select the debit note', async () => {
      await openDebitNote(app, dn);
    });

    await test.step('3. Click Print / Print preview', async () => {
      await app.click('xpath=//button[starts-with(@id,"print") and contains(normalize-space(),"Print")]', { note: 'Print' });
      await app.waitText('Select Format');
      await app.sleep(1.5);
      await app.click('xpath=//ngb-modal-window//button[@title="Preview" or contains(normalize-space(),"Preview")]', { insideModal: true, note: 'Preview' });
      await app.sleep(10);
      if (!app.failed) text = await invoiceDesign.previewText(app.page);
      await app.screenshot('TC_CPUR_136_preview');
    });

    await test.step('4. Read the reference section of the print', async () => {
      await app.note(`Print text: ${text.replace(/\s+/g, ' ').slice(0, 1500)}`);
      if (!app.failed) {
        expect(text, `the print shows the adjusted purchase bill no. ${inv}`).toContain(inv);
        expect(text, `the print shows the bill date ${os.todayDash()}`).toMatch(todayRe());
      }
      await invoiceDesign.closePrint(app);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await invoiceDesign.closePrint(app);
      await os.home(app);
      if (dn) {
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
