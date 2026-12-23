// TC_ACC_057: Create purchase bill without product name
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "11-12-2026" (same rows as "Ten Points Test Cases.xlsx" of 11-Dec-2026, re-checked 14-Dec), reviewer columns: Review verdict "Review – usable";
//   the steps below are the reviewer's "Validated Manual Test Steps". This spec is the source.
// Module: accounting   Priority: p2   Trade: all
// Preconditions (sheet): company QA Pharma Distribution, admin user; party 'Cash Account'; no item needed
// Expected (sheet):
//   1. Warning toast 'Please select minimum one item!'
//   2. The bill is not saved; the Product cell of row 1 stays empty
//   3. No new bill in the Purchase > Bill list
// Destructive: no (nothing is saved)
// Sources: test-scripts/lib/purchaseSteps.ts; backend/knowledge/purchase.yaml (AlertMsg.itemNotFound)
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Purchase bill without a product is refused → QA Pharma Distribution → Purchase > Bill → Create/F2 → Cash Account → Start Manual Entry → Invoice No. new → grid left empty → F10 / End Save → "Please select minimum one item!" → not saved → not in the list', { tag: ['@TC_ACC_057', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_057', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  // Step 1: Open Purchase > Bill and press Create/F2
  await pur.newPurchaseBill(app);
  // Step 2: 'Cash Account'.  Step 3: Start Manual Entry, if shown
  await pur.pickParty(app, 'Cash Account');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Step 4: Entry Date today, unique Invoice No., Invoice Date today.  Step 5: close a pending window
  await pur.billHeader(app, 'QA-A057-{now}');
  // Step 6: leave the grid empty (close the item list if it opened by itself; no product is chosen)
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list without choosing' });
  await app.sleep(1);
  // Step 7: click 'F10 / End Save'
  await app.click('button[id^="btnSave"] >> visible=true', { note: 'F10 / End Save' });
  // Expected 1: warning toast
  await app.waitText('Please select minimum one item!');
  await app.screenshot('TC_ACC_057_warning');
  // Expected 2: not saved, Product cell of row 1 still empty
  await app.assertNoText('Purchase Bill saved successfully');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][not(normalize-space(.))]', { note: 'Product cell of row 1 is empty' });
  await pur.leaveBill(app);
  // Expected 3: no new bill in the Purchase > Bill list
  await pur.purchaseBillList(app);
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="partyBillNo" and normalize-space(.)="QA-A057-{now}"]', { note: 'The bill is not in the list' });
  await app.screenshot('TC_ACC_057');
  await app.cleanup(async () => {
    await pur.leaveBill(app);
  });
});
