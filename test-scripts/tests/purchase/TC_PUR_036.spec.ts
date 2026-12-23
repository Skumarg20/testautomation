// TC_PUR_036: Large amounts and odd paise (rounding), qty with decimals   (P2; scenario PRD-17)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML had no steps).
// Selectors: purchase bill / manual return / Mode Of Payment from lib/outstandingMoreSteps.ts (FE_OS_041/042, live
// 14-Dec-2026) and accounting/TC_ACC_060; footer 'Invoice Value' as lib/purchaseSteps.invoiceValue.
// Test data the script makes itself: a NEW supplier QA_Supp_PUR036_<time> (made in the purchase's Select Party window,
// then a registered dealer with a test GSTIN via lib/testData.ensureSupplierGstin so 18% GST applies) and a purchase
// bill of 5 x QA_Item_GST18 @ 100 from it (stock "at least 3" for 2.5 + 0.333). QA_Item_GST18 is created by
// lib/testData.ensureItem when missing. The sheet's QA_Supplier_Reg is replaced by the new supplier.
// Expected figures, worked from the sheet: row 1 = 2.5 x 123456.79 = 308641.975 -> 308641.98; row 2 = 0.333 x 99.99 =
// 33.29667 -> 33.30; GST 18% per row = 55555.56 + 5.99; Bill Value = 308675.28 + 55561.55 = 364236.83, within 0.99
// (round-off line at most 0.99).
// Data notes: company QA GST Billing General (os.COMPANY). If the item's unit takes no decimals, the sheet accepts a
// refusal WITH a message (then nothing is saved). The saved return is deleted at the end.
// Destructive: saves a purchase bill and (when the decimals are taken) a return, deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, ensureSupplierGstin, itemStock } from '../../lib/testData';

const RETURN_LIST = 'Purchase Return debit Note List';
const ITEM = 'QA_Item_GST18';
const L1 = { qty: 2.5, rate: 123456.79, amount: 308641.98, gst: 55555.56 };
const L2 = { qty: 0.333, rate: 99.99, amount: 33.3, gst: 5.99 };
const EXACT_TOTAL = +(L1.amount + L2.amount + L1.gst + L2.gst).toFixed(2);   // 364236.83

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
test('Large amounts, odd paise and decimal qty in a purchase return → new registered supplier + 5 x QA_Item_GST18 → Manual return: 2.5 x 123456.79 = 308641.98 and 0.333 x 99.99 = 33.30 → GST 18% per row, Bill Value within 0.99 of 364236.83 → End, End, SAVE → reopened: the same amounts; decimal qty kept (or refused with a message), no crash',
  { tag: ['@TC_PUR_036', '@p2', '@purchase', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_036', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_PUR036');
  let drNo = '';
  let decimals = true;
  let shown = 0;
  let row1 = '';
  let row2 = '';

  await ensureItem(app, ITEM);
  await buyStock(app, supplier, os.freshName('QA036'), ITEM, 5, 100);
  await ensureSupplierGstin(app, supplier, 'QA_Supplier', runPan());
  const toasts = os.watchToasts(app);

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

  await test.step("6-7. Click the Product cell of row 1; in 'Select Item' type QA_Item_GST18 in Search and click the row; type Quantity 2.5, press Enter, type Rate 123456.79, press Enter", async () => {
    await returnLine(app, 0, ITEM, L1.qty, L1.rate);
    const q = (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]').innerText().catch(() => '')).trim();
    decimals = os.num(q) === L1.qty;
    await app.note(`Row 1 quantity shows '${q}' (decimal qty ${decimals ? 'kept' : 'NOT kept'})`);
    if (!decimals) {
      const said = await saidNow(app, toasts);
      expect(said, 'a qty with decimals is refused WITH a message (the unit has no decimals)').toMatch(/decimal|whole|integer|quantity/i);
    }
  });

  await test.step('8. Add row 2: same item, Quantity 0.333, Rate 99.99', async () => {
    if (!decimals) return;   // refused with a message (step 6-7): nothing more can be entered as the sheet asks
    await returnLine(app, 1, ITEM, L2.qty, L2.rate);
  });

  await test.step('9. Look at each row Amount, the GST columns and the Bill Value', async () => {
    if (!decimals) return;
    row1 = await lineText(app, 0);
    row2 = await lineText(app, 1);
    expect(row1, `row 1 amount = ${L1.amount.toFixed(2)} (2.5 x 123456.79 = 308641.975)`).toContain(L1.amount.toFixed(2));
    expect(row2, `row 2 amount = ${L2.amount.toFixed(2)} (0.333 x 99.99 = 33.29667 shown to 2 decimals)`).toContain(L2.amount.toFixed(2));
    shown = await billValue(app);
    expect(Math.abs(shown - EXACT_TOTAL), `Bill Value with GST 18% per row is ${EXACT_TOTAL} (round-off at most 0.99)`).toBeLessThanOrEqual(0.99);
    expect(await saidNow(app, toasts), 'no error').not.toMatch(/error|went wrong|NaN|Infinity/i);
  });

  await test.step('10. Press End (focus goes to Bill Value), press End again', async () => {
    if (!decimals) return;
    await endEnd(app, toasts);
  });

  await test.step("11. In the 'Mode Of Payment' window click SAVE", async () => {
    if (!decimals) { await os.home(app); return; }
    expect(await mopSave(app, toasts), 'the return is saved').toMatch(/Debit Note saved successfully/i);
    await os.home(app);
  });

  await test.step('12. Open the saved return from the list and compare the amounts', async () => {
    if (!decimals) return;
    await openReturn(app, drNo);
    const again1 = await lineText(app, 0);
    const again2 = await lineText(app, 1);
    expect(again1, 'reopened row 1: the same amount').toContain(L1.amount.toFixed(2));
    expect(again2, 'reopened row 2: the same amount').toContain(L2.amount.toFixed(2));
    expect(again1, 'reopened row 1: decimal qty 2.5 kept').toMatch(/(^|[^\d.])2\.50*(\D|$)/);
    expect(again2, 'reopened row 2: decimal qty 0.333 kept').toMatch(/0\.333/);
    expect(await billValue(app), 'Bill Value is rounded the same way after reopening').toBe(shown);
    await os.home(app);
  });

  // clean-up: the saved return is deleted
  if (decimals) await deleteReturn(app, drNo);
  await os.home(app);
});
