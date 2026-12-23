// TC_054: Near-Expiry Batch → Open Sale Bill → Fill Header → Select Item with Near-Expiry Batch → Select Near-Expiry Batch
// Reviewer final remark (Babu_Sale_TestCases_TC032-TC079_Final_Remarks.xlsx, 17-Dec-2026): Passed – Near-expiry batch QA_B_3M was identified as NE and allowed for billing.
// Source YAML: test-cases/saved/TC_054.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:creation.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-07 15:22
//   - Source: ANUJ RAGHAV's creation.spec.ts (Playwright), converted to Studio steps
//   - Note: Company: QA Pharma Distribution (QA GST Chemist has no item with several batches)
//   - Note: Data: QA_BATCH_ITEM batches QA_B_OK (12-2028), QA_B_3M (02-2027), QA_B_3M (02-2027, near expiry; QA_B_NE 12-2026 now counts as expired), QA_B_EXP (10-2026, expired)
// Expected:
//   - QA_B_3M marked NE and can be billed
// spec-hash: ee851bdb72995231
import { test, expect } from '../../lib/fixtures';

test('Near-Expiry Batch → Open Sale Bill → Fill Header → Select Item with Near-Expiry Batch → Select Near-Expiry Batch', { tag: ['@TC_054', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_054', createsData: false });
  // Open the QA test company QA Pharma Distribution
  await app.useCompany('QA Pharma Distribution');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Alt+N: new Sale Bill
  await app.press('Alt+n');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.sleep(3);
  // Select Series (if asked): Default
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="Default"]]//div[@col-id][1]', { optional: true, insideModal: true, note: 'Select Series (if asked): Default' });
  await app.sleep(2);
  // Party Name (only when the party list did not open by itself)
  await app.click('xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', { optional: true });
  // Enter opens the party list
  await app.press('Enter', { target: 'xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', optional: true, note: 'Enter opens the party list' });
  await app.waitText('Select Party');
  await app.sleep(1);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  // Search QA_BATCH_ITEM
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(2);
  // Take QA_BATCH_ITEM (several batches)
  await app.press('Enter', { target: 'input#searchItems' });
  // Batch window opens
  await app.waitText('Closing Qty.', { note: 'Batch window opens' });
  await app.sleep(1.5);
  // QA_B_3M (02-2027) is marked NE (near expiry)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_3M"]]//div[@col-id="deal" and normalize-space()="NE"]');
  // Type QA_B_3M in the batch window search
  await app.press('Q', { note: 'Type QA_B_3M in the batch window search' });
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('_');
  await app.press('3');
  await app.press('M');
  await app.sleep(2);
  // QA_B_3M is the highlighted batch
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_3M"]]', { note: 'QA_B_3M is the highlighted batch' });
  // Select QA_B_3M
  await app.press('Enter', { note: 'Select QA_B_3M' });
  await app.sleep(2);
  // Near-expiry confirmation (if the company indicates it): Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // QA_B_3M is on the line
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_B_3M")])[1]');
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Keep the rate
  await app.press('Enter');
  await app.sleep(2);
  // 'Update Change Rate', if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.screenshot('ANUJ_BATCH_NE');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(1.5);
    // Close without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
