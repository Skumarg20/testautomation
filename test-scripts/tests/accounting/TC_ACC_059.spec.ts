// TC_ACC_059: Create purchase bill with 0 qty
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "11-12-2026" (same rows as "Ten Points Test Cases.xlsx" of 11-Dec-2026, re-checked 14-Dec), reviewer columns: Review verdict "Review – usable";
//   the steps below are the reviewer's "Validated Manual Test Steps". This spec is the source.
// Module: accounting   Priority: p2   Trade: all
// Preconditions (sheet): company QA Pharma Distribution, admin user; party 'Cash Account'; batch item QA_Item_GST12
// Expected (sheet):
//   1. Warning toast 'Quantity should be greater than 0!'
//   2. The line is not accepted (cursor does not move on to Free / Rate)
//   3. No bill is saved
// Destructive: no
// Sources: test-scripts/lib/purchaseSteps.ts
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Purchase bill with quantity 0 is refused → QA Pharma Distribution → Purchase > Bill → Create/F2 → Cash Account → Start Manual Entry → Invoice No. new → QA_Item_GST12 → new batch, expiry 04/2027 → Qty 0, Enter → "Quantity should be greater than 0!" → cursor stays on Qty → nothing saved', { tag: ['@TC_ACC_059', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_059', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  // Step 1: Open Purchase > Bill and press Create/F2
  await pur.newPurchaseBill(app);
  // Step 2: 'Cash Account'.  Step 3: Start Manual Entry, if shown
  await pur.pickParty(app, 'Cash Account');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Step 4: Entry Date today, unique Invoice No., Invoice Date today.  Step 5: close a pending window
  await pur.billHeader(app, 'QA-A059-{now}');
  // Step 6: Product = QA_Item_GST12, Enter; Batch = a new batch name, Enter; Expiry 04/2027
  await pur.pickItem(app, 'QA_Item_GST12');
  await pur.newBatch(app, '{now}');
  await pur.expiry(app, '0427', 'Enter');
  // Step 7: in Qty type 0 and press Enter
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '0', { insideModal: true, note: 'Qty 0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Expected 1: warning toast
  await app.waitText('Quantity should be greater than 0!');
  await app.screenshot('TC_ACC_059');
  // Expected 2: the line is not accepted, the cursor is still on Qty (not on Free / Rate)
  await app.assertVisible('#txt-quantity-0:focus', { note: 'Cursor still on Qty' });
  await app.assertNotVisible('#txt-itemLinkID-1', { note: 'No next line' });
  // Expected 3: no bill is saved
  await app.assertNoText('Purchase Bill saved successfully');
  await pur.leaveBill(app);
  await pur.purchaseBillList(app);
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="partyBillNo" and normalize-space(.)="QA-A059-{now}"]', { note: 'The bill is not in the list' });
  await app.cleanup(async () => {
    await pur.leaveBill(app);
  });
});
