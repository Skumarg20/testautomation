// TC_CSAL_041: Item merge in sale = Yes merges the same item entered twice into one line at save
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, unverified, app_defect
// Preconditions:
//   - Settings: Control Room > Item merge in sale = Yes
//   - Manual steps: Sale > Bill -> same item (same batch if batch trade) twice, qty 2 and 3 -> Save -> reopen
//   - KB: inventory-transaction/verification-frontend-2026-11-02 3.1 ('optional merge of identical items when batchmergedsale == T'); support:MB-38402, jira:MBC-12609 (re-checked)
//   - Open question: re-checked KB - only a support complaint (support:MB-38402: with Item Merge in Sale = Yes, items with the same barcode and parameters were not merged) and a test subtask jira:MBC-12609; no design doc states the merge rule.
//   - Settings: Control Room > Item merge in sale = Yes (set by the steps; the app keeps it No)
// Expected:
//   - Saved bill has one line with qty 5; with No two lines remain
// Known issue: yes
// Destructive: yes
// spec-hash: 1bc769ab12661f1a
import { test, expect } from '../../lib/fixtures';

test('Item merge in sale = Yes merges the same item entered twice into one line at sa… → in QA Automobile → set Item merge in sale = Yes → Saved bill has one line with qty 5; with No two lines remain', { tag: ['@TC_CSAL_041', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_041', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Item merge in sale = Yes'] });
  // Precondition: Item merge in sale = Yes
  await app.ensureSetting('Item merge in sale = Yes', { optionalEnv: true });
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Sale: Item merge in sale = Yes
  await app.setSetting('Item merge in sale = Yes');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Rate (default)
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 2
  await app.press('Space', { target: '#txt-itemLinkID-1', note: 'Open the item list on line 2' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 2 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="1"]//div[contains(.,"QA_Item_GST5")]');
  // Qty 3
  await app.fill('#txt-quantity-1', '3', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(2);
  // Rate (default)
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  // Two lines, 2 + 3, value 250
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"250.00")]');
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Full payment in cash
  await app.click('role=button:SAVE', { insideModal: true });
  // Bill saved; Print popup
  await app.waitText('Select Format');
  // Close the Print popup
  await app.press('Escape');
  await app.sleep(2);
  // Close the new bill's party window
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.waitText('Net Sale');
  // Sale bill list (Alt+M)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(4);
  // Edit today's 250.00 bill (the one just saved)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="totaliteminvoice" and contains(.,"250.00")]])[1]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST5');
  await app.sleep(3);
  await app.screenshot('TC_CSAL_041_8808');
  // One line QA_Item_GST5 qty 5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"5.00")]');
  // No second line
  await app.assertNotVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item")]');
  await app.cleanup(async () => {
    // Close the bill without saving
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Put the setting back
    await app.setSetting('Item merge in sale = No');
  });
});
