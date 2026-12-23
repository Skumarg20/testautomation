// TC_ACC_058: Create purchase bill with invalid date
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "11-12-2026" (same rows as "Ten Points Test Cases.xlsx" of 11-Dec-2026, re-checked 14-Dec), reviewer columns: Review verdict "Review – usable";
//   the steps below are the reviewer's "Validated Manual Test Steps". This spec is the source.
// Module: accounting   Priority: p2   Trade: all
// Preconditions (sheet):
//   - Company QA Pharma Distribution, admin user; party 'Cash Account'; item QA_Item_GST12
//   - Back-date billing is NOT allowed for purchase in Control Room (default): 'Purchase BackDate BIlling' = No
// Expected (sheet):
//   1. Warning toast 'Back Date Billing Not Allowed'
//   2. The bill cannot be saved with that date; nothing is saved
// Destructive: no
// Sources: test-scripts/lib/purchaseSteps.ts; backend/knowledge/purchase.yaml (CR 4201, AlertMsg.BackDate)
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Purchase bill with a back date is refused → QA Pharma Distribution → Purchase BackDate BIlling = No → Purchase > Bill → Create/F2 → Cash Account → Start Manual Entry → Entry Date 10-04-2026, Enter → "Back Date Billing Not Allowed" → nothing saved', { tag: ['@TC_ACC_058', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_058', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  // Precondition 3: back-date billing not allowed for purchase
  await app.ensureSetting('Purchase BackDate BIlling = No');
  // Step 1: Open Purchase > Bill and press Create/F2
  await pur.newPurchaseBill(app);
  // Step 2: 'Cash Account'.  Step 3: Start Manual Entry, if shown
  await pur.pickParty(app, 'Cash Account');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Step 4: in 'Entry Date' type 10-04-2026 (a date before today) and press Enter
  await app.click('input[id^="txtbillDate"]');
  await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
  await app.fill('input[id^="txtbillDate"]', '10-04-2026', { fixedDate: true, note: 'Entry Date 10-04-2026' });
  await app.press('Enter', { target: 'input[id^="txtbillDate"]' });
  await app.sleep(1.5);
  // Step 5: if no message shows, click the Product cell of grid row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true, unlessText: 'Back Date Billing Not Allowed', note: 'Product cell of row 1 (only when no message came)' });
  // Expected 1: warning toast
  await app.waitText('Back Date Billing Not Allowed');
  await app.screenshot('TC_ACC_058');
  // Expected 2: nothing is saved
  await app.assertNoText('Purchase Bill saved successfully');
  await app.cleanup(async () => {
    await pur.leaveBill(app);
  });
});
