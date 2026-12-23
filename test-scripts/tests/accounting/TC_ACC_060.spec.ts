// TC_ACC_060: Verify purchase return with valid data using bill number   (P2; scenario PR-001)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill + manual return + Mode Of Payment from lib/outstandingMoreSteps.ts (FE_OS_041/042, live
// 14-Dec-2026); the 'Single' return (Bill No. #txtbillNo, #ok, 'Loading Bills', line qty '20.00') from
// purchase/TC_PUR_020 (passed live 19-Nov-2026); footer Bill Discount 'txtbillDiscountPercentage...' from TC_PUR_013.
// Test data the script makes itself: a NEW supplier (QA_Supp_ACC_060_<time>) and its purchase bill (Invoice No.
// QA060_<time>) of QA_Item_Exempt 20 x 50 = 1,000; the return is made against that bill.
// Data notes: the sheet's party 'Cash Account' and the batch item of QA Pharma Distribution are replaced: the case is
// trade:all, and a return 'against a bill' needs a bill this run made, so the party is the new supplier and the item
// QA_Item_Exempt of QA GST Billing General (os.COMPANY, the company of the live purchase specs FE_OS_041/042).
// Each return gets its own Dr. Note No. (live 14-Dec-2026: the proposed DN00001 already existed).
// Destructive: saves a purchase bill and a purchase return, then deletes the return (sheet step 9), QA company only.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { itemStock } from '../../lib/testData';

const BILL_AMOUNT = 1000;                 // 20 x 50
const BILL_QTY = BILL_AMOUNT / os.RATE;

// ---------------------------------------------------------------- local purchase-return steps

/** Toast text matching `re` within `ms` (toasts last ~3 s: read from the watcher). */
async function toastLike(app: App, toasts: () => Promise<string>, re: RegExp, ms = 10000): Promise<string> {
  for (let t = 0; t < ms && !re.test(await toasts()); t += 500) await app.sleep(0.5);
  return toasts();
}

/** In the open 'Select Party' window: search `name`, take it; the 'Bill Details' window opens. */
async function returnParty(app: App, name: string): Promise<void> {
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${name}"]`, { insideModal: true, note: `Party ${name}` });
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.sleep(1);
}

/** Footer Bill Discount %. */
async function billDiscount(app: App, pct: number): Promise<void> {
  const sel = 'input[id^="txtbillDiscountPercentage"] >> visible=true';
  await app.click(sel, { note: 'Footer Bill Discount' });
  await app.press('Control+a', { target: sel });
  await app.fill(sel, pct, { note: `Bill Discount ${pct}` });
  await app.press('Tab', { target: sel });
  await app.sleep(1.5);
}

/** F10 / End through Bill Discount and Bill Value; Bill Adjustment (nothing ticked), Mode Of Payment SAVE. Returns the toasts. */
async function saveReturn(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 3; i++) {
    if (await app.page.locator('ngb-modal-window:visible').count()) break;
    if (/Debit Note saved successfully/i.test(await toasts())) break;
    await app.press('F10', { note: i ? 'F10 / End again (Bill Discount, Bill Value)' : 'F10 / End Save' });
    await app.sleep(2.5);
  }
  if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app, 'Yes');
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  if (/Mode Of Payment/i.test(await omore.windowsText(app))) {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Save window (Mode Of Payment): SAVE' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  }
  const said = await toastLike(app, toasts, /Debit Note saved successfully/i, 20000);
  await app.note(`Return save: ${said || '(no toast)'}`);
  await os.home(app);
  return said;
}

/** Purchase > Return list ('Purchase Return debit Note List'). */
async function returnList(app: App): Promise<void> {
  await omore.purchaseList(app, 'Return');
  await app.waitText('Purchase Return');
  await app.sleep(2);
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

// ---------------------------------------------------------------- the case

test('Verify purchase return with valid data using bill number → new supplier + purchase bill QA_Item_Exempt 20 x 50 → Purchase > Return: Return of Bill Single, Bill No. → all items → Bill Discount 10 → Save → "Purchase return Debit Note saved successfully!" → stock down by 20 → Delete → stock back',
  { tag: ['@TC_ACC_060', '@p2', '@accounting', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_060', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_ACC_060');
  const inv = os.freshName('QA060');
  let drNo = '';
  let stockBefore: number | null = null;

  // precondition: a saved purchase bill of the party for the item (made here, never an earlier case's bill)
  await omore.purchaseBill(app, supplier, inv, BILL_AMOUNT);
  stockBefore = await itemStock(app, os.ITEM);
  expect(stockBefore, `stock of ${os.ITEM} is read before the return`).not.toBeNull();

  await test.step('1. Open Purchase > Return and press Create/F2', async () => {
    await omore.purchaseList(app, 'Return', true);   // Purchase > Return > + (Create)
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  });

  await test.step("2. In the party window choose 'Cash Account'", async () => {
    await returnParty(app, supplier);                 // the bill's own party: see the data note at the top
  });

  await test.step("3. In the bill-details window set 'Return of Bill' = Single", async () => {
    await app.select('#returnOfBill', 'Single', { note: 'Return of Bill: Single' });
    await app.sleep(1);
  });

  await test.step("4. In 'Bill No.' type the noted purchase bill number and click OK", async () => {
    await app.fill('#txtbillNo', inv, { insideModal: true, note: `Bill No. ${inv}` });
    await app.press('Enter', { target: '#txtbillNo' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true, note: 'OK' });
    await app.waitText('Loading Bills');
    await app.sleep(1.5);
  });

  await test.step('5. In the item window select all items and click OK', async () => {
    await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row" and contains(.,"${os.ITEM}")]`, { note: `The bill's item ${os.ITEM} is offered` });
    await app.click('xpath=//ngb-modal-window//div[contains(@class,"ag-header")]//span[contains(@class,"checkbox")]', { optional: true, insideModal: true, note: 'Select all items (when not already selected)' });
    await app.screenshot('TC_ACC_060_items');
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true, note: 'OK' });
    await app.sleep(2);
  });

  await test.step("6. Check row 1 of the grid shows the bill's item with its Qty and Free", async () => {
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${os.ITEM}")]`, { note: `Line 1 is ${os.ITEM}` });
    await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"${BILL_QTY}.00")]`, { note: `Qty ${BILL_QTY} (as billed)` });
    drNo = `DN${Date.now().toString().slice(-7)}`;
    await app.fill('[formcontrolname="entryNo"]', drNo, { note: `Dr. Note No. ${drNo} (own number)` });
    drNo = await app.readValue('[formcontrolname="entryNo"]', 'drNo', { note: 'Dr. Note No.' });
  });

  await test.step("7. In the footer 'Bill Discount' type 10", async () => {
    await billDiscount(app, 10);
  });

  await test.step("8. Click 'F10 / End Save' (through Bill Discount and Bill Value), then Save in the save window; note the 'Dr. Note' number", async () => {
    const said = await saveReturn(app);
    expect(said, "success toast 'Purchase return Debit Note saved successfully!'").toMatch(/Purchase return Debit Note saved successfully/i);
    const after = await itemStock(app, os.ITEM);
    expect(after, `stock of ${os.ITEM} falls by Qty + Free of the returned line (${BILL_QTY} + 0)`).toBe(stockBefore! - BILL_QTY);
  });

  await test.step('9. Open Purchase > Return, find the noted Dr. Note, choose Delete and answer Yes', async () => {
    await deleteReturn(app, drNo);
    await returnList(app);
    expect(await app.page.locator(`xpath=${pur.listRow(drNo)}`).count(), `Dr. Note ${drNo} is gone from the list`).toBe(0);
    const back = await itemStock(app, os.ITEM);
    expect(back, 'after the delete the stock is back to the value noted before').toBe(stockBefore);
  });

  await os.home(app);
});
