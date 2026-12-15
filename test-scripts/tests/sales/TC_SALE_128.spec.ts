// TC_SALE_128: GST Calculation (Inclusive calculation)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-014 (Ajay row 14)
//   - Group: GST and tax
//   - Manual steps: change calculation to inclusive->add taxable items
//   - Needs: any trade
//   - Settings: Calculation Type in Sale (Sale Bill, first of three same-named settings) = Inclusive, restored to Exclusive at the end
// Expected:
//   - invoice,CGST and SGST or IGST should calculate correctly
// Destructive: yes
// spec-hash: aef6a468be6eef06
import { test, expect } from '../../lib/fixtures';

test('GST Calculation (Inclusive calculation) → in QA GST Pharma Distribution → set Calculation Type in Sale #1 = Inclusive → open Sale Bill → invoice,CGST and SGST or IGST should calculate correctly', { tag: ['@TC_SALE_128', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_128', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Sale bill calculation: Inclusive (rate already contains GST)
  await app.setSetting('Calculation Type in Sale #1 = Inclusive');
  await app.openScreen('sale_bill');
  // New bill opens with the party list
  await app.waitText('Select Party', { note: 'New bill opens with the party list' });
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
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
  // CGST 6% backed out of 100: 100 - 100/1.12 = 10.71, half each
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="5.36"]');
  // Tax Info: SGST 5.36
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="5.36"]');
  // Inclusive: invoice value stays 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 100.00"]');
  await app.screenshot('TC_SALE_128');
  // Leave the bill unsaved: back to the dashboard
  await app.press('Alt+H');
  // Yes, the unsaved data may be lost
  await app.click('#btnYes', { insideModal: true });
  // Dashboard
  await app.waitText('Getting Started');
  // Put the default back
  await app.setSetting('Calculation Type in Sale #1 = Exclusive');
});
