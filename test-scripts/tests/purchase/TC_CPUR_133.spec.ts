// TC_CPUR_133: Mode of Payment window on save of a purchase return debit note   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Rewritten 16-Dec-2026: the old AI script did not save a return; this one saves one against a bill of this run and
//   checks that the Mode Of Payment window opens and the saved message.
// Test data made: purchase bill QA-PB-<time> of QA_Supplier, QA_Item_GST12 5 x 100 (the "purchase bill of QA_Supplier
//   with QA_Item_GST12" of the sheet), and the debit note DN<time> returning 1 of it. In the clean-up the debit note
//   and then the bill are deleted.
// Settings: Control Room 'Mode of Payment required in Purchase' = Yes (app.ensureSetting: put back by the teardown).
// Data notes: company QA GST Billing General (os.COMPANY); QA_Supplier registered (td.ensureSupplierGstin).
//   Mode Of Payment is completed as credit (SAVE with nothing paid), the "Credit" choice of the sheet's step 6.
// Live flow: purchase/TC_PUR_020 (return Bill Details, Single, Loading Bills); outstandingMoreSteps.purchaseReturn
//   (live FE_OS_042: the return asks Mode Of Payment after Bill Adjustment).
// Destructive: yes (bill and debit note saved, both deleted again).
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
// ---------------------------------------------------------------- end of local helpers

test('Mode of Payment window on save of a purchase return debit note → Mode of Payment required in Purchase = Yes → Return > Create → QA_Supplier → Bill Details Single → QA_Item_GST12 qty 1 → Save → Mode of Payment window → Credit → Purchase Return Debit Note Saved successfully',
  { tag: ['@TC_CPUR_133', '@p2', '@purchase', '@return', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_133', createsData: true });
  const inv = `QA-PB-${Date.now().toString().slice(-8)}`;
  let billMade = false;
  let dn = '';
  let result: { said: string; windows: string[]; mop: boolean } = { said: '', windows: [], mop: false };

  try {
    await test.step("Preconditions: Control Room 'Mode of Payment required in Purchase' = Yes; a purchase bill of QA_Supplier with QA_Item_GST12", async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Mode of Payment required in Purchase = Yes');
      await td.ensureSupplierGstin(app, SUP);
      await td.ensureItem(app, ITEM);
      await buyBill(app, SUP, inv, ITEM, 5, 100);
      if (!app.failed) billMade = true;
    });

    await test.step('1. Open Purchase > Return, click Create', async () => {
      await newReturn(app);
    });

    await test.step('2. Select QA_Supplier, type a Debit Note no., Enter', async () => {
      await returnParty(app, SUP);
    });

    await test.step('3. Bill Details: Single, Ok; tick QA_Item_GST12 qty 1', async () => {
      await singleBill(app, inv);
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"${ITEM}")]`, { note: `${ITEM} of ${inv} is loaded` });
      await pur.cellAt(app, 0, 'quantity', 1);
      await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: Enter' });
      await app.sleep(1);
      dn = await debitNoteNo(app);
    });

    await test.step('4-5. Click Save; look at the window that opens', async () => {
      result = await saveDoc(app, /Purchase Return Debit Note Saved successfully/i);
      if (!app.failed) expect(result.mop, `Mode of Payment window opens on save of the debit note (windows: ${result.windows.join(' / ')})`).toBe(true);
    });

    await test.step('6. Choose Cash / Credit and complete the save', async () => {
      // the Mode Of Payment window was completed by saveDoc (SAVE, nothing paid = credit); here the message is read
      if (!app.failed) expect(result.said, "the message 'Purchase Return Debit Note Saved successfully' appears").toMatch(/Purchase Return Debit Note Saved successfully/i);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (dn) {                                          // tried also when the message was missed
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
