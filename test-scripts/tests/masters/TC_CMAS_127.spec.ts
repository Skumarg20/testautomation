// TC_CMAS_127: Modify a transporter and see the change on the bill picker   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Grocery instead of the sheet's QA Billing General ('any trade works'): the only bill path to the
// transporter picker that passed live is there (masters/TC_CMAS_126 and sales/TC_CSAL_155, 19/20-Nov-2026): Sale bill ->
// Tab -> F10 x3 -> Mode Of Payment SAVE -> Bill Adjustment Save -> Bill Details window -> 'Transport Detail' tab ->
// #Transporter -> Space -> the transporter list. Its party QA_Party_Registered and item QA_Item_GST12 (M.R.P lot window) are
// the QA master records of that company used by those passed specs (the sheet's QA_Party_Debtor is not used there).
// QUESTION: the sheet says 'Press Esc to leave the bill without saving', but the only known way to the bill's transporter
// picker opens after the bill's Mode Of Payment / Bill Adjustment save. The spec closes the Bill Details window with Esc
// (transport details not saved) and deletes the bill if it was saved (lib/outstandingSteps.deleteBill).
// QUESTION: whether the picker rows show the mobile number is not known (sheet: 'look at its details'); the spec asserts the
// picker row of the transporter shows the new mobile and not the old one, as the sheet's expected result says.
// Setting: 'Transport Required #1' = Yes (No in the QA baseline; the fixture puts it back) - masters/TC_CMAS_124.
// Test data the script makes itself: a NEW transporter QA_Trans_127_<time> (instead of QA_Trans_1) with a test mobile,
// State Uttar Pradesh, Mode Road, Vehicle UP32QA1234 (as TC_CMAS_126). Step 9's 'restore the old mobile' is done by
// deleting this transporter at the end (it is the script's own record).
// Selectors: TC_CMAS_124/126 (list, Create/Modify Transport window, #MobileNo, Edit/Delete row buttons) and TC_CMAS_126 (bill).
// Destructive: creates and deletes a transporter; may save and then deletes one sale bill.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA GST Grocery';
const NEW_MOBILE = '9000000001';
const rowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${name}"]]`;

async function home(app: App): Promise<void> {
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Master > Other Master > Transport (masters/TC_CMAS_126, passed). */
async function transportList(app: App): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.click('xpath=//div[contains(@class,"searchType")]/input', { note: 'Menu search' });
  await app.waitText('Search All');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Type to search"]', 'Transport', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//p[normalize-space()="Master / Other Master / Transport"]', { insideModal: true });
  await app.waitText('Transport List');
  await app.sleep(3);
}

/** List rows (outside windows) whose cell shows exactly `name`, counted once per row. */
async function rowCount(app: App, name: string): Promise<number> {
  return app.page.evaluate((n) => new Set([...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => !r.closest('ngb-modal-window') && [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === n))
    .map((r) => r.getAttribute('row-index'))).size, name).catch(() => -1);
}

test('Modify a transporter and see the change on the bill picker → Transport List → Edit QA_Trans_127 → Mobile 9000000001 → Update → list row shows it → sale bill transporter picker shows QA_Trans_127 with the new mobile → no duplicate',
  { tag: ['@TC_CMAS_127', '@p3', '@masters', '@transport'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_127', createsData: true });
  const name = os.freshName('QA_Trans_127');
  let oldMobile = '';
  let bill = '';

  try {
    await test.step("1. Open Master > Other Master > Transport; the 'Transport List' window opens", async () => {
      await app.useCompany(COMPANY);
      await app.setSetting('Transport Required #1 = Yes');
      await transportList(app);
      // precondition data: the transporter (masters/TC_CMAS_126 fields) with a test mobile
      await app.press('F2', { note: 'Create (precondition transporter)' });
      await app.waitText('Create Transport');
      await app.sleep(1);
      await app.fill('#txtTransportName', name, { insideModal: true, note: `Name ${name}` });
      await app.click('#ddlMore', { insideModal: true, note: 'More Options' });
      await app.sleep(1);
      await app.click('#ddlstate', { insideModal: true });
      for (const k of 'Uttar') await app.press(k);
      await app.sleep(1.5);
      await app.press('Enter');
      await app.assertValue('#ddlstate', 'Uttar Pradesh');
      await app.select('#ddlTranspostMode', 'Road', { insideModal: true });
      await app.fill('#VehicleNo', 'UP32QA1234', { insideModal: true });
      await app.fill('#MobileNo', '{{mobile}}', { insideModal: true, saveAs: 'oldMobile', note: 'old (test) mobile' });
      oldMobile = String(app.vars.oldMobile ?? '');
      await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true, note: 'F10 Save' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      await app.assertVisible('xpath=//*[normalize-space()="Transport List"]', { note: "the 'Transport List' window is open" });
    });

    await test.step('2. Find QA_Trans_1 in the list (type QA_Trans in the search box)', async () => {
      await app.fill('input[placeholder="Search here.."]', name, { optional: true, note: `Search ${name}` });
      await app.sleep(2.5);
      await app.assertVisible(`xpath=${rowX(name)}`);
    });

    await test.step("3. Click the Edit icon of the QA_Trans_1 row; the 'Modify Transport' window opens", async () => {
      await app.click(`xpath=${rowX(name)}`);
      await app.click(`xpath=${rowX(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
      await app.waitText('Modify Transport');
      await app.sleep(1.5);
      await app.assertValue('#txtTransportName', name);
    });

    await test.step('4. In the Mobile No. field clear the value and type 9000000001', async () => {
      await app.fill('#MobileNo', NEW_MOBILE, { insideModal: true, note: `Mobile No. ${NEW_MOBILE}` });
      await app.assertValue('#MobileNo', NEW_MOBILE);
    });

    await test.step('5. Click Update', async () => {
      const t0 = await pageNow(app.page);
      await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Update")]', { insideModal: true, note: 'Update' });
      await app.sleep(3);
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      await app.note(`Update: the app said: ${said || '(nothing)'}`);
      if (!app.failed) expect(said, "'Record updated successfully' style message after Update").toMatch(/updated successfully/i);
      await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space()="Modify Transport"]', { note: 'the window closes back to the Transport List' });
      await app.assertVisible('xpath=//*[normalize-space()="Transport List"]');
    });

    await test.step('6. Look at the QA_Trans_1 row in the Transport List', async () => {
      await app.assertVisible(`xpath=${rowX(name)}[.//div[normalize-space()="${NEW_MOBILE}"]]`, { note: `the ${name} row shows Mobile No. ${NEW_MOBILE}` });
      const n = await rowCount(app, name);
      if (!app.failed) expect(n, `no duplicate ${name} is created`).toBe(1);
    });

    await test.step('7. Open Sale > Bill, pick party QA_Party_Debtor, open the Transport field / transporter picker of the bill', async () => {
      // the bill path of masters/TC_CMAS_126 (passed), up to the transporter picker of the Bill Details window
      await home(app);
      await app.press('Alt+N', { note: 'New Sale Bill' });
      await app.waitText('Select Party');
      await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Registered"]', { insideModal: true, note: 'Pick QA_Party_Registered' });
      await app.press('Enter');
      await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Registered');
      await app.sleep(4);
      for (const k of 'QA_Item_GST12') await app.press(k, { note: k === 'Q' ? 'Type QA_Item_GST12 (opens the item list)' : undefined });
      await app.sleep(1.5);
      await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
      await app.press('Enter', { note: 'Take the item' });
      await app.waitText('Closing Qty.');
      await app.sleep(2);
      await app.press('Enter', { note: 'Take the M.R.P lot' });
      await app.sleep(2);
      await app.assertVisible('#txt-quantity-0');
      await app.press('Control+A');
      await app.press('1', { note: 'Qty 1' });
      await app.press('Enter');
      await app.sleep(1);
      await app.press('Enter', { note: 'Rate: next line' });
      await app.sleep(1.5);
      bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. (to delete the bill if it gets saved)' });
      await app.press('Tab');
      await app.sleep(1.5);
      await app.press('F10', { note: 'Save (F10): Bill Discount' });
      await app.sleep(2);
      await app.press('F10', { note: 'F10: Additional ledgers' });
      await app.sleep(2);
      await app.press('F10', { note: 'F10: Mode Of Payment' });
      await app.sleep(2);
      await app.assertVisible('#BalanceAdjusted', { note: 'Mode Of Payment window' });
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'SAVE (credit bill)' });
      await app.waitText('Bill Adjustment');
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true, note: 'Save the bill adjustment (New Ref)' });
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true, note: 'Proceed (when asked)' });
      await app.waitText('Bill To Ship To', { note: 'Bill Details window' });
      await app.clickText('Transport Detail', { insideModal: true, exact: true });
      await app.sleep(1);
      await app.click('#Transporter', { insideModal: true, note: 'Transporter field' });
      await app.press('Space', { note: 'Transporter picker' });
      await app.sleep(2);
    });

    await test.step('8. Search QA_Trans_1 in the picker and look at its details', async () => {
      const entry = `xpath=//ngb-modal-window//ngb-highlight[normalize-space()="${name}"]`;
      await app.assertVisible(entry, { note: `the bill transport picker lists ${name}` });
      const details = await app.page.locator(`${entry}/ancestor::*[self::tr or self::li or @role="row" or contains(@class,"row") or self::button][1]`)
        .first().innerText().catch(() => '');
      await app.note(`Picker row of ${name}: ${JSON.stringify(details)}`);
      if (!app.failed) {
        expect(details, `the picker shows ${name} with the updated mobile ${NEW_MOBILE}`).toContain(NEW_MOBILE);
        if (oldMobile) expect(details, 'no stale old mobile number').not.toContain(oldMobile);
      }
      await app.click(entry, { insideModal: true, note: `Pick ${name}` });
      await app.sleep(2);
      await app.assertValue('#Transporter', name, { note: `the bill takes ${name}` });
    });

    await test.step('9. Press Esc to leave the bill without saving; restore the old mobile number afterwards', async () => {
      for (let i = 0; i < 4; i++) {
        if (!(await app.page.locator('ngb-modal-window:visible').count())) break;
        await app.press('Escape', { note: 'Esc (Bill Details not saved)' });
        await app.sleep(1.5);
        await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'close', note: 'Close without saving: Yes' });
      }
      await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true, note: 'Esc Close the bill' });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      // the old mobile: the transporter is this run's own record, removed in the clean-up below
    });
  } finally {
    await app.cleanup(async () => {
      await home(app);
      if (bill) {
        await os.saleBillList(app);
        if (await os.inList(app, bill)) await os.deleteBill(app, bill);   // the bill was saved on the way to the picker
        await home(app);
      }
      await transportList(app);
      await app.fill('input[placeholder="Search here.."]', name, { optional: true, note: `Search ${name}` });
      await app.sleep(2.5);
      await app.click(`xpath=${rowX(name)}`, { optional: true });
      await app.click(`xpath=${rowX(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${name}` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2.5);
      await home(app);
    });
  }
});
