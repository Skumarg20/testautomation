// TC_PUR_043: Parameter-wise inventory return (trade accounts with parameters): "Selecting Item" step then Bill Details   (P2; scenario PRD-24)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML had no steps).
// Selectors: purchase return / Mode Of Payment / row menu Delete from lib/outstandingMoreSteps.ts (FE_OS_042, live) and
// accounting/TC_ACC_060; the parameter window of QA_Shirt (rows with col-ids BarCode / paramPredefineConfigLinkid2text,
// qty editor #txt-qty-0, F10 commits) from purchase/TC_GARM_052 (never run: TODO live).
// Test data: a NEW supplier QA_Supp_PUR043_<time> (created in the return's Select Party window, lib/outstandingMoreSteps
// .createSupplier) for the sheet's QA_Supplier. The parameter item QA_Shirt and its variant 11110005 (Black/S) are QA
// Garment data kept at a minimum stock by backend/config/qa_data.json (min 5, target 20); a parameter-wise purchase is
// not scripted anywhere yet, so the stock is read from the window itself before and after.
// QUESTION: the sheet's window title is 'Purchase Return - Selecting Item'; TC_GARM_052 (not run) waited for 'Show All
//   Parameter'. The sheet's title is asserted.
// Data notes: company QA Garment; Control Room 'Parameters wise Inventory' = Yes (ensured; put back by the fixture).
// Destructive: saves one return of 1 x QA_Shirt Black/S and deletes it at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, ensureSupplierGstin, itemStock } from '../../lib/testData';

const RETURN_LIST = 'Purchase Return debit Note List';
const COMPANY = 'QA Garment';
const ITEM = 'QA_Shirt';
const BARCODE = '11110005';   // Black/S
const PARAM_ROW = `xpath=(//ngb-modal-window)[last()]//div[@role="row"][@row-index][.//div[@col-id="BarCode" and normalize-space()="${BARCODE}"]]`;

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
/** Stock shown in the parameter window for the variant row (a cell whose column says stock / balance / qty). */
async function variantStock(app: App): Promise<number | null> {
  const cells = await app.page.locator(PARAM_ROW).first().evaluate((r) => {
    const m: Record<string, string> = {};
    r.querySelectorAll('[col-id]').forEach((c) => { m[c.getAttribute('col-id')!] = ((c as HTMLElement).innerText || '').trim(); });
    const heads: Record<string, string> = {};
    r.closest('ngb-modal-window')?.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => { heads[h.getAttribute('col-id')!] = ((h as HTMLElement).innerText || '').trim(); });
    return { m, heads };
  }).catch(() => ({ m: {} as Record<string, string>, heads: {} as Record<string, string> }));
  await app.note(`Parameter row ${BARCODE}: ${JSON.stringify(cells.m)} headers ${JSON.stringify(cells.heads)}`);
  const id = Object.keys(cells.m).find((k) => /stock|bal/i.test(k) || /stock|bal/i.test(cells.heads[k] || ''));
  return id ? os.num(cells.m[id]) : null;
}

/** After Product QA_Shirt is taken: the parameter window is open. */
async function openParameterWindow(app: App, supplier: string): Promise<void> {
  await app.waitText('Purchase Return - Selecting Item', { note: "the parameter window 'Purchase Return - Selecting Item'" });
  await app.sleep(2);
  await app.note(`Parameter window opened for ${supplier}`);
}

test('Parameter-wise inventory return in QA Garment → Purchase > Return, new supplier, Product QA_Shirt → \'Purchase Return - Selecting Item\' opens (not blank) with the Size/Color combinations and their stock → Black/S qty 1 → the row shows QA_Shirt 1 → End, End, SAVE → stock of Black/S falls by 1',
  { tag: ['@TC_PUR_043', '@p2', '@purchase', '@purchase-return', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_043', createsData: true });
  await app.useCompany(COMPANY);
  await app.ensureSetting('Parameters wise Inventory = Yes');
  const supplier = os.freshName('QA_Supp_PUR043');
  let drNo = '';
  let before: number | null = null;

  await test.step('1. Open Purchase > Return and click Create/F2', async () => {
    await returnList(app);
    await app.press('F2', { note: 'Create/F2' });
    await app.sleep(2);
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
    await app.waitText('Select Party');
  });

  await test.step("2. Pick the supplier in the 'Select Party' window", async () => {
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
    await app.sleep(2.5);
    if (!(await app.page.locator(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`).count())) await om.createSupplier(app, supplier);
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
    await app.press('Enter');
    await app.waitText('Bill Details');
    await manualReturn(app);
    drNo = await ownDrNo(app);
  });

  await test.step('3. Click the Product cell and select QA_Shirt', async () => {
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Product cell: item list' });
    await app.waitText('Select Item');
    await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
    await app.sleep(3);
    await app.press('Enter', { target: 'input#searchItems' });
    await app.sleep(3);
  });

  await test.step("4. Look at the window that opens: 'Purchase Return - Selecting Item' with the parameter values (Size/Color) and stock", async () => {
    await openParameterWindow(app, supplier);
    const rows = await app.page.locator('xpath=(//ngb-modal-window)[last()]//div[@role="row"][@row-index][.//div[@col-id]]').count();
    expect(rows, 'the window must NOT open blank: it lists the parameter combinations').toBeGreaterThan(0);
    await app.assertVisible(PARAM_ROW, { note: `the combination ${BARCODE} (Black/S) is listed` });
    before = await variantStock(app);
    expect(before, 'the combination is listed with its stock').not.toBeNull();
    await app.screenshot('TC_PUR_043_parameter_window');
  });

  await test.step('5. Pick Black/S and enter Quantity 1, confirm', async () => {
    await app.click(`${PARAM_ROW}//div[@col-id="BarCode"]`, { insideModal: true, note: 'Black/S' });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('Control+a', { target: '#txt-qty-0', optional: true });
    await app.fill('#txt-qty-0', '1', { insideModal: true, note: 'Quantity 1' });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('F10', { note: 'confirm' });
    await app.sleep(2);
  });

  await test.step('6. Look at the Bill Details step that follows', async () => {
    await app.assertVisible(`xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="${ITEM}"]][.//div[@col-id="quantity" and contains(.,"1")]]`,
      { note: 'the picked combination appears on the return row (QA_Shirt, qty 1)' });
  });

  const toasts = os.watchToasts(app);
  await test.step("7. Press End, End and SAVE in 'Mode Of Payment' (or Esc to leave unsaved)", async () => {
    await endEnd(app, toasts);
    expect(await mopSave(app, toasts), 'the return is saved').toMatch(/Debit Note saved successfully/i);
    await os.home(app);
    // after save the stock of that combination falls by 1: read in the same window of a new (unsaved) return
    await returnList(app);
    await app.press('F2', { note: 'Create/F2 (only to read the stock)' });
    await app.sleep(2);
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
    await app.waitText('Select Party');
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true });
    await app.press('Enter');
    await app.waitText('Bill Details');
    await app.select('#returnOfBill', 'Manual');
    await app.click('role=button:Ok', { insideModal: true });
    await app.sleep(2);
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item' });
    await app.waitText('Select Item');
    await app.fill('input#searchItems', ITEM, { insideModal: true });
    await app.sleep(3);
    await app.press('Enter', { target: 'input#searchItems' });
    await openParameterWindow(app, supplier);
    expect(await variantStock(app), 'after save the stock of Black/S falls by 1').toBe(before! - 1);
    await os.home(app);   // the second return is left unsaved
  });

  // clean-up: the saved return is deleted
  await deleteReturn(app, drNo);
});
