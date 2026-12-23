// TC_ACC_062: Verify purchase return with manual product selection (delete return)   (P2; scenario PR-003)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill + manual return + Mode Of Payment from lib/outstandingMoreSteps.ts (FE_OS_041/042, live
// 14-Dec-2026); footer Bill Discount 'txtbillDiscountPercentage...' from purchase/TC_PUR_013 (passed).
// Test data the script makes itself: a NEW supplier (QA_Supp_ACC_062_<time>) and its purchase bill of QA_Item_Exempt
// 20 x 50, so the item surely has stock to return.
// Data notes: the sheet's company QA Billing General and item QA_Item_GST12 are replaced by QA GST Billing General
// (os.COMPANY) and its 0% item QA_Item_Exempt (the case is trade:all; no tax, so the amount is qty x rate less the
// discount). Rate: the sheet's 100 is replaced by the item's rate 50 (a rate above the M.R.P. 60 was refused live);
// the expected Amount is derived from it: 1 x 50 less 10 % = 45.00.
// The sheet's numbering note (RT-E, 'Bill No. Already Exists!') is met up front: each return gets its own Dr. Note No.
// Destructive: saves a purchase bill and a purchase return, then deletes the return (the sheet's step 12), QA company only.
// 19-Dec-2026 fix (run 1: the footer % box was locked, 10 % never typed, the return saved at 50.00): the purchase return
// is the same TransactionInComponent as the purchase bill (transactionInTemplate, sales-purchase doc 17), whose
// enableDisableAmountPercentageField (transactionin.component.ts:2268) disables billDiscountPercentage unless
// profilerItemModel.purchaseBillDiscount (the 'Bill Discount' tick in the Configure window of 'Ask Bill Discount & Item
// Discount on Billing', CR 4030) is on. As TC_CPUR_038: the tick is set in the RETURN's own settings cog on a throwaway
// return (ticking it in the middle of a bill does not unlock that bill), a fresh return is made, the box is asserted
// editable before 10 is typed, and the tick is put back in the finally block when it was off.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { itemStock } from '../../lib/testData';

const PARTY = 'Cash Account';
const QTY = 1;
const DISCOUNT = 10;
const AMOUNT = QTY * os.RATE * (1 - DISCOUNT / 100);   // 45
const ROW = 'Ask Bill Discount & Item Discount on Billing';
const DISC_PCT = 'input[id^="txtbillDiscountPercentage"]';
const CFG = '(//ngb-modal-window)[last()]';
const TICK = `${CFG}//*[normalize-space(text())="Bill Discount"]/ancestor::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"]`;

/** Text of the whole list row of `no` (a pinned column draws the row in more than one place). */
async function rowText(app: App, no: string): Promise<string> {
  return app.page.evaluate((n) => {
    const cell = [...document.querySelectorAll('[role=row][row-index] [col-id]')].find((c) => ((c as HTMLElement).innerText || '').trim() === n);
    const idx = cell?.closest('[role=row]')?.getAttribute('row-index');
    if (idx == null) return '';
    return [...document.querySelectorAll(`[role=row][row-index="${idx}"]`)].map((r) => (r as HTMLElement).innerText || '').join(' ').replace(/\s+/g, ' ');
  }, no);
}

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

/** Settings cog of the open return -> Configure on ROW -> 'Bill Discount' ticked (`on`) or not -> Save -> Esc.
 *  Same steps as purchase/TC_CPUR_038 setBillDiscountTick; the panel title differs per screen, so it waits for ROW. Returns the tick it had before. */
async function setBillDiscountTick(app: App, on: boolean): Promise<boolean> {
  await app.click('#aControlRoomSetting', { note: 'Settings (cog) icon of the purchase return' });
  await app.waitText(ROW);
  await app.sleep(1.5);
  await app.click(`xpath=//*[normalize-space(text())="${ROW}"]/following::button[normalize-space()="Configure"][1]`, { note: `${ROW}: Configure` });
  await app.sleep(1.5);
  const box = app.page.locator(`xpath=${TICK}`).first();
  await box.waitFor({ state: 'attached', timeout: 8000 });
  const was = await box.isChecked();
  if (was !== on) await app.click(`xpath=(${TICK}/ancestor::label[1] | ${TICK})[1]`, { insideModal: true, note: `${on ? 'Tick' : 'Untick'} Bill Discount` });
  expect(await box.isChecked(), `Bill Discount is ${on ? 'ticked' : 'unticked'}`).toBe(on);
  await app.click(`xpath=${CFG}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save' });
  await app.sleep(3);
  await app.press('Escape', { optional: true, ifText: ROW, note: 'Esc' });
  await app.sleep(3);
  return was;
}

/** A throwaway, unsaved purchase return: Purchase > Return > +, close the party list, tick/untick, leave it. */
async function tickOnThrowawayReturn(app: App, on: boolean): Promise<boolean> {
  await omore.purchaseList(app, 'Return', true);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list' });
  await app.sleep(1);
  const was = await setBillDiscountTick(app, on);
  await pur.leaveBill(app);
  return was;
}

/** Footer Bill Discount %. */
async function billDiscount(app: App, pct: number): Promise<void> {
  const sel = 'input[id^="txtbillDiscountPercentage"] >> visible=true';
  // The box must be open for typing: otherwise the app library leaves a locked box as it is and the % is not typed (run 1)
  const isOpen = () => app.page.locator(DISC_PCT).first().evaluate((e) => !(e as HTMLInputElement).disabled && !(e as HTMLInputElement).readOnly).catch(() => false);
  let open = await isOpen();
  if (!open) {
    // live 21-Dec-2026: the footer box opens when the bill's first F10 / End moves the focus to Bill Discount
    await app.press('F10', { note: 'F10 / End: the focus goes to the footer Bill Discount' });
    await app.sleep(2);
    open = await isOpen();
  }
  expect(open, 'Bill Discount % box is enabled (Bill Discount ticked in Ask Bill Discount & Item Discount on Billing)').toBe(true);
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

test('Verify purchase return with manual product selection (delete return) → Purchase > Return: Cash Account, Manual → QA_Item_Exempt 1 x 50, Bill Discount 10 % → End, End → Mode Of Payment SAVE → saved toast → listed once, stock down by 1 → Delete → Yes → not listed, stock back',
  { tag: ['@TC_ACC_062', '@p2', '@accounting', '@purchase-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_062', createsData: true });
  const supplier = os.freshName('QA_Supp_ACC_062');
  let drNo = '';
  let stockBefore: number | null = null;
  let original: boolean | null = null;

  try {
  await test.step('1. Log in and open the QA company', async () => {
    await app.useCompany(os.COMPANY);
    // precondition: the item has stock (bought here) and that stock is noted
    await omore.purchaseBill(app, supplier, os.freshName('QA062'), 1000);
    stockBefore = await itemStock(app, os.ITEM);
    expect(stockBefore, `stock of ${os.ITEM} is noted before the return`).not.toBeNull();
    // precondition for the 10 % (step 9): 'Bill Discount' ticked in the return's settings, on a throwaway return,
    // so that the return made below opens with the footer % box enabled (see the 19-Dec-2026 note at the top)
    original = await tickOnThrowawayReturn(app, true);
  });

  await test.step("2. Open Purchase > Return (the 'Purchase Return debit Note List' opens)", async () => {
    await returnList(app);
  });

  await test.step("3. Click Create (or press F2): the tab 'Purchase Return Debit Note 1' opens and the 'Select Party' window may open by itself", async () => {
    await omore.purchaseList(app, 'Return', true);   // Purchase > Return > + (Create)
    await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  });

  await test.step("4. In the 'Select Party' window choose 'Cash Account' (or type it in Party Name and press Enter)", async () => {
    await returnParty(app, PARTY);
  });

  await test.step("5. In the bill-details window set 'Return of Bill' = Manual (the Bill No. field stays hidden) and click OK", async () => {
    await manualReturn(app);
  });

  await test.step("6. Check Entry Date = today and note the proposed 'Dr. Note' number (e.g. DN00001)", async () => {
    const date = await app.readValue('input[id^="txtbillDate"]', 'entryDate', { note: 'Entry Date' });
    const [d, m, y] = os.todayDash().split('-');
    expect(date.replace(/[/.]/g, '-'), 'Entry Date = today').toBe(`${d}-${m}-${y}`);
    drNo = await ownDrNote(app);
  });

  await test.step("7. Click the first Product cell, press Enter to open 'Select Item' and choose the item (batch trade: also pick the batch)", async () => {
    await returnItem(app, os.ITEM);
  });

  await test.step('8. In Qty type 1 (scenario data) and press Tab; in Rate type 100', async () => {
    await qtyRate(app, QTY, os.RATE);
  });

  await test.step('9. Optional (scenario data): give a bill discount of 10 %', async () => {
    await billDiscount(app, DISCOUNT);
  });

  await test.step("10. Press End (focus moves to Bill Value), press End again: the 'Mode Of Payment' window opens; click SAVE", async () => {
    const said = await saveReturn(app);
    expect(said, "success toast 'Purchase return Debit Note saved successfully!'").toMatch(/Purchase return Debit Note saved successfully/i);
  });

  await test.step("11. Open the item's stock and compare with the value you noted", async () => {
    await returnList(app);
    expect(await app.page.locator(`xpath=${pur.listRow(drNo)}`).count(), `Dr. Note ${drNo} is listed`).toBeGreaterThan(0);
    const text = await rowText(app, drNo);
    await app.note(`List row of ${drNo}: ${text}`);
    await app.screenshot('TC_ACC_062_list');
    expect((text.match(new RegExp(`\\b${drNo}\\b`, 'g')) || []).length, 'the Dr. Note is listed once').toBe(1);
    expect(text, "party 'Cash Account'").toContain(PARTY);
    expect(text.replace(/,/g, ''), `Amount = ${QTY} x ${os.RATE} less ${DISCOUNT} % = ${AMOUNT.toFixed(2)}`).toContain(AMOUNT.toFixed(2));
    const now = await itemStock(app, os.ITEM);
    expect(now, `item stock = noted stock - returned qty ${QTY}`).toBe(stockBefore! - QTY);
  });

  await test.step('12. Open Purchase > Return, search the Dr. Note number, open the row menu and click Delete, then click Yes', async () => {
    await deleteReturn(app, drNo);
  });

  await test.step('13. Search the Dr. Note number again and check the item stock once more', async () => {
    await returnList(app);
    expect(await app.page.locator(`xpath=${pur.listRow(drNo)}`).count(), `Dr. Note ${drNo} is no longer listed`).toBe(0);
    const back = await itemStock(app, os.ITEM);
    expect(back, 'item stock is back to the value noted before the return').toBe(stockBefore);
  });

  await os.home(app);
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      // Bill Discount was unticked before the test: put it back on a fresh, unsaved return
      if (original === false) await tickOnThrowawayReturn(app, false);
    });
  }
});
