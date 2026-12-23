// FE_OS_035: Credit bill with part payment: balance = total - received, due date = bill date + credit days   (P1; was TC_CSAL_068, absorbs TC_ACC_107)
// Expected: Outstanding row of the bill: Bill Amount = Invoice Value, Received 300.00, Balance = Invoice Value - 300,
//           Due Date = bill date + 15; Sale Bill list status Partial
// Review history:
//  - TestCases (3).xlsx remark "Sale bill amount not mentioned in step 1 or wrong step." -> the amount is stated
//    (QA_Item_GST12 10 x 100 = 1,000 before GST; the bill's Invoice Value is read from the bill foot).
//  - TestCases (4).xlsx (17-Dec-2026, Status BY SANYOG "Verified with remark", Remark "not understand the case") ->
//    the case is rewritten as plain numbered steps (menu, data, what to read) in case_details.json FE_OS_035, and
//    each step below is a test.step with the same number and words. Checks are unchanged.
// Company QA Automobile (sheet); Control Room 'Mode of Payment required in Sale' = Yes (put back after the test).
// Data: the sheet's ledger QA_Party_Cr15 (Sundry Debtors, Credit Days 15) is made fresh per run (QA_Party_Cr15_<ddHHmmss>)
// so no other entry touches it; the bill is deleted at the end (step 8).
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

const COMPANY = 'QA Automobile';
const ITEM = 'QA_Item_GST12';

test('Part-paid credit bill: balance and due date → QA Automobile → Mode of Payment required in Sale = Yes → new debtor Credit Days 15 → Sale Bill QA_Item_GST12 10 x 100 → Save → MOP Cash 300 → SAVE → Outstanding (Alt+O): Bill Amount = bill value, Received 300, Balance = value - 300, Due Date = today + 15 → Sale Bill list: Partial → delete the bill',
  { tag: ['@FE_OS_035', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_035', createsData: true });
  const party = os.freshName('QA_Party_Cr15');
  let bill = '';
  let value = 0;
  let row: os.OsRow | undefined;

  await test.step("1. Open company QA Automobile; in Control Room set 'Mode of Payment required in Sale' = Yes", async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Mode of Payment required in Sale = Yes');
  });

  await test.step('2. Sale > Bill > Create (Alt+N); in Select Party press F2 and create the customer QA_Party_Cr15_<run> (Sundry Debtors, Credit Days 15) and pick it', async () => {
    await os.newSaleBill(app);
    await om.createPartyWithCredit(app, party, 15);
    await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  });

  await test.step('3. Line 1: item QA_Item_GST12, Qty 10, Rate 100 (1,000 before GST); note the Bill No. and the Invoice Value at the foot of the bill', async () => {
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
    await app.waitText('Select Item');
    await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
    await app.sleep(3);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true, note: `Row ${ITEM}` });
    await app.press('Enter', { note: `Take ${ITEM}` });
    await app.sleep(3);
    await app.press('Enter', { optional: true, ifText: 'Closing Qty.', note: 'Batch window (when the item has batches): take the batch' });
    await app.sleep(1.5);
    if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
      await app.sleep(1);
    }
    await app.press('Control+a', { target: '#txt-quantity-0' });
    await app.fill('#txt-quantity-0', 10, { note: 'Qty 10' });
    await app.press('Enter', { target: '#txt-quantity-0' });
    await app.sleep(1.5);
    await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
    await app.fill('#txt-salePurchaseRate-0', 100, { note: 'Rate 100' });
    await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert (below cost): Yes' });
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    // live: 'Invoice Value :   1,000.00' is one line of the bill's foot; the number is read after the colon
    const foot = await app.page.locator('xpath=//*[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/..').first().innerText();
    value = os.num(foot.split(':').pop() || '');
    await app.note(`Invoice Value ${value} (1,000 before GST)`);
    expect(value, 'the bill has an Invoice Value').toBeGreaterThan(0);
  });

  await test.step('4. Save (F10); in the Mode Of Payment window type Cash 300 and press SAVE (the rest stays on credit)', async () => {
    await om.saveWithCash(app, 300);
  });

  await test.step('5. Open Outstanding Receivable Ledger Wise (Alt+O), search the customer, press Enter for the bill-wise view', async () => {
    const r = await os.outstanding(app, party, 'FE_OS_035');
    row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'the bill is outstanding').toBeTruthy();
  });

  await test.step('6. Check the bill row: Bill Amount = Invoice Value, Received 300.00, Balance = Invoice Value - 300, Due Date = bill date + 15 days', async () => {
    expect(row!.BillAmt, 'Bill Amount = the saved bill value').toBeCloseTo(value, 0);
    expect(row!.Adjustment, 'Received 300').toBe(300);
    expect(row!.Outstanding, 'Balance = bill value - 300').toBeCloseTo(value - 300, 0);
    expect(row!.DueDate, 'Due Date = bill date + 15').toBe(om.dayDash(15));
  });

  await test.step('7. Sale > Bill list: search the Bill No. and read its status: Partial', async () => {
    const status = await os.billStatus(app, bill);
    expect(status, 'list status').toBe('Partial');
  });

  await test.step('8. Clean up: delete the bill from the Sale > Bill list (three dots > Delete > Yes)', async () => {
    const said = await os.deleteBill(app, bill);
    await app.note('Delete at the end: ' + said);
    await os.home(app);
  });
});
