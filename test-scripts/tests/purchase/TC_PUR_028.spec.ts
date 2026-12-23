// TC_PUR_028: Bill-wise rate difference in a return (new rate per product, GST 18%, qty 10, rate 869)   (P2; scenario PRD-09)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run: a Manual return of the shared
// QA_Supplier, no earlier bill) is overwritten.
// Selectors: purchase bill / return / Mode Of Payment from lib/outstandingMoreSteps.ts (FE_OS_041/042, live 14-Dec-2026);
// 'Single' bill return (#txtbillNo, #ok, 'Loading Bills') from accounting/TC_ACC_060 and purchase/TC_PUR_020 (passed);
// return list Amount column 'totaliteminvoice' from purchase/TC_PUR_030 (passed).
// Test data the script makes itself: a NEW supplier QA_Supp_PUR028_<time> (made in the purchase's Select Party window,
// then a registered dealer with a test GSTIN via lib/testData.ensureSupplierGstin) and the "earlier purchase bill at a
// higher rate": 10 x QA_Item_GST18 @ 1000 (Invoice No. QA028_<time>). QA_Item_GST18 is created by
// lib/testData.ensureItem when missing. The sheet's QA_Supplier_Reg is replaced by the new supplier.
// QUESTION: the sheet names a "bill-wise / rate-difference option" in the bill-details window (UNVERIFIED in its refs;
//   Purchase > Price Diff. D/N is a separate screen). The bill-wise choice of that window, 'Single' + the earlier bill,
//   is used and the new rate 869 is typed on the row. Which option name is meant?
// Data notes: company QA GST Billing General (os.COMPANY, as the YAML). Rounding: the sheet allows 10254.20 or 10254.
// Destructive: saves a purchase bill and a return; the return is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, ensureItemTax, ensureSupplierGstin, itemStock } from '../../lib/testData';

const RETURN_LIST = 'Purchase Return debit Note List';
const ITEM = 'QA_Item_GST18';
const QTY = 10;
const OLD_RATE = 1000;
const NEW_RATE = 869;
const AMOUNT = QTY * NEW_RATE;                         // 8690.00
const GST = +(AMOUNT * 0.18).toFixed(2);               // 1564.20
const TOTAL = +(AMOUNT + GST).toFixed(2);              // 10254.20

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


/** Sheet steps 1-3 of every return: list -> Create/F2 -> 'Select Party' -> `supplier` (Enter) -> 'Bill Details' window. */
async function startReturn(app: App, supplier: string): Promise<void> {
  await returnList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.sleep(1);
}

/** Sheet step 4: Party Name = `supplier`, Entry Date = today, a proposed Dr. Note number (read from the page: the
 *  Bill Details window is open over the header). */
async function checkHeader(app: App, supplier: string): Promise<void> {
  expect(await inputValue(app, '[formcontrolname="ledgerName"]'), 'Party Name is the supplier').toBe(supplier);
  expect(await inputValue(app, 'input[id^="txtbillDate"]'), 'Entry Date is today').toBe(os.todayDash());
  expect(await inputValue(app, '[formcontrolname="entryNo"]'), 'Dr. Note shows the next number').toMatch(/\S/);
}

/** Bill Details: Return of bill = Manual, Ok. */
async function manualReturn(app: App): Promise<void> {
  await app.select('#returnOfBill', 'Manual', { note: 'Return of bill = Manual' });
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
}

/** Own Dr. Note No. (live 14-Dec-2026, FE_OS_042: the proposed DN00001 already existed: 'Bill No. Already Exists!'). */
async function ownDrNo(app: App): Promise<string> {
  const given = `DN${Date.now().toString().slice(-7)}`;
  await app.fill('[formcontrolname="entryNo"]', given, { note: `Dr. Note No. ${given} (own number)` });
  // live 19-Dec-2026 (TC_PUR_028 run 1, fail_step_176): with the bill's items loaded, leaving a changed Dr. Note No. asks
  // 'Change Dr. Note? Are you sure want to change Dr. Note.' (Yes / No): confirm Yes so the new number is kept.
  await app.press('Enter', { target: '[formcontrolname="entryNo"]', note: 'Leave the Dr. Note No.' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Change Dr. Note', note: "Change Dr. Note? -> Yes" });
  await app.sleep(1);
  return app.readValue('[formcontrolname="entryNo"]', 'drNo', { note: 'Dr. Note No.' });
}

/** Text of the open windows and of the toasts seen (what the app said). */
async function saidNow(app: App, toasts: () => Promise<string>): Promise<string> {
  return `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
}

/** Footer 'Invoice Value' (Bill Value) of the open document, as a number. */
async function billValue(app: App): Promise<number> {
  const t = await app.page.locator('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")]').first().innerText().catch(() => '');
  await app.note(`Invoice Value: ${t.trim()}`);
  return os.num(t);
}

/** Text of grid line `row` of the open document, commas removed (e.g. '... 8690.00 ...'). */
async function lineText(app: App, row: number): Promise<string> {
  const t = await app.page.locator(`xpath=(//div[@role="row"][@row-index="${row}"][.//div[@col-id="itemLinkID"]])[1]`).innerText().catch(() => '');
  return t.replace(/,/g, '').replace(/\s+/g, ' ');
}

/** Purchase > Return list -> the Dr. Note row -> Enter (pencil as the fallback): the saved return opens. */
async function openReturn(app: App, no: string): Promise<void> {
  await returnList(app);
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2.5);
  const row = pur.listRow(no);
  await app.click(`xpath=${row}//div[@col-id="tmp_LedgerName"]`, { note: `Row of Dr. Note ${no}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Enter on the row' });
  await app.sleep(4);
  await app.click(`xpath=${row}//button[contains(@class,"edit")]`, { optional: true, unlessText: 'Invoice Value', note: 'Pencil (when Enter did not open it)' });
  await app.sleep(4);
  await os.okAlerts(app);
  await app.assertValue('[formcontrolname="entryNo"]', no, { note: `Dr. Note ${no} is open` });
}

/** Amount column of the list row of `no` (Purchase > Return list open). */
async function listAmount(app: App, no: string): Promise<number> {
  return os.num(await app.page.locator(`xpath=${pur.listRow(no)}//div[@col-id="totaliteminvoice"]`).first().innerText().catch(() => ''));
}

/** Bill Details: Return of bill = Single, Bill No. `inv` -> OK -> 'Loading Bills' item window -> all items -> Ok
 *  (accounting/TC_ACC_060; the window ids #txtbillNo / #ok from purchase/TC_PUR_020, passed 19-Nov-2026). */
async function singleBillReturn(app: App, inv: string, item: string): Promise<void> {
  await app.select('#returnOfBill', 'Single', { note: 'Return of bill = Single' });
  await app.sleep(1);
  await app.fill('#txtbillNo', inv, { insideModal: true, note: `Bill No. ${inv}` });
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true, note: 'OK' });
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row" and contains(.,"${item}")]`, { note: `the bill's item ${item} is offered` });
  await app.click('xpath=//ngb-modal-window//div[contains(@class,"ag-header")]//span[contains(@class,"checkbox")]', { optional: true, insideModal: true, note: 'Select all items (when not already selected)' });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true, note: 'OK' });
  await app.sleep(2);
}
test('Bill-wise rate difference in a purchase return → new registered supplier + earlier bill 10 x QA_Item_GST18 @ 1000 → Purchase > Return, bill-wise (Single) on that bill → rate 869, qty 10 → row 8690.00, GST 18% 1564.20, total 10254.20 (10254 rounded) → End, End, SAVE → success message, listed with about 10254 (no silent failure, MBC-5885)',
  { tag: ['@TC_PUR_028', '@p2', '@purchase', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_028', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_PUR028');
  const inv = os.freshName('QA028');
  let drNo = '';

  // precondition: QA_Item_GST18 bought earlier from the supplier at a higher rate (made here)
  await ensureItem(app, ITEM);
  // live 19-Dec-2026 (run 4 + item probe): QA_Item_GST18 here had Tax Category 'GST Sale - 12%' (ensureItem takes the
  // first category of the list when it creates an item), and the return charged CGST 521.40 + SGST 521.40 (12%).
  // The return takes the rate from the item master, so the item is made GST 18% before the earlier bill.
  await ensureItemTax(app, ITEM, 'GST Sale - 18%');
  await buyStock(app, supplier, inv, ITEM, QTY, OLD_RATE);
  await ensureSupplierGstin(app, supplier, 'QA_Supplier', runPan());

  await test.step("1-3. Open Purchase > Return ('Purchase Return debit Note List', filter Today); click Create/F2 ('Select Party' opens); type QA_Supplier_Reg in the search box and pick it with Enter", async () => {
    await startReturn(app, supplier);
  });

  await test.step('4. Check the header: Party Name = QA_Supplier_Reg, Entry Date = today, Dr. Note shows the next number (e.g. DN00001); note the Dr. Note number', async () => {
    await checkHeader(app, supplier);
  });

  await test.step('5. In the bill-details window choose the bill-wise / rate-difference option and pick the earlier purchase bill of QA_Item_GST18', async () => {
    await singleBillReturn(app, inv, ITEM);   // QUESTION at the top: option name
    drNo = await ownDrNo(app);
  });

  await test.step('6. On the item row type the new rate 869 for the product and Quantity 10', async () => {
    // grid order: Qty -> Free -> Rate
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Quantity of the item row' });
    await app.sleep(1);
    await pur.cellAt(app, 0, 'quantity', QTY);
    await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free: none' });
    await app.sleep(1);
    await pur.cellAt(app, 0, 'salePurchaseRate', NEW_RATE);
    await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    await app.press('Enter', { note: 'Next cell' });
    await app.sleep(2);
  });

  await test.step('7. Look at the Amount of the row (8690.00) and the tax (GST 18% = 1564.20)', async () => {
    expect(await lineText(app, 0), `row amount = ${NEW_RATE} x ${QTY} = ${AMOUNT.toFixed(2)}`).toContain(AMOUNT.toFixed(2));
    const page = (await app.page.locator('body').innerText()).replace(/,/g, '');
    const half = (GST / 2).toFixed(2);
    // live 19-Dec-2026 (run 2): the Tax Info box reads 'CGST 9.00% : 782.10' - the rate's digits broke the old [^\\d] gap.
    // Allow the rate between the tax name and the amount (up to 40 characters, any line break).
    const split = new RegExp(`CGST[\\s\\S]{0,40}?\\b${half.replace('.', '\\.')}\\b`).test(page) && new RegExp(`SGST[\\s\\S]{0,40}?\\b${half.replace('.', '\\.')}\\b`).test(page);
    const igst = new RegExp(`IGST[\\s\\S]{0,40}?\\b${GST.toFixed(2).replace('.', '\\.')}\\b`).test(page);
    // run 3 still did not match: log what the tax area really says, and keep a picture of it
    const taxText = (page.match(/(CGST|SGST|IGST)[\s\S]{0,60}/g) || []).map((t) => t.replace(/\s+/g, ' ')).slice(0, 6).join(' | ');
    await app.note(`Tax text on the return: ${taxText || '(no CGST/SGST/IGST text found)'}`);
    await app.screenshot('TC_PUR_028_tax');
    expect(split || igst, `GST 18% = ${GST.toFixed(2)} (CGST ${half} + SGST ${half}, or IGST ${GST.toFixed(2)})`).toBe(true);
  });

  await test.step('8. Look at the Bill Value / total', async () => {
    const v = await billValue(app);
    expect([TOTAL, Math.round(TOTAL)], `total = ${TOTAL.toFixed(2)} (${Math.round(TOTAL)} if the bill is rounded off)`).toContain(v);
  });

  const toasts = os.watchToasts(app);
  await test.step('9. Press End (focus goes to Bill Value), press End again', async () => {
    await endEnd(app, toasts);
  });

  await test.step("10. In the 'Mode Of Payment' window click SAVE", async () => {
    const said = await mopSave(app, toasts);
    expect(said, 'save shows a success message (it must NOT fail silently, MBC-5885)').toMatch(/Debit Note saved successfully/i);
    await os.home(app);
  });

  await test.step('11. Search the list for the Dr. Note number', async () => {
    await returnList(app);
    await app.fill('#SearchBox >> visible=true', drNo, { note: `Search ${drNo}` });
    await app.sleep(2.5);
    await app.assertVisible(`xpath=${pur.listRow(drNo)}`, { note: `Dr. Note ${drNo} is listed` });
    const amt = await listAmount(app, drNo);
    await app.note(`List amount of ${drNo}: ${amt}`);
    expect(Math.abs(amt - TOTAL), `the return is listed with amount about ${Math.round(TOTAL)}`).toBeLessThanOrEqual(0.5);
  });

  // clean-up: the return is deleted
  await deleteReturn(app, drNo);
});
