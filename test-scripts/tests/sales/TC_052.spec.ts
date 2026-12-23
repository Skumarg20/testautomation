// TC_052: Expiry Batch → Open Sale Bill → Fill Header → Select Item with Expired Batch → Select Expired Batch
// Reviewer final remark (Babu_Sale_TestCases_TC032-TC079_Final_Remarks.xlsx, 17-Dec-2026): Passed – Expired batch QA_B_EXP was blocked and not added to the bill.
// Source YAML: test-cases/saved/TC_052.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:creation.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-07 15:02
//   - Source: ANUJ RAGHAV's creation.spec.ts (Playwright), converted to Studio steps
//   - Note: Company: QA Pharma Distribution (QA GST Chemist has no item with several batches)
//   - Note: Data: QA_BATCH_ITEM batches QA_B_OK (12-2028), QA_B_3M (02-2027), QA_B_NE (12-2026, near expiry), QA_B_EXP (10-2026, expired)
//   - Note: Expired items setting at its default (Indicate)
// Expected:
//   - 'QA_B_EXP Expired!' and the batch is not billed
// spec-hash: 87d0e09bb24a3ee7
import { test, expect } from '../../lib/fixtures';

test('Expiry Batch → Open Sale Bill → Fill Header → Select Item with Expired Batch → Select Expired Batch', { tag: ['@TC_052', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_052', createsData: false });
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
  // QA_B_EXP is marked EXP
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]//div[@col-id="deal" and normalize-space()="EXP"]');
  // Type QA_B_EXP in the batch window search
  await app.press('Q', { note: 'Type QA_B_EXP in the batch window search' });
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('_');
  await app.press('E');
  await app.press('X');
  await app.press('P');
  await app.sleep(2);
  // QA_B_EXP is the highlighted batch
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]', { note: 'QA_B_EXP is the highlighted batch' });
  // Select QA_B_EXP
  await app.press('Enter', { note: 'Select QA_B_EXP' });
  await app.sleep(2);
  // Message 'QA_B_EXP Expired!'
  await app.waitText('QA_B_EXP Expired!');
  // The expired batch is not put on the line
  await app.assertNotVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_B_EXP")])[1]', { note: 'The expired batch is not put on the line' });
  await app.screenshot('ANUJ_BATCH_EXP');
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
