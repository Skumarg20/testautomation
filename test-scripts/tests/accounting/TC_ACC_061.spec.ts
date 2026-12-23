// TC_ACC_061: Verify purchase return with manual product selection (store return)   (P2; scenario PR-002)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill + manual return + Mode Of Payment from lib/outstandingMoreSteps.ts (FE_OS_041/042, live
// 14-Dec-2026); footer Bill Discount 'txtbillDiscountPercentage...' from purchase/TC_PUR_013 (passed).
// Test data the script makes itself: a NEW supplier (QA_Supp_ACC_061_<time>) and its purchase bill of QA_Item_Exempt
// 20 x 50, so the item surely has stock to return (never stock an earlier case left).
// Data notes: the sheet's company QA Pharma Distribution (batch item QA_Item_GST12, batch 1231231123) is replaced by
// QA GST Billing General (os.COMPANY) and its 0% item QA_Item_Exempt (no batch: step 5 has no batch window there);
// the case is trade:all. Rate: the sheet's 100 is replaced by the item's rate 50 (live 11-Dec-2026 a rate above the
// M.R.P. 60 was refused); the stock check (falls by 1) does not depend on the rate.
// Each return gets its own Dr. Note No. (live 14-Dec-2026: the proposed DN00001 already existed).
// Destructive: saves a purchase bill and a purchase return; the return is kept (the sheet says so), QA company only.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { itemStock } from '../../lib/testData';

const PARTY = 'Cash Account';
const QTY = 1;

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
/** Bill-details window: 'Return of Bill' = Manual, OK. */
async function manualReturn(app: App): Promise<void> {
  await app.select('#returnOfBill', 'Manual', { note: 'Return of Bill: Manual' });
  await app.sleep(1);
  await app.click('role=button:Ok', { insideModal: true, note: 'OK' });
  await app.sleep(2);
}

/** Own Dr. Note No. (live 14-Dec-2026, FE_OS_042: the proposed DN00001 already existed: 'Bill No. Already Exists!'). */
async function ownDrNote(app: App): Promise<string> {
  const given = `DN${Date.now().toString().slice(-7)}`;
  await app.fill('[formcontrolname="entryNo"]', given, { note: `Dr. Note No. ${given}` });
  return app.readValue('[formcontrolname="entryNo"]', 'drNo', { note: 'Dr. Note No.' });
}

/** Line 1: Product = `item` from 'Select Item' (as omore.purchaseReturn, live 14-Dec-2026). */
async function returnItem(app: App, item: string): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems', note: `Take ${item}` });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
}

/** Qty, Free 0, Rate of line 1 (Enter after each). */
async function qtyRate(app: App, qty: number, rate: number): Promise<void> {
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { insideModal: true, note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true, note: 'Free 0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', rate, { insideModal: true, note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Disc: next' });
  await app.sleep(2);
}

// ---------------------------------------------------------------- the case

test('Verify purchase return with manual product selection (store return) → Purchase > Return: Cash Account, Return of Bill Manual → QA_Item_Exempt Qty 1 → Bill Discount 10 → Save → "Purchase return Debit Note saved successfully!" → stock down by 1 → listed with its Dr. Note',
  { tag: ['@TC_ACC_061', '@p2', '@accounting', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_061', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_ACC_061');
  let drNo = '';

  // precondition: the item has stock (bought here) and that stock is noted
  await omore.purchaseBill(app, supplier, os.freshName('QA061'), 1000);
  const stockBefore = await itemStock(app, os.ITEM);
  expect(stockBefore, `stock of ${os.ITEM} is read before the return`).not.toBeNull();

  await test.step('1. Open Purchase > Return and press Create/F2', async () => {
    await omore.purchaseList(app, 'Return', true);   // Purchase > Return > + (Create)
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  });

  await test.step("2. In the party window choose 'Cash Account'", async () => {
    await returnParty(app, PARTY);
  });

  await test.step("3. If the bill-details window opens, set 'Return of Bill' = Manual (the Invoice No. field hides) and click OK", async () => {
    await manualReturn(app);
    drNo = await ownDrNote(app);
  });

  await test.step('4. Grid row 1: Product = the item (QA_Item_GST12), Enter', async () => {
    await returnItem(app, os.ITEM);
  });

  await test.step('5. Batch: press Enter and pick the existing batch from the batch window', async () => {
    // QA_Item_Exempt has no batch in this company: no batch window opens (take the first batch if one does)
    await app.press('Enter', { optional: true, ifText: 'Select Batch', note: 'Batch window: take the batch' });
    await app.sleep(1);
  });

  await test.step('6. Qty = 1, Rate = 100 (Enter after each)', async () => {
    await qtyRate(app, QTY, os.RATE);
  });

  await test.step("7. In the footer 'Bill Discount' type 10", async () => {
    await billDiscount(app, 10);
  });

  await test.step("8. Click 'F10 / End Save' (through Bill Discount and Bill Value), then Save in the save window", async () => {
    const said = await saveReturn(app);
    expect(said, "success toast 'Purchase return Debit Note saved successfully!'").toMatch(/Purchase return Debit Note saved successfully/i);
  });

  // expected 2: the item stock falls by 1
  const after = await itemStock(app, os.ITEM);
  expect(after, `stock of ${os.ITEM} falls by ${QTY}`).toBe(stockBefore! - QTY);

  // expected 3: the return is kept and listed in Purchase > Return with its Dr. Note number
  await returnList(app);
  expect(await app.page.locator(`xpath=${pur.listRow(drNo)}`).count(), `Dr. Note ${drNo} is listed`).toBeGreaterThan(0);
  await app.screenshot('TC_ACC_061_list');
  await os.home(app);
});
