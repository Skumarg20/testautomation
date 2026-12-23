// TC_PUR_037: Special characters, unicode and over-long text in party search, remarks, batch   (P2; scenario PRD-18)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run, shared QA_Supplier) is overwritten.
// Selectors: purchase bill / manual return / Mode Of Payment from lib/outstandingMoreSteps.ts (FE_OS_041/042, live
// 14-Dec-2026) and accounting/TC_ACC_060; the bill remark window ('~' -> #txtreason, F10) from sales/TC_CSAL_152
// (passed), which needs Control Room 'Ask Bill Remarks' = Yes (set here, put back by the fixture).
// QUESTION: 'Ask Bill Remarks' is described as the sale bill's remark prompt (CR 4123); is the purchase return's
//   Remarks / Narration the same '~' window, or another box?
// Test data the script makes itself: a NEW supplier QA_Supp_PUR037_<time> and stock of QA_Item_GST12 bought from it
// (10 @ 100); QA_Item_GST12 is created by lib/testData.ensureItem when missing. The sheet's QA_Supplier_Reg is replaced.
// Data notes: company QA GST Billing General (os.COMPANY, as the YAML). The batch step runs only when the grid has a
// Batch column (sheet: "If the item has a Batch column"). The saved return is deleted at the end.
// Destructive: saves a purchase bill and a return (deleted at the end); changes one setting (put back).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, ensureSupplierGstin, itemStock } from '../../lib/testData';

const RETURN_LIST = 'Purchase Return debit Note List';
import type { Dialog } from '@playwright/test';

const ITEM = 'QA_Item_GST12';
const SPECIAL = `' % _ <script> & कख`;
const LONG300 = 'Q'.repeat(10) + 'abcdefghij'.repeat(29);                 // 300 characters
const REMARK = `QA & <b> नमस्ते '" ${'abcdefghij'.repeat(30)}`;            // the sheet's text plus 300 characters
const BATCH = `QA/B-037#${'x'.repeat(45)}`;                               // 54 characters with / - #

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
/** Rows of the open 'Select Party' list. */
const partyRows = (app: App) => app.page.locator('xpath=(//ngb-modal-window)[last()]//div[@role="row"][@row-index][.//div[@col-id]]').count();

test('Special characters, unicode and over-long text in a purchase return → party search with \' % _ <script> & कख and with 300 characters: no rows / not found, no error page, no script → supplier picked → Manual, 1 x 100 → Remarks with & <b> Hindi quotes + 300 chars, batch of 50+ chars when the grid has a Batch column → End, End, SAVE → saved (or a clear validation message) → reopened: Remarks / Batch as typed or cut at the allowed length; no crash',
  { tag: ['@TC_PUR_037', '@p2', '@purchase', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_037', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.setSetting('Ask Bill Remarks = Yes', { note: 'Remark window of the document (see the QUESTION at the top)' });
  const supplier = os.freshName('QA_Supp_PUR037');
  const dialogs: string[] = [];
  const onDialog = (d: Dialog) => { dialogs.push(d.message()); d.dismiss().catch(() => undefined); };
  let drNo = '';
  let hasBatch = false;
  let saved = false;

  await ensureItem(app, ITEM);
  await buyStock(app, supplier, os.freshName('QA037'), ITEM, 10, 100);
  const url = app.page.url();
  const toasts = os.watchToasts(app);

  await test.step('1. Open Purchase > Return and click Create/F2', async () => {
    await returnList(app);
    await app.press('F2', { note: 'Create/F2' });
    await app.sleep(2);
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
    await app.waitText('Select Party');
  });

  await test.step("2. In the 'Select Party' search type: ' % _ <script> & कख (special and Hindi chars); look at the result", async () => {
    app.page.on('dialog', onDialog);
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', SPECIAL, { insideModal: true, note: 'special and Hindi characters' });
    await app.sleep(3);
    expect(await partyRows(app), "party search shows 'not found' or no rows").toBe(0);
    await app.assertVisible('xpath=//ngb-modal-window//input[@id="SearchBox"]', { note: 'no error page: the Select Party window is still there' });
    expect(dialogs, 'no script runs (no browser dialog)').toEqual([]);
  });

  await test.step('3. Type a 300-character string in the same search; look at the result', async () => {
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', LONG300, { insideModal: true, note: '300 characters' });
    await app.sleep(3);
    expect(await partyRows(app), "party search shows 'not found' or no rows").toBe(0);
    await app.assertVisible('xpath=//ngb-modal-window//input[@id="SearchBox"]', { note: 'no error page' });
    expect(new URL(app.page.url()).host, 'still on the app (no error page)').toBe(new URL(url).host);
    expect(dialogs, 'no script runs').toEqual([]);
    app.page.off('dialog', onDialog);
  });

  await test.step('4. Press Esc and pick QA_Supplier_Reg normally', async () => {
    // the typed text is replaced by the supplier's name (Esc on the search would close the whole window here)
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
    await app.press('Enter');
    await app.waitText('Bill Details');
    await app.sleep(1);
  });

  await test.step('5. In the bill-details window set Return of bill = Manual', async () => {
    await manualReturn(app);
    drNo = await ownDrNo(app);
  });

  await test.step("6-7. Click the Product cell of row 1; in 'Select Item' type QA_Item_GST12 in Search and click the row; type Quantity 1, press Enter, type Rate 100, press Enter", async () => {
    await returnLine(app, 0, ITEM, 1, 100);
  });

  await test.step("8. In Remarks / Narration type: QA & <b> नमस्ते '\" plus 300 characters", async () => {
    await app.press('~', { note: '~ opens the remark window' });
    await app.sleep(2);
    await app.assertVisible('#txtreason', { note: 'Remark box' });
    await app.fill('#txtreason', REMARK, { insideModal: true, note: 'Remark: & <b> Hindi quotes + 300 characters' });
    await app.press('F10', { target: '#txtreason', note: 'Save the remark' });
    await app.sleep(2);
  });

  await test.step('9. If the item has a Batch column, type a batch of 50+ characters with / - #', async () => {
    hasBatch = (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID"])[1]').count()) > 0;
    await app.note(`Batch column: ${hasBatch ? 'yes' : 'no (step not applicable)'}`);
    if (!hasBatch) return;
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID"])[1]', { note: 'Batch of line 1' });
    await app.sleep(1);
    await app.fill('#txt-batchLinkID-0', BATCH, { insideModal: true, note: `Batch ${BATCH.length} characters` });
    await app.press('Enter', { target: '#txt-batchLinkID-0' });
    await app.sleep(2);
    await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Batch Details: Enter (new batch)' });
  });

  await test.step('10. Press End (focus goes to Bill Value), press End again', async () => {
    await endEnd(app, toasts);
    await app.press('F10', { target: '#txtreason', optional: true, ifText: 'Bill Remark', note: 'Remark window at save: F10' });
  });

  await test.step("11. In the 'Mode Of Payment' window click SAVE", async () => {
    if (/Mode Of Payment/i.test(await om.windowsText(app))) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: "'Mode Of Payment': SAVE" });
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
    }
    const said = await toastLike(app, toasts, /Debit Note saved successfully/i, 20000);
    saved = /Debit Note saved successfully/i.test(said);
    const all = await saidNow(app, toasts);
    await app.note(`Save: ${all.slice(0, 300)}`);
    if (!saved) expect(all, 'not saved: a clear validation message (e.g. max length) is shown').toMatch(/length|max|characters|invalid|not allowed|special/i);
    expect(all, 'no crash').not.toMatch(/went wrong|exception|error 500|internal server/i);
    await os.okAlerts(app);
    await os.home(app);
  });

  await test.step('12. Reopen the saved return from the list and read Remarks and Batch', async () => {
    if (!saved) return;   // a clear validation message was shown (step 11)
    await openReturn(app, drNo);
    await app.press('~', { note: '~ shows the remark' });
    await app.sleep(2);
    const remark = await inputValue(app, '#txtreason');
    await app.note(`Remark after reopening (${remark.length} chars): ${remark.slice(0, 80)}`);
    expect(remark.length, 'the remark is kept').toBeGreaterThan(0);
    expect(REMARK.startsWith(remark), 'Remarks show the text exactly as typed (or cut at the allowed length)').toBe(true);
    await app.press('Escape', { note: 'Close the remark window' });
    await app.sleep(1);
    if (hasBatch) {
      const b = (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID"])[1]').innerText()).trim();
      await app.note(`Batch after reopening: ${b}`);
      expect(b.length, 'the batch is kept').toBeGreaterThan(0);
      expect(BATCH.startsWith(b), 'Batch shows the text exactly as typed (or cut at the allowed length)').toBe(true);
    }
    await os.home(app);
  });

  // clean-up: the saved return is deleted
  if (saved) await deleteReturn(app, drNo);
  await os.home(app);
});
