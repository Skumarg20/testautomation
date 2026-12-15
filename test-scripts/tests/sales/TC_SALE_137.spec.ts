// TC_SALE_137: IGST calculation
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-093 (Ajay row 93)
//   - Group: GST and tax
//   - Manual steps: Select inter-state party → add taxable item
//   - Needs: any trade
//   - Data: QA_Party_Interstate (Sundry Debtor, state Delhi); company state Uttar Pradesh; QA_Item_GST12 GST 12%
// Expected:
//   - Correct IGST should calculate
// spec-hash: ac5a5ed4bd3b50d9
import { test, expect } from '../../lib/fixtures';

test('IGST calculation → in QA GST Pharma Distribution → open Sale Bill → Correct IGST should calculate', { tag: ['@TC_SALE_137', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_137', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  await app.openScreen('sale_bill');
  // New bill opens with the party list
  await app.waitText('Select Party', { note: 'New bill opens with the party list' });
  // Pick QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true, note: 'Pick QA_Party_Interstate' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Interstate');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB1"]');
  // Take batch QAB1
  await app.press('Enter', { note: 'Take batch QAB1' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  // Go to the next empty line
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Inter-state party: the tax ledger is IGST Output
  await app.assertVisible('xpath=//div[@col-id="ledgerLinkID"][normalize-space()="IGST Output"]');
  // IGST 12% of 100
  await app.assertVisible('xpath=//div[normalize-space()="IGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="12.00"]');
  // No CGST/SGST on an inter-state bill
  await app.assertNotVisible('xpath=//div[normalize-space()="CGST"]');
  // Invoice Value 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 112.00"]');
  await app.screenshot('TC_SALE_137');
  // Close the bill without saving
  await app.press('Escape');
  // Yes, exit without saving
  await app.click('#btnYes', { insideModal: true });
});
