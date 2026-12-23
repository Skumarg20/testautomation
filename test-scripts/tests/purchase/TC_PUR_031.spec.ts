// TC_PUR_031: Modify a saved return (change qty) then check stock   (P2; scenario PRD-12)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML had no steps).
// Selectors: purchase bill / manual return / Mode Of Payment / list row menu from lib/outstandingMoreSteps.ts (FE_OS_041/
// 042, live 14-Dec-2026) and accounting/TC_ACC_060; return list Amount column 'totaliteminvoice' from purchase/TC_PUR_030
// (passed 19-Nov-2026); open a saved document from its list row (Enter, pencil fallback) as lib/purchaseSteps.openBill.
// Test data the script makes itself: a NEW supplier QA_Supp_PUR031_<time> (made in the stock purchase's Select Party
// window, then a registered dealer with a test GSTIN via lib/testData.ensureSupplierGstin so 12% GST applies) and a
// purchase bill of 10 x QA_Item_GST12 @ 100 from it (the stock that is returned). QA_Item_GST12 is created by
// lib/testData.ensureItem when missing. The sheet's QA_Supplier_Reg is replaced by the new supplier.
// Data notes: company QA GST Billing General (os.COMPANY). The stock is read in the Item List (lib/testData.itemStock).
// Each return gets its own Dr. Note No. (live 14-Dec-2026: the proposed DN00001 already existed).
// Destructive: saves a purchase bill and a purchase return; the return is deleted at the end (stock back).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, ensureSupplierGstin, itemStock } from '../../lib/testData';

const RETURN_LIST = 'Purchase Return debit Note List';
const ITEM = 'QA_Item_GST12';
const RATE = 100;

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
    // live 21-Dec-2026 run: a window was open after the qty change, the loop stopped before any F10 and nothing was
    // saved - stop only for a window of the save itself, otherwise note it and press F10 anyway
    const win = (await om.windowsText(app)).replace(/\s+/g, ' ').trim();
    if (win && /Mode Of Payment|Bill Adjustment|Proceed|Confirmation|Want to proceed/i.test(win)) break;
    if (win) { await app.note(`End/End: window open before F10: ${win.slice(0, 160)}`); await app.screenshot(`TC_PUR_031_endend_${i}`); }
    if (/Debit Note (saved|updated) successfully/i.test(await toasts())) break;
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
test('Modify a saved return (change qty) then check stock → new registered supplier + stock of QA_Item_GST12 → return 3 x 100 saved, stock 3 lower → reopen it (qty 3), change Quantity to 1, End, End, SAVE → same Dr. Note with 100.00 + 12% = 112.00, no second row, stock only 1 lower',
  { tag: ['@TC_PUR_031', '@p2', '@purchase', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_031', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_PUR031');
  let drNo = '';
  let start: number | null = null;

  await ensureItem(app, ITEM);
  await buyStock(app, supplier, os.freshName('QA031'), ITEM, 10, RATE);
  await ensureSupplierGstin(app, supplier, 'QA_Supplier', runPan());
  start = await itemStock(app, ITEM);
  expect(start, `the stock of ${ITEM} is read before the return`).not.toBeNull();

  await test.step("1-3. Open Purchase > Return ('Purchase Return debit Note List'); click Create/F2 ('Select Party' opens); type QA_Supplier_Reg in the search box and pick it with Enter", async () => {
    await startReturn(app, supplier);
  });

  await test.step('4. Check the header: Party Name = QA_Supplier_Reg, Entry Date = today, Dr. Note shows the next number (e.g. DN00001); note the Dr. Note number', async () => {
    await checkHeader(app, supplier);
  });

  await test.step('5. In the bill-details window set Return of bill = Manual', async () => {
    await manualReturn(app);
    drNo = await ownDrNo(app);
  });

  await test.step("6-7. Click the Product cell of row 1; in 'Select Item' type QA_Item_GST12 in Search and click the row; type Quantity 3, press Enter, type Rate 100, press Enter", async () => {
    await returnLine(app, 0, ITEM, 3, RATE);
  });

  const toasts = os.watchToasts(app);
  await test.step('8. Press End (focus goes to Bill Value), press End again', async () => {
    await endEnd(app, toasts);
  });

  await test.step("9. In the 'Mode Of Payment' window click SAVE", async () => {
    const said = await mopSave(app, toasts);
    await os.home(app);
    if (!/Debit Note saved successfully/i.test(said)) {
      // live 22-Dec-2026: the save can go through at the Bill Adjustment step, its message gone before this step looks,
      // and the next return's party list opens - then the return list is the evidence that it was saved
      await returnList(app);
      await app.fill('#SearchBox >> visible=true', drNo, { optional: true, note: `Search ${drNo}` });
      await app.sleep(2.5);
      const listed = await app.page.locator(`xpath=${pur.listRow(drNo)}`).count();
      await app.note(`no save message seen; Dr. Note ${drNo} in the Purchase Return list: ${listed}`);
      expect(listed, 'the return is saved (listed in Purchase > Return)').toBeGreaterThan(0);
      await os.home(app);
    }
  });

  await test.step('10. Check stock of QA_Item_GST12: it is 3 lower', async () => {
    expect(await itemStock(app, ITEM), 'the stock is 3 lower').toBe(start! - 3);
  });

  await test.step('11. Open Purchase > Return, search the Dr. Note number and press Enter / double click the row to open it', async () => {
    await openReturn(app, drNo);
    expect(await lineText(app, 0), `the return opens with the saved line ${ITEM}`).toContain(ITEM);
    await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"3")]', { note: 'the saved line has qty 3' });
  });

  const t2 = os.watchToasts(app);
  await test.step('12. Click Modify (if shown) and change Quantity from 3 to 1', async () => {
    await app.click('role=button:F3 Modify', { optional: true, note: 'Modify (if shown)' });
    await app.sleep(2);
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { optional: true, note: 'Quantity of line 1' });
    await pur.cellAt(app, 0, 'quantity', 1);
    await app.sleep(1.5);
  });

  await test.step("13. Press End, End, then SAVE in 'Mode Of Payment'", async () => {
    await endEnd(app, t2);
    if (/Mode Of Payment/i.test(await om.windowsText(app))) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: "'Mode Of Payment': SAVE" });
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
    }
    const said = await toastLike(app, t2, /Debit Note (saved|updated) successfully/i, 20000);
    await app.note(`Modify save: ${said || '(no toast)'}`);
    expect(said, 'the modified return is saved').toMatch(/Debit Note (saved|updated) successfully/i);
    await os.home(app);
  });

  await test.step('14. Check the list row amount and the item stock again', async () => {
    await returnList(app);
    expect(await app.page.locator(`xpath=${pur.listRow(drNo)}`).count(), 'the list shows the same Dr. Note number once').toBe(1);
    expect(await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and translate(normalize-space(.),"abcdefghijklmnopqrstuvwxyz","ABCDEFGHIJKLMNOPQRSTUVWXYZ")="${supplier.toUpperCase()}"]]`).count(),
      'no second return row of the supplier is created').toBe(1);
    expect(await listAmount(app, drNo), 'amount for qty 1: 100.00 + 12% GST = 112.00').toBe(112);
    expect(await itemStock(app, ITEM), 'the stock is now only 1 lower than the starting stock (not 3, not 4)').toBe(start! - 1);
  });

  // clean-up: the return is deleted (the stock goes back)
  await deleteReturn(app, drNo);
});
