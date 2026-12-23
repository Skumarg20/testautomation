// TC_PUR_042: Return total reconciles across the return, the supplier ledger and the purchase/GST report   (P2; scenario PRD-23)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run, shared QA_Supplier) is overwritten.
// Selectors: purchase bill / manual return / Mode Of Payment from lib/outstandingMoreSteps.ts (FE_OS_041/042, live
// 14-Dec-2026) and accounting/TC_ACC_060; Ledger Master closing balance from lib/outstandingMoreSteps.ledgerBalance;
// GSTR-3B (Reports > Statutory Report > GSTR-3B, 'GST RETURN 3B' window, #filterType month, #btn-OK, 'All other ITC'
// row, col-ids CentralTax / StateUtTax) from gst/TC_CACC_078 (passed 18-Nov-2026).
// Test data the script makes itself: a NEW supplier QA_Supp_PUR042_<time> (made in the stock purchase's Select Party
// window, then a registered dealer with a test GSTIN via lib/testData.ensureSupplierGstin, as the refs ask: "use a
// registered supplier") and stock of QA_Item_GST12 bought from it (10 @ 100). The sheet's QA_Supplier_Reg is replaced.
// QUESTION: the sheet's "purchase taxable value falls by 200.00" names no report/column (refs: UNVERIFIED, pack Q8); the
//   input tax is checked in GSTR-3B (Eligible ITC, All other ITC) and in the CGST Input / SGST Input ledgers; the taxable
//   value is not read. Which report and column hold it?
// Data notes: company QA GST Billing General (os.COMPANY, as the YAML). Expected 224.00 = 2 x 100 + 12% (CGST 12 + SGST 12).
// Destructive: saves a purchase bill and a return; the return is kept until the end, then deleted.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, ensureSupplierGstin, itemStock } from '../../lib/testData';

const RETURN_LIST = 'Purchase Return debit Note List';
import { MONTHS } from '../../lib/render';

const ITEM = 'QA_Item_GST12';
const QTY = 2;
const RATE = 100;
const TAXABLE = QTY * RATE;                    // 200.00
const TAX = +(TAXABLE * 0.12).toFixed(2);      // 24.00
const TOTAL = TAXABLE + TAX;                   // 224.00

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
  await app.waitText('Mode Of Payment');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: "'Mode Of Payment': SAVE" });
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
/** Ledger Master balance, signed: `drPlus` -> Dr is +, Cr is - (else the other way round). */
async function balance(app: App, ledger: string, drPlus: boolean): Promise<number> {
  const b = await om.ledgerBalance(app, ledger);
  const n = os.num(b);
  return /Dr/i.test(b) === drPlus ? n : -n;
}

/** GSTR-3B of this month: Eligible ITC 'All other ITC' Central / State tax. */
async function gstr3bItc(app: App): Promise<{ cgst: number; sgst: number }> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Item List (any screen with the side menu)' });
  await app.waitText('Item List');
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Side menu: Report' });
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-3B', { exact: true });
  await app.waitText('GST RETURN 3B');
  await app.select('#filterType', MONTHS[new Date().getMonth()], { insideModal: true, note: 'this month' });
  await app.click('#btn-OK', { insideModal: true });
  await app.waitText('Eligible ITC');
  await app.sleep(3);
  const row = '//div[@role="row"][.//p[contains(@title,"All other ITC")]]';
  const cgst = os.num(await app.readValue(`xpath=${row}//div[@col-id="CentralTax"]`, 'b3_cgst'));
  const sgst = os.num(await app.readValue(`xpath=${row}//div[@col-id="StateUtTax"]`, 'b3_sgst'));
  await os.home(app);
  return { cgst, sgst };
}

test('Return total reconciles across the return, the supplier ledger and the GST report → new registered supplier + stock → Manual return 2 x 100: Bill Value 224.00 → SAVE → list Amount 224.00 = supplier balance down by 224.00 = input tax down by CGST 12.00 + SGST 12.00 (GSTR-3B ITC and the input ledgers)',
  { tag: ['@TC_PUR_042', '@p2', '@purchase', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_042', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_PUR042');
  let drNo = '';

  // preconditions: stock from a registered supplier; note the supplier balance and this month's input tax
  await ensureItem(app, ITEM);
  await buyStock(app, supplier, os.freshName('QA042'), ITEM, 10, RATE);
  await ensureSupplierGstin(app, supplier, 'QA_Supplier', runPan());
  const supBefore = await balance(app, supplier, false);        // payable (Cr) as +
  const cgstLedBefore = await balance(app, 'CGST Input', true);  // input tax (Dr) as +
  const sgstLedBefore = await balance(app, 'SGST Input', true);
  const itcBefore = await gstr3bItc(app);
  await app.note(`Before: supplier ${supBefore} Cr, CGST Input ${cgstLedBefore}, SGST Input ${sgstLedBefore}, 3B ITC ${JSON.stringify(itcBefore)}`);

  await test.step("1-3. Open Purchase > Return ('Purchase Return debit Note List', filter Today); click Create/F2 ('Select Party' opens); type QA_Supplier_Reg in the search box and pick it with Enter", async () => {
    await startReturn(app, supplier);
  });

  await test.step('4. Check the header: Party Name = QA_Supplier_Reg, Entry Date = today, Dr. Note shows the next number (e.g. DN00001); note the Dr. Note number', async () => {
    await checkHeader(app, supplier);
  });

  await test.step('5. In the bill-details window set Return of bill = Manual', async () => {
    await manualReturn(app);
    drNo = await ownDrNo(app);
  });

  await test.step("6-7. Click the Product cell of row 1; in 'Select Item' type QA_Item_GST12 in Search and click the row; type Quantity 2, press Enter, type Rate 100, press Enter", async () => {
    await returnLine(app, 0, ITEM, QTY, RATE);
  });

  await test.step('8. Note Bill Value (expected 224.00 = 200 + 12% GST 24.00)', async () => {
    expect(await billValue(app), `Bill Value ${TOTAL.toFixed(2)} = ${TAXABLE} + 12% GST ${TAX.toFixed(2)}`).toBe(TOTAL);
  });

  const toasts = os.watchToasts(app);
  await test.step('9. Press End (focus goes to Bill Value), press End again', async () => {
    await endEnd(app, toasts);
  });

  await test.step("10. In the 'Mode Of Payment' window click SAVE", async () => {
    expect(await mopSave(app, toasts), 'the return is saved').toMatch(/Debit Note saved successfully/i);
    await os.home(app);
  });

  await test.step('11. Open the supplier ledger of QA_Supplier_Reg for today', async () => {
    const after = await balance(app, supplier, false);
    expect(+(supBefore - after).toFixed(2), `the supplier is debited ${TOTAL.toFixed(2)}: balance payable falls by ${TOTAL.toFixed(2)}`).toBe(TOTAL);
  });

  await test.step('12. Open the GST report for this month (GSTR-3B / purchase register) and look at input tax', async () => {
    const itc = await gstr3bItc(app);
    await app.note(`After: 3B ITC ${JSON.stringify(itc)}`);
    expect(+(itcBefore.cgst - itc.cgst).toFixed(2), 'input CGST falls by 12.00 in the GST report').toBe(TAX / 2);
    expect(+(itcBefore.sgst - itc.sgst).toFixed(2), 'input SGST falls by 12.00 in the GST report').toBe(TAX / 2);
    expect(+(cgstLedBefore - (await balance(app, 'CGST Input', true))).toFixed(2), 'CGST Input ledger falls by 12.00').toBe(TAX / 2);
    expect(+(sgstLedBefore - (await balance(app, 'SGST Input', true))).toFixed(2), 'SGST Input ledger falls by 12.00').toBe(TAX / 2);
  });

  await test.step('13. Open Purchase > Return list and read the Amount of the row', async () => {
    await returnList(app);
    // all three figures agree: list amount = ledger change (step 11) = taxable 200 + input tax 24 (step 12)
    expect(await listAmount(app, drNo), `Return list Amount = ${TOTAL.toFixed(2)}`).toBe(TOTAL);
  });

  // clean-up: the return is deleted
  await deleteReturn(app, drNo);
});
