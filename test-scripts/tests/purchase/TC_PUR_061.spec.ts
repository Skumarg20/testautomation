// TC_PUR_061: A purchase return saved in J14a creates a "Purchase Return Debit Note" visible in the Purchase > Return list;
//             check whether it also shows as an accounting Debit Note voucher   (P2; scenario LNK-01)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run, shared QA_Supplier, no stock of
// its own) is overwritten.
// Selectors: purchase bill / return / Mode Of Payment from lib/outstandingMoreSteps.ts (FE_OS_041/042, live 14-Dec-2026)
// and accounting/TC_ACC_060; Debit Note Voucher List search 'Search here..' + '<no> Not Found' from purchase/TC_PUR_045
// (passed 19-Nov-2026); Report > Books of Account > Debit Note from purchase/TC_PUR_047 (passed 19-Nov-2026).
// Test data the script makes itself: a NEW supplier QA_Supp_PUR061_<time> (made in the stock purchase's Select Party
// window, then made a registered dealer with a test GSTIN by lib/testData.ensureSupplierGstin so 12% GST is charged),
// and a purchase bill of 10 x QA_Item_GST12 @ 100 from it (the stock that is returned). QA_Item_GST12 is created by
// lib/testData.ensureItem when the company does not have it.
// Data notes: company QA GST Billing General (os.COMPANY, as the YAML). The sheet's QA_Supplier_Reg is replaced by the
// new supplier. Each return gets its own Dr. Note No. (live 14-Dec-2026: the proposed DN00001 already existed).
// Destructive: saves a purchase bill and a purchase return in the QA company; the return is deleted (sheet step 13).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, ensureSupplierGstin } from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const RETURN_LIST = 'Purchase Return debit Note List';
const QTY = 2;
const RATE = 100;
const TAXABLE = QTY * RATE;                       // 200.00
const TOTAL = +(TAXABLE * 1.12).toFixed(2);       // 224.00 = 200 + 12% GST 24.00

// ---------------------------------------------------------------- local steps

const inputValue = async (app: App, sel: string) => (await app.page.locator(sel).first().inputValue().catch(() => '')).trim();
const runPan = () => `AAACQ${String(Date.now() % 10000).padStart(4, '0')}R`;

async function toastLike(app: App, toasts: () => Promise<string>, re: RegExp, ms = 10000): Promise<string> {
  for (let t = 0; t < ms && !re.test(await toasts()); t += 500) await app.sleep(0.5);
  return toasts();
}

/** Purchase bill (Alt+P) of `qty` x `rate` of `item` from `supplier` (created in Select Party when missing): the stock
 *  this case returns. Steps of lib/outstandingMoreSteps.purchaseBill (live FE_OS_041) with the item as a parameter. */
async function buyStock(app: App, supplier: string, inv: string, item: string, qty: number, rate: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
  await app.sleep(2.5);
  if (!(await app.page.locator(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`).count())) await om.createSupplier(app, supplier);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: `Supplier ${supplier}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice Date: today' });
  await app.sleep(2);
  await pur.closePendingWindow(app);
  await pur.pickItemAt(app, 0, item);
  await pur.cellAt(app, 0, 'quantity', qty);
  await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: none' });
  await app.sleep(1.5);
  await pur.cellAt(app, 0, 'salePurchaseRate', rate);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { note: 'Disc: next line' });
  await app.sleep(2);
  await om.purchaseSave(app);
}

/** Purchase > Return list ('Purchase Return debit Note List'). */
async function returnList(app: App): Promise<void> {
  await om.purchaseList(app, 'Return');
  await app.waitText(RETURN_LIST);
  await app.sleep(2);
}

/** Line `row` of the return: Product from 'Select Item', Quantity, Rate (Enter after each). */
async function returnLine(app: App, row: number, item: string, qty: number, rate: number): Promise<void> {
  await pur.pickItemAt(app, row, item);
  await pur.cellAt(app, row, 'quantity', qty);
  await app.press('Enter', { target: `#txt-free-${row}`, optional: true, note: 'Free: none' });
  await app.sleep(1);
  await pur.cellAt(app, row, 'salePurchaseRate', rate);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { note: 'Disc: next line' });
  await app.sleep(2);
}

/** End / F10 through Bill Discount and Bill Value until a window opens; Bill Adjustment (nothing ticked) is saved. */
async function endEnd(app: App, toasts: () => Promise<string>): Promise<void> {
  for (let i = 0; i < 3; i++) {
    if (await app.page.locator('ngb-modal-window:visible').count()) break;
    if (/Debit Note saved successfully/i.test(await toasts())) break;
    await app.press('F10', { note: i ? 'F10 / End again (Bill Value)' : 'F10 / End (focus goes to Bill Value)' });
    await app.sleep(2.5);
  }
  if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app, 'Yes');
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
}

/** 'Mode Of Payment' window: SAVE. Returns the toasts of the save. */
async function mopSave(app: App, toasts: () => Promise<string>): Promise<string> {
  // live 19-Dec-2026 (TC_PUR_031 run 1): right after End/End the save can still be running (spinner) and the Mode Of
  // Payment window is not open yet. Wait up to 30 s for the visible window's SAVE button or a saved message, then act.
  const mopBtn = app.page.locator('xpath=//ngb-modal-window//button[normalize-space()="SAVE"] >> visible=true');
  for (let t = 0; t < 60; t++) {
    if (await mopBtn.count()) break;
    if (/saved successfully/i.test(await toasts().catch(() => ''))) break;
    await app.sleep(0.5);
  }
  await app.waitText('Mode Of Payment', { optional: true });
  // live 19-Dec-2026 (TC_PUR_041/061 run 1): Mode Of Payment opened with its account cell's 'Select Party' list on top,
  // so the SAVE click went into that list's search box ("SAVE Not Found!"). Close the list first (Esc), then SAVE.
  await app.sleep(1.5);
  // only when the list is a SEPARATE window on top of Mode Of Payment (live 21-Dec-2026, TC_PUR_028: with one window,
  // Esc closed Mode Of Payment itself and the return was never saved)
  {
    const wins = app.page.locator('ngb-modal-window:visible');
    const n = await wins.count().catch(() => 0);
    const top = n ? ((await wins.nth(n - 1).innerText().catch(() => '')) || '') : '';
    if (n >= 2 && /Total No of Ledgers/i.test(top) && !/Mode Of Payment/i.test(top)) {
      // its own close (x): Esc closed Mode Of Payment too (live 21-Dec-2026 TC_PUR_031 rerun)
      await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(@class,"close") or @aria-label="Close" or normalize-space()="×"]',
        { insideModal: true, optional: true, note: "Close the 'Select Party' list over Mode Of Payment (its x)" });
    }
  }
  await app.sleep(1);
  for (let t = 0; t < 10 && !(await mopBtn.count()); t++) await app.sleep(0.5);   // the SAVE shows once the list over it is closed
  if (await mopBtn.count()) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"] >> visible=true', { insideModal: true, note: "'Mode Of Payment': SAVE" });
  else await app.note('Mode Of Payment window did not open (the save went through without it)');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  const said = await toastLike(app, toasts, /Debit Note saved successfully/i, 20000);
  await app.note(`Return save: ${said || '(no toast)'}`);
  return said;
}

/** Purchase > Return list -> the Dr. Note's row menu -> Delete -> Yes (a stock warning is OK'd). Returns the toasts. */
async function deleteReturn(app: App, no: string): Promise<string> {
  await returnList(app);
  const row = pur.listRow(no);
  await app.click(`xpath=${row}`, { note: `Row of Dr. Note ${no}` });
  await app.sleep(1);
  const toasts = os.watchToasts(app);
  await app.click(`xpath=${row}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
  await app.sleep(1.5);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
  for (let q = 0; q < 3; q++) {
    const top = app.page.locator('ngb-modal-window').last();
    if (!(await top.waitFor({ state: 'visible', timeout: q ? 4000 : 10000 }).then(() => true, () => false))) break;
    const text = ((await top.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    if (/stock going in negative/i.test(text)) {
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { insideModal: true, note: `OK: ${text.slice(0, 80)}` });
    } else if (/do you want to delete|are you sure/i.test(text)) {
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: `Yes: ${text.slice(0, 80)}` });
    } else break;
    await app.sleep(2);
  }
  const said = await toastLike(app, toasts, /delete/i, 8000);
  await app.note(`Delete Dr. Note ${no}: ${said || '(no toast)'}`);
  await os.home(app);
  return said;
}

/** Side menu Accounting Trans. > Debit Note ('Debit Note Voucher List'), as TC_PUR_044/045 (passed). */
async function debitNoteList(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase (folds other groups)' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]', { note: 'Side menu: Accounting Trans.' });
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]', { note: 'Accounting Trans. > Debit Note' });
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
}

// ---------------------------------------------------------------- the case

test('A purchase return creates a "Purchase Return Debit Note" in Purchase > Return, not an accounting Debit Note voucher → new registered supplier + stock of QA_Item_GST12 → Purchase > Return: Manual, 2 x 100 → End, End, SAVE → listed with the supplier and 224.00 → Debit Note Voucher List: "<Dr. Note> Not Found!" → Debit Note Book checked → return deleted',
  { tag: ['@TC_PUR_061', '@p2', '@purchase', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_061', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_PUR061');
  const inv = os.freshName('QA061');
  let drNo = '';

  // preconditions: the item, a NEW registered supplier and stock of the item bought from it (made here)
  await ensureItem(app, ITEM);
  await buyStock(app, supplier, inv, ITEM, 10, RATE);
  await ensureSupplierGstin(app, supplier, 'QA_Supplier', runPan());

  await test.step("1. Open Purchase > Return. The 'Purchase Return debit Note List' opens (filter: Today)", async () => {
    await returnList(app);
  });

  await test.step("2. Click Create/F2. The 'Select Party' window opens by itself", async () => {
    await app.press('F2', { note: 'Create/F2' });
    await app.sleep(2);
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
    await app.waitText('Select Party');
  });

  await test.step('3. Type QA_Supplier_Reg in the search box and pick it with Enter', async () => {
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier} (this run's registered supplier)` });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
    await app.press('Enter');
    await app.waitText('Bill Details');
    await app.sleep(1);
  });

  await test.step('4. Check the header: Party Name = QA_Supplier_Reg, Entry Date = today, Dr. Note shows the next number (e.g. DN00001); note the Dr. Note number', async () => {
    expect(await inputValue(app, '[formcontrolname="ledgerName"]'), 'Party Name is the supplier').toBe(supplier);
    expect(await inputValue(app, 'input[id^="txtbillDate"]'), 'Entry Date is today').toBe(os.todayDash());
    expect(await inputValue(app, '[formcontrolname="entryNo"]'), 'Dr. Note shows the next number').toMatch(/\S/);
  });

  await test.step('5. In the bill-details window set Return of bill = Manual', async () => {
    await app.select('#returnOfBill', 'Manual', { note: 'Return of bill = Manual' });
    await app.click('role=button:Ok', { insideModal: true });
    await app.sleep(2);
    // own Dr. Note No. (see the data note at the top); this is the number noted in step 4
    const given = `DN${Date.now().toString().slice(-7)}`;
    await app.fill('[formcontrolname="entryNo"]', given, { note: `Dr. Note No. ${given}` });
    drNo = await app.readValue('[formcontrolname="entryNo"]', 'drNo', { note: 'Dr. Note No.' });
    expect(drNo, 'the Dr. Note number is noted').toBeTruthy();
  });

  await test.step("6-7. Click the Product cell of row 1; in 'Select Item' type QA_Item_GST12 in Search and click the row; type Quantity 2, press Enter, type Rate 100, press Enter", async () => {
    await returnLine(app, 0, ITEM, QTY, RATE);
  });

  const toasts = os.watchToasts(app);
  await test.step('8. Press End (focus goes to Bill Value), press End again', async () => {
    await endEnd(app, toasts);
  });

  await test.step("9. In the 'Mode Of Payment' window click SAVE", async () => {
    const said = await mopSave(app, toasts);
    expect(said, 'the return is saved').toMatch(/Debit Note saved successfully/i);
    await os.home(app);
  });

  await test.step('10. Search the Dr. Note number in the Purchase > Return list', async () => {
    await returnList(app);
    await app.fill('#SearchBox >> visible=true', drNo, { note: `Search ${drNo}` });
    await app.sleep(2.5);
    const row = `xpath=${pur.listRow(drNo)}`;
    await app.assertVisible(row, { note: `Dr. Note ${drNo} is listed in '${RETURN_LIST}'` });
    const party = (await app.page.locator(`${row}//div[@col-id="tmp_LedgerName"]`).first().innerText().catch(() => '')).trim();
    expect(party.toUpperCase(), 'the return is listed with party = the supplier').toBe(supplier.toUpperCase());
    const amount = (await app.page.locator(`${row}//div[@col-id="totaliteminvoice"]`).first().innerText().catch(() => '')).trim();
    expect(os.num(amount), `the return amount is ${TOTAL.toFixed(2)} (${TAXABLE} + 12% GST)`).toBe(TOTAL);
  });

  await test.step('11. Open Accounting Trans. > Debit Note and search the same Dr. Note number', async () => {
    await debitNoteList(app);
    await app.click('input[placeholder="Search here.."]');
    await app.fill('input[placeholder="Search here.."]', drNo, { note: `Search ${drNo}` });
    await app.sleep(2.5);
    // seen live (sheet): 'DN00001 Not Found!' - a purchase return does not create an accounting Debit Note voucher
    await app.waitText(`${drNo} Not Found`, { note: "'<Dr. Note> Not Found!'" });
    expect(await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="voucherNo" and normalize-space(.)="${drNo}"]]`).count(),
      'the Debit Note Voucher List has no row with the Dr. Note number').toBe(0);
  });

  await test.step('12. Open Report > Combined Report > Books of Account > Debit Note for today', async () => {
    await os.home(app);
    await app.click('xpath=//a[@title="Reports" and starts-with(@id,"menu-9-")]', { note: 'Side menu: Reports (Combined Report)' });
    await app.waitText('Books of Account');
    await app.sleep(2);
    await app.click('xpath=//*[normalize-space()="Books of Account"]/following::a[normalize-space()="Debit Note"][1]', { note: 'Books of Account > Debit Note' });
    await app.waitText('Books of Account : Debit Note');
    await app.sleep(3);
    // the sheet asks only to RECORD this (no expected value): the finding is written to the step log
    const inBook = await app.page.locator(`xpath=//div[@role="row"][.//div[normalize-space(.)="${drNo}"]]`).count();
    await app.note(`FINDING: the purchase return ${drNo} ${inBook ? 'IS' : 'is NOT'} listed in the Debit Note Book for today`);
    await app.screenshot('TC_PUR_061_debit_note_book');
  });

  await test.step('13. Delete the return afterwards (row menu > Delete > Yes)', async () => {
    await deleteReturn(app, drNo);
    await returnList(app);
    expect(await app.page.locator(`xpath=${pur.listRow(drNo)}`).count(), `Dr. Note ${drNo} is gone from the list`).toBe(0);
  });

  await os.home(app);
});
