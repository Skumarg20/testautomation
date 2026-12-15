// FE_OS_035: Credit bill with part payment: balance = total - received, due date = bill date + credit days   (P1; was TC_CSAL_068, absorbs TC_ACC_107)
// Expected: Bill Amount 1,000.00, Received 300.00, Balance 700.00, Due Date = bill date + 15; list status Partial
// Reviewer remark: "Sale bill amount not mentioned in step 1 or wrong step." Applied: the amount comes from Test Data
// (QA_Item_GST12 10 x 100). The sheet's 1,000 is the value BEFORE GST; a 12% item may make the Invoice Value 1,120. The
// test therefore reads the saved Invoice Value and checks Bill Amount = that value and Balance = value - 300, and logs
// whether the value is the sheet's 1,000.  TODO live: lead to confirm the intended bill amount (remark).
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (Remark column applied). Module: accounting (Outstanding)
// Company QA Automobile (sheet); Control Room 'Mode of Payment required in Sale' = Yes (put back after the test).
// Data: the sheet's ledger QA_Party_Cr15 (Sundry Debtors, Credit Days 15) is made fresh per run (QA_Party_Cr15_<ddHHmmss>)
// so no other entry touches it; the bill is deleted at the end (step 4).
// TODO live: QA_Item_GST12 in QA Automobile (batch window? rate 100 allowed?); selectors are those of QA GST Billing General.
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

const COMPANY = 'QA Automobile';
const ITEM = 'QA_Item_GST12';

test('Part-paid credit bill: balance and due date → QA Automobile → Mode of Payment required in Sale = Yes → new debtor Credit Days 15 → Sale Bill QA_Item_GST12 10 x 100 → Save → MOP Cash 300 → SAVE → Outstanding (Alt+O): Bill Amount = bill value, Received 300, Balance = value - 300, Due Date = today + 15 → Sale Bill list: Partial → delete the bill',
  { tag: ['@FE_OS_035', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_035', createsData: true });
  await app.useCompany(COMPANY);
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  const party = os.freshName('QA_Party_Cr15');

  // 1. Sale > Bill > Create -> party (Credit Days 15) -> QA_Item_GST12 10 x 100 -> Save -> MOP Cash 300 -> Save
  await os.newSaleBill(app);
  await om.createPartyWithCredit(app, party, 15);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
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
  const bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  // live: 'Invoice Value :   1,000.00' is one line of the bill's foot; the number is read after the colon
  const foot = await app.page.locator('xpath=//*[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/..').first().innerText();
  const value = os.num(foot.split(':').pop() || '');
  await app.note(`Invoice Value ${value} (sheet says 1,000; reviewer remark: amount not stated right)`);
  await om.saveWithCash(app, 300);

  // 2. Outstanding (Alt+O) for the party
  const r = await os.outstanding(app, party, 'FE_OS_035');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, 'the bill is outstanding').toBeTruthy();
  expect(row!.BillAmt, 'Bill Amount = the saved bill value').toBeCloseTo(value, 0);
  expect(row!.Adjustment, 'Received 300').toBe(300);
  expect(row!.Outstanding, 'Balance = bill value - 300').toBeCloseTo(value - 300, 0);
  expect(row!.DueDate, 'Due Date = bill date + 15').toBe(om.dayDash(15));

  // 3. Sale bill list status
  const status = await os.billStatus(app, bill);
  expect(status, 'list status').toBe('Partial');

  // 4. Delete the bill at the end
  const said = await os.deleteBill(app, bill);
  await app.note('Delete at the end: ' + said);
  await os.home(app);
});
