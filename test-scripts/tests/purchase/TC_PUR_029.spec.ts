// TC_PUR_029: F2 old/new GST rate update in purchase return debit note   (P2; scenario PRD-10; Jira MBC-17528)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML had no steps).
// Selectors: purchase bill / return / Single bill window from lib/outstandingMoreSteps.ts, accounting/TC_ACC_060 and
// purchase/TC_PUR_020 (passed); 'GST Summary' Save from lib/purchaseSteps.gstSummarySave (live 15-Dec-2026); Create Item
// fields (#txtProduct, #unit, #hsn, #taxxCategory, #txtcompName) from lib/testData.ensureItem and masters/TC_CHEM_083
// (live 11-Dec-2026); Modify Item (F3, 'Modify Item') from masters/TC_GRBI_147.
// Test data the script makes itself (the shared QA_Item_GST12 is NOT changed - its GST change would hit other cases):
//   - a NEW item QA_Itm029_<time> with GST 12% (Create Item, Tax Category with 12%);
//   - a NEW supplier QA_Supp_PUR029_<time>, made a registered dealer with a test GSTIN (lib/testData.ensureSupplierGstin);
//   - a purchase bill of 5 x that item @ 100 from it (12% GST), then the item's GST is changed to 18% in Master > Item.
// QUESTION: the F2 window's title and buttons are UNVERIFIED (sheet refs); the window is found as the newest window after
//   F2, its old/new rates by the text 12 / 18, and the new rate by a control whose text has 'New' or '18'. Names?
// Data notes: company QA GST Billing General (os.COMPANY). The return is left with Esc, unsaved (sheet step 10).
// Destructive: creates an item and a supplier, saves a purchase bill; no return is saved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, ensureSupplierGstin, itemStock } from '../../lib/testData';

const RETURN_LIST = 'Purchase Return debit Note List';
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
/** In the open Tax Category list: the row with `pct`% GST, Enter. */
async function pickTax(app: App, pct: number): Promise<void> {
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  // live 19-Dec-2026 (run 1, fail_step_24): Space opens a DROP-DOWN under the box (GST Sale - 12% / 18% / 28% ...), not a
  // window grid. Pick the visible entry whose own text is 'GST Sale - <pct>%' (the words may be split by ngb-highlight,
  // as in lib/serialSteps.pickItemGroup); the window grid of older builds stays as the fallback.
  const want = `GST Sale - ${pct}%`;
  const hit = await app.page.evaluate((w) => {
    const norm = (t: string) => t.replace(/\s+/g, ' ').trim().toLowerCase();
    const els = ([...document.querySelectorAll('body *')] as HTMLElement[]).filter((e) => !e.closest('ngb-modal-window')
      && norm(e.innerText || e.textContent || '') === norm(w) && e.getClientRects().length);
    const e = els.sort((a, b) => a.querySelectorAll('*').length - b.querySelectorAll('*').length)[0];
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, want);
  if (hit) {
    await app.note(`Tax Category drop-down: ${want}`);
    await app.page.mouse.click(hit.x, hit.y);
  } else {
    await app.click(`xpath=((//ngb-modal-window)[last()]//div[@role="row"][.//div[@col-id][contains(normalize-space(.),"${pct}%") or contains(normalize-space(.),"GST ${pct}") or normalize-space(.)="GST${pct}"]])[1]`,
      { insideModal: true, note: `Tax Category with GST ${pct}%` });
    await app.press('Enter');
  }
  await app.sleep(1.5);
  const tax = await app.readValue('#taxxCategory', 'tax_category');
  expect(tax, `the tax category is ${pct}%`).toContain(String(pct));
}

/** Create Item `name` (Unit PCS, first HSN, GST `pct`%, Company Others, no opening stock). */
async function createItem(app: App, name: string, pct: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) await app.fill('#txtItemCode', name.slice(0, 20), { note: 'Item Code' });
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await app.click('#unit', { note: 'Unit 1st' });
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await pickTax(app, pct);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Others' });
  await app.sleep(1.5);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Master > Item: `name` -> F3 Modify -> Tax Category with `pct`% -> Save. */
async function changeItemTax(app: App, name: string, pct: number): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.click(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${name}"]]//div[@col-id="Product"]`, { note: name });
  await app.press('F3', { note: 'Modify' });
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.click('#taxxCategory', { note: 'Tax Category' });
  await pickTax(app, pct);
  await app.click('xpath=//button[contains(normalize-space(.),"Save") or contains(normalize-space(.),"Update")]', { note: 'Save the item' });
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Confirm (when asked)' });
  await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'Opening', note: 'No opening stock (when asked)' });
  await os.home(app);
}

test('F2 old/new GST rate update in a purchase return debit note → new item bought at GST 12% from a new registered supplier, then its GST changed to 18% → Purchase > Return, Single on that bill → F2 on the item row shows the old 12% and the new 18% → new rate: the row tax becomes 18% and Bill Value recalculates → Esc: nothing saved',
  { tag: ['@TC_PUR_029', '@p2', '@purchase', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_029', createsData: true });
  await app.useCompany(os.COMPANY);
  const item = os.freshName('QA_Itm029');
  const supplier = os.freshName('QA_Supp_PUR029');
  const inv = os.freshName('QA029');
  let drNo = '';

  // preconditions: the item bought at 12% from a registered supplier, then its GST changed to 18% (made here)
  await createItem(app, item, 12);
  await os.home(app);
  await app.press('Alt+p', { note: 'Purchase Bill: its Select Party window creates the supplier' });
  await app.waitText('Select Party');
  await om.createSupplier(app, supplier);
  await os.home(app);
  await ensureSupplierGstin(app, supplier, 'QA_Supplier', runPan());
  {
    // purchase bill 5 x 100 at 12% (registered supplier: the 'GST Summary' window is saved too)
    await os.home(app);
    await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
    await app.waitText('Select Party');
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true });
    await app.press('Enter');
    await app.sleep(3);
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
    await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('Enter', { note: 'Invoice Date: today' });
    await app.sleep(2);
    await pur.closePendingWindow(app);
    await pur.itemLine(app, 0, item, 5, 0, RATE);
    expect(await billValue(app), 'the purchase is 500 + 12% GST = 560.00').toBe(560);
    // live 20-Dec-2026 (run 2): the own F10 loop stopped before the save. Use the shared live-proven save (TC_CPUR_041/075/
    // 076/078) and check the saved message as before.
    const toasts = os.watchToasts(app);
    await pur.savePurchaseBill(app);
    expect(await toastLike(app, toasts, /Purchase Bill saved successfully/i, 20000), 'the purchase bill is saved').toMatch(/Purchase Bill saved successfully/i);
    await os.home(app);
  }
  await changeItemTax(app, item, 18);

  await test.step("1-3. Open Purchase > Return ('Purchase Return debit Note List', filter Today); click Create/F2 ('Select Party' opens); type QA_Supplier_Reg in the search box and pick it with Enter", async () => {
    await startReturn(app, supplier);
  });

  await test.step('4. Check the header: Party Name = QA_Supplier_Reg, Entry Date = today, Dr. Note shows the next number (e.g. DN00001); note the Dr. Note number', async () => {
    await checkHeader(app, supplier);
    drNo = await inputValue(app, '[formcontrolname="entryNo"]');
  });

  await test.step('5. In the bill-details window choose Single and pick the earlier purchase bill', async () => {
    await singleBillReturn(app, inv, item);
    expect(await billValue(app), 'the bill line comes in at its old 12%: 500 + 60 = 560.00').toBe(560);
  });

  await test.step('6. Put the cursor on the QA_Item_GST12 row in the grid', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: `Row of ${item}` });
    await app.sleep(1);
  });

  let win = '';
  await test.step('7. Press F2', async () => {
    const before = await app.page.locator('ngb-modal-window:visible').count();
    await app.press('F2', { note: 'F2 on the item row' });
    await app.sleep(2.5);
    expect(await app.page.locator('ngb-modal-window:visible').count(), 'F2 on the item row opens the old / new GST rate window').toBeGreaterThan(before);
    win = ((await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
    await app.note(`F2 window: ${win.slice(0, 300)}`);
    await app.screenshot('TC_PUR_029_f2');
  });

  await test.step('8. In the window that opens look at the old GST rate (12%) and the new GST rate (18%)', async () => {
    expect(win, 'the window shows the old GST rate 12%').toMatch(/(^|\D)12(\.0+)?\s*%?/);
    expect(win, 'the window shows the new GST rate 18%').toMatch(/(^|\D)18(\.0+)?\s*%?/);
  });

  await test.step('9. Choose the new rate and confirm; look at the tax columns of the row', async () => {
    await app.click('xpath=((//ngb-modal-window)[last()]//*[self::label or self::button or self::span or self::div][contains(normalize-space(.),"New")][not(*)])[1]', { insideModal: true, note: 'the new rate' });
    await app.sleep(1);
    await app.click('xpath=((//ngb-modal-window)[last()]//button[normalize-space()="Ok" or normalize-space()="OK" or contains(normalize-space(),"Save") or contains(normalize-space(),"Update") or normalize-space()="Yes"])[1]', { insideModal: true, note: 'confirm' });
    await app.sleep(2.5);
    const toasts = os.watchToasts(app);
    expect(await billValue(app), 'the row tax is now 18%: Bill Value recalculates to 500 + 90 = 590.00').toBe(590);
    expect(await toasts(), 'no error').not.toMatch(/error|went wrong/i);
  });

  await test.step('10. Press Esc to close the return without saving (or save if you want the full flow)', async () => {
    await app.press('Escape', { note: 'Esc: close without saving' });
    await app.sleep(1.5);
    await os.home(app);
    await returnList(app);
    await app.note(`Dr. Note proposed for the unsaved return: ${drNo}`);
    expect(await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and translate(normalize-space(.),"abcdefghijklmnopqrstuvwxyz","ABCDEFGHIJKLMNOPQRSTUVWXYZ")="${supplier.toUpperCase()}"]]`).count(),
      'nothing is saved: no return of the supplier in the list').toBe(0);
  });

  await os.home(app);
});
