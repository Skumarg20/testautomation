// TC_CACC_089: No e-invoice prompt after saving a sale when E-Invoice = No
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, settings, passed
// Preconditions:
//   - Settings: Control Room > E-Invoice = No
//   - KB: onedrive E-Invoice v1.1#1.5
//   - Settings: E-Invoice = No for the check (company value Yes, restored by the steps)
// Expected:
//   - The bill saves without the 'Want to generate E-invoice ?' prompt
// Destructive: yes
// spec-hash: 0885559678cf1fe2
import { test, expect } from '../../lib/fixtures';

test('No e-invoice prompt after saving a sale when E-Invoice = No → in QA GST Garment → set E-Invoice = No → save → set E-Invoice = Yes → The bill saves without the \'Want to generate E-invoice ?\' prompt', { tag: ['@TC_CACC_089', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_089', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Garment', { preconds: ['E-Invoice = No', 'Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: E-Invoice = No
  await app.ensureSetting('E-Invoice = No', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Company value
  await app.assertSetting('E-Invoice = Yes');
  await app.setSetting('E-Invoice = No');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_B2B
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_B2B"]', { insideModal: true, note: 'Pick QA_Party_B2B' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_B2B');
  // Cursor on the first Product cell
  await app.sleep(3);
  // Click the first Barcode cell (closes the item list if it opened by itself)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  // Enter on the empty Barcode cell opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Type QA_Item_GST12 in the item search
  await app.press('Q');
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
  await app.sleep(2);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Free qty: none
  await app.assertVisible('#txt-free-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-tmp_barcode-1');
  await app.sleep(1);
  // Invoice Value 112.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"112.00")]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Saved straight to the print window
  await app.waitText('Select Format');
  // No 'Want to generate E-invoice ?' prompt
  await app.assertNotVisible('xpath=//*[contains(text(),"generate E-invoice") or contains(text(),"generate E-Invoice")]');
  await app.screenshot('TC_CACC_089');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Put the setting back
  await app.setSetting('E-Invoice = Yes');
});
