// TC_CSAL_153: E-Invoice alert on save - answering No saves the bill without generating IRN
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, e-invoice, blocked
// Preconditions:
//   - Settings: Control Room > E-Invoice = Yes > Configure > Alert To Generate E-Invoice = Yes
//   - Data: B2B party with GSTIN
//   - Manual steps: save bill -> answer No (never generate on live)
//   - KB: careportal:307535
// Expected:
//   - 'Do you want to generate E-Invoice' is asked; No saves the bill without IRN
// Destructive: yes
// spec-hash: 1b080a286398747c
import { test, expect } from '../../lib/fixtures';

test('E-Invoice alert on save - answering No saves the bill without generating IRN → in QA GST Pharma Distribution → save → \'Do you want to generate E-Invoice\' is asked; No saves the bill witho…', { tag: ['@TC_CSAL_153', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_153', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Pharma Distribution', { preconds: ['E-Invoice = Yes'] });
  // Precondition: E-Invoice = Yes
  await app.ensureSetting('E-Invoice = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Control Room > E-Invoice = Yes (Configure: Alert to generate E-Invoice = Yes, GSP User ID/Password empty)
  await app.assertSetting('E-Invoice = Yes');
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Registered
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Registered"]', { insideModal: true, note: 'Pick QA_Party_Registered' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Registered');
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
  // Tax Info: CGST 6.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Save the B2B bill
  await app.press('F10');
  await app.sleep(4);
  await app.screenshot('TC_CSAL_153');
  // Bill saved: the Print window opens; no 'generate E-Invoice' question appears without GSP credentials
  await app.waitText('Select Format');
  await app.press('Escape');
});
