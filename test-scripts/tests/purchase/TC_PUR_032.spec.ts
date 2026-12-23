// TC_PUR_032: Delete a return that was already adjusted in a payment or later documents   (P2; scenario PRD-13)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (the YAML had no steps).
// Selectors: purchase bill, manual purchase return, Payment voucher (Ctrl+F2) with Bill Adjustment and the Outstanding
// Payable report from lib/outstandingMoreSteps.ts (purchaseBill / purchaseReturn / paymentAgainst / outstandingPayable,
// FE_OS_041/042 live 14-Dec-2026); list row menu Delete from accounting/TC_ACC_060.
// Test data the script makes itself: a NEW supplier QA_Supp_PUR032_<time> (Bill-By-Bill creditor made in the purchase's
// Select Party window) for the sheet's QA_Supplier_Reg; a purchase bill of 1,000.00 (QA_Item_Exempt 20 x 50, Invoice No.
// QA032_<time>); a manual purchase return of 200.00 (4 x 50, own Dr. Note No.); a Payment voucher of 800.00 whose Bill
// Adjustment ticks the bill AND the return (1,000 - 200).
// QUESTION: whether the Payment's Bill Adjustment window offers the purchase return as a row to adjust is UNVERIFIED;
//   the step fails with the rows offered when it is not there.
// Data notes: company QA GST Billing General (os.COMPANY, the company of the live purchase steps). Step 5 reads the
// payment's bill adjustment through the Outstanding Payable report of the supplier (bill-wise rows, before / after).
// Destructive: saves a purchase bill, a return and a payment; they are kept when the delete is refused (as expected).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { ensureItem, ensureSupplierGstin, itemStock } from '../../lib/testData';

const RETURN_LIST = 'Purchase Return debit Note List';
const BILL = 1000;
const RETURN = 200;
const PAY = BILL - RETURN;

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
/** Payment (Ctrl+F2): Dr `supplier` `amount`; Bill Adjustment: tick every reference in `refs`; F10; save. */
async function paymentAdjusting(app: App, supplier: string, amount: number, refs: string[]): Promise<void> {
  await os.home(app);
  await app.press('Control+F2', { note: 'Payment (Ctrl+F2)' });
  await app.waitText('Payment Voucher');
  await app.press('F2', { ifText: 'Payment Voucher List' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Mode: Cash Account' });
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  // live 19-Dec-2026 (run 1): the Payment Voucher opened straight (no list), the Enter / Space did not reach the form
  // (nothing focused) and no 'Ledger Master' came. Click row 1's Account cell and press Space (TC_ACC_040, live).
  const ledgerOpen = () => app.page.locator('ngb-modal-window:has-text("Ledger Master")').first()
    .waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false);
  if (!(await ledgerOpen())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]', { note: 'Account cell of row 1' });
    await app.sleep(1);
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  }
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', supplier, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a');
  for (const ch of String(amount)) await app.press(ch, { note: `Amount ${amount}` });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { note: 'Short amount 0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(2);
  await os.adjRefType(app, 'Agst Ref');
  const rows = await os.adjRows(app);
  await app.note(`Payment Bill Adjustment rows: ${JSON.stringify(rows)}`);
  for (const ref of refs) await os.adjTick(app, ref);
  await os.adjSave(app, 'Yes');
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Save the payment' });
  expect(await toastLike(app, toasts, /Saved Successfully/i, 15000), 'the payment is saved').toMatch(/Saved Successfully/i);
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

test('Delete a purchase return already adjusted in a payment → new supplier: bill 1,000, return 200, payment 800 adjusting both → Purchase > Return, row menu > Delete > Yes → refused with a message that it is adjusted / used (or remove the adjustment first) → the return stays with 200.00 and the payment adjustment is unchanged',
  { tag: ['@TC_PUR_032', '@p2', '@purchase', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_032', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_PUR032');
  const inv = os.freshName('QA032');
  let said = '';

  // preconditions: a saved return to the supplier, then a payment where the return is adjusted (made here)
  await om.purchaseBill(app, supplier, inv, BILL);
  const drNo = await om.purchaseReturn(app, supplier, RETURN);
  expect(drNo, 'the return has a Dr. Note number').toBeTruthy();
  await paymentAdjusting(app, supplier, PAY, [inv, drNo]);
  const payBefore = await om.outstandingPayable(app, supplier, 'TC_PUR_032_before');
  await returnList(app);
  const amountBefore = await listAmount(app, drNo);
  expect(amountBefore, 'the return amount noted').toBe(RETURN);

  await test.step('1. Open Purchase > Return and search the Dr. Note number of the adjusted return', async () => {
    await returnList(app);
    await app.fill('#SearchBox >> visible=true', drNo, { note: `Search ${drNo}` });
    await app.sleep(2.5);
    await app.assertVisible(`xpath=${pur.listRow(drNo)}`, { note: `Dr. Note ${drNo} is listed` });
  });

  const toasts = os.watchToasts(app);
  await test.step('2. Open the row menu (three dots) and click Delete', async () => {
    const row = pur.listRow(drNo);
    await app.click(`xpath=${row}//div[@col-id="tmp_LedgerName"]`, { note: `Row of Dr. Note ${drNo}` });
    await app.sleep(1);
    await app.click(`xpath=${row}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
    await app.sleep(2);
  });

  await test.step('3. In the confirmation click Yes', async () => {
    const top = app.page.locator('ngb-modal-window').last();
    if (await top.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false)) {
      const text = ((await top.innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
      if (/do you want to delete|are you sure/i.test(text)) {
        await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: `Yes: ${text.slice(0, 80)}` });
      } else await app.note(`No confirmation: the app answered at once: ${text.slice(0, 200)}`);
    }
    await app.sleep(3);
  });

  await test.step('4. Read the message that appears', async () => {
    said = await saidNow(app, toasts);
    await app.note(`Delete of the adjusted return ${drNo}: ${said || '(no message)'}`);
    expect(said, 'delete is refused with a message that the document is adjusted / used in another entry').toMatch(/adjust|used|another|exist|can'?t delete|cannot delete|not allowed|remove/i);
    await os.okAlerts(app);
    await returnList(app);
    expect(await app.page.locator(`xpath=${pur.listRow(drNo)}`).count(), 'the return stays in the list').toBe(1);
    expect(await listAmount(app, drNo), 'with the same amount').toBe(amountBefore);
  });

  await test.step('5. Open Accounting Trans. > Payment and open the payment voucher; look at its bill adjustment', async () => {
    const payAfter = await om.outstandingPayable(app, supplier, 'TC_PUR_032_after');
    expect(payAfter.rows.map((r) => [r.text, r.Adjustment, r.Outstanding]), 'the payment adjustment is unchanged (bill-wise payables the same as before the delete)')
      .toEqual(payBefore.rows.map((r) => [r.text, r.Adjustment, r.Outstanding]));
  });

  await os.home(app);
});
