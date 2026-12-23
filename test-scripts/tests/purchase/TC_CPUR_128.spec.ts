// TC_CPUR_128: Purchase quotation saves without touching stock or the supplier ledger   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (case text only; no old script) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Test data made: purchase quotation of QA_Supplier, QA_Item_GST12 5 x 100 (= 560.00 with 12% GST); deleted in the clean-up.
// Settings: Control Room 'Purchase Quotation' = Yes (QA baseline No; app.ensureSetting: put back by the teardown).
// Data notes: company QA GST Billing General (os.COMPANY), as purchase/TC_CPUR_061, so 12% GST is charged;
//   QA_Supplier registered (td.ensureSupplierGstin). The quotation is found in the list by its number.
// TODO live: Quotation (+) is the '+' link beside Purchase > Quotation (as Bill / Return, om.purchaseList); the number box
//   is taken to be [formcontrolname="entryNo"] as on the challan windows; the list is backend/knowledge
//   route /purchase/purchasequotationbook.
// Destructive: yes (quotation saved and deleted again).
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
const ITEM = 'QA_Item_GST12';

/** Side menu Purchase > Quotation (the list), or its '+' (a new quotation). */
async function quotation(app: App, plus: boolean): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: fold the other group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase' });
  await app.sleep(2);
  if (plus) await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Quotation"]/following-sibling::a[contains(@class,"addLInks")]', { note: 'Purchase > Quotation > +' });
  else await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Quotation"]', { note: 'Purchase > Quotation' });
  await app.sleep(3);
}
// ---------------------------------------------------------------- end of local helpers

test('Purchase quotation saves without touching stock or the supplier ledger → Purchase Quotation = Yes → Quotation (+) → QA_Supplier → QA_Item_GST12 5 x 100 → Save → in the quotation list with 560.00 → stock unchanged → no ledger entry',
  { tag: ['@TC_CPUR_128', '@p3', '@purchase', '@quotation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_128', createsData: true });
  let no = '';
  let stockBefore = 0;
  let ledgerBefore = '';

  try {
    await test.step("Preconditions: Control Room Purchase Quotation = Yes; note the stock of QA_Item_GST12 and QA_Supplier's ledger balance", async () => {
      await app.useCompany(os.COMPANY);
      // live 18-Dec-2026: CR 4174 'Purchase Quotation' has no label on the Control Room screen; it is row '146'
      // (backend/config/cr_api_map.json select#ddl4174), as TC_CPUR_065 sets CR 4501 by its row name '148'
      await app.ensureSetting('146 = Yes', { note: "Purchase Quotation (CR 4174, select#ddl4174) = Yes" });
      await td.ensureSupplierGstin(app, SUP);
      await td.ensureItem(app, ITEM);
      stockBefore = await stockOf(app, ITEM, `Stock of ${ITEM} before`);
      ledgerBefore = await om.ledgerBalance(app, SUP);
      await app.note(`${SUP} ledger balance before: ${ledgerBefore}`);
    });

    await test.step('1-2. Open Purchase > Quotation (+); Date: today, Enter', async () => {
      await quotation(app, true);
      await app.press('Enter', { unlessText: 'Select Party', note: 'Date: today' });
      await app.sleep(2);
      await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
      await app.waitText('Select Party');
    });

    await test.step('3. Select Party: QA_Supplier, Enter', async () => {
      await td.pickOrCreateSupplier(app, SUP);
      await pur.closePendingWindow(app);
      no = await app.readValue('[formcontrolname="entryNo"]', 'quotNo', { note: 'Quotation No.' });
    });

    await test.step('4-5. Press Enter in Product and select QA_Item_GST12; Qty 5, Rate 100, Enter', async () => {
      await pur.itemLine(app, 0, ITEM, 5, 0, 100);
      await app.assertVisible(pur.invoiceValue('560.00'), { note: 'amount 5 x 100 + 12% = 560.00' });
    });

    await test.step('6. Click Save', async () => {
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let t = 0; t < 20 && !app.failed && !/saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      await app.note(`Save: ${(await toasts()) || '(no message)'}`);
      if (!app.failed) expect(await toasts(), 'the quotation saves').toMatch(/Quotation.*saved successfully|saved successfully/i);
      await pur.leaveBill(app);
    });

    await test.step('7. Open the quotation list (/purchase/purchasequotationbook) and find it', async () => {
      await quotation(app, false);
      await app.sleep(2);
      if (!app.failed) expect(app.page.url(), 'the quotation list').toContain('/purchase/purchasequotationbook');
      const n = await rowsWith(app, no);
      await app.screenshot('TC_CPUR_128_list');
      if (!app.failed) expect(n, `quotation ${no} is in the quotation list`).toBe(1);
      await app.assertVisible(`xpath=${pur.listRow(no)}[contains(.,"560.00")]`, { note: 'with amount 560.00' });
    });

    await test.step("8. Read the item stock and QA_Supplier's ledger", async () => {
      const stock = await stockOf(app, ITEM, `Stock of ${ITEM} after the quotation`);
      if (!app.failed) expect(stock, `stock of ${ITEM} unchanged`).toBe(stockBefore);
      const ledgerAfter = await om.ledgerBalance(app, SUP);
      await app.note(`${SUP} ledger balance after: ${ledgerAfter}`);
      if (!app.failed) expect(ledgerAfter, `no entry in ${SUP}'s ledger (balance unchanged)`).toBe(ledgerBefore);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (no) {
        await quotation(app, false);
        await deleteListed(app, no);
      }
      await os.home(app);
    });
  }
});
