// TC_CHEM_123: Vat On MRP = Yes has no effect on a GST company sale calculation
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, settings, gst, passed
// Preconditions:
//   - Settings: Vat On MRP (CR 4137, key VatOnMRP, default No; crawl: Chemist Yes, Pharma No); Tax = GST
//   - KB: registry:setting:4137 (parent 4134, 4 Angular uses)
//   - Open question: confirm Vat On MRP is ignored for GST companies
//   - Settings: Vat On MRP = No at start (company value), changed to Yes and back to No by the steps; Calculation Type in Sale = Inclusive
// Expected:
//   - Same bill totals with Vat On MRP Yes and No
// Destructive: yes
// spec-hash: 8cfd39c72cf3aa5b
import { test, expect } from '../../lib/fixtures';

test('Vat On MRP = Yes has no effect on a GST company sale calculation → in QA GST Chemist → set Calculation Type in Sale #1 = Inclusive → set Vat On MRP = Yes → Same bill totals with Vat On MRP Yes and No', { tag: ['@TC_CHEM_123', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_123', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist', { preconds: ['Tax = GST', 'Vat On MRP = No at start', 'Calculation Type in Sale = Inclusive', 'Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Tax = GST
  await app.ensureSetting('Tax = GST', { optionalEnv: true });
  // Precondition: Vat On MRP = No at start
  await app.ensureSetting('Vat On MRP = No at start', { optionalEnv: true });
  // Precondition: Calculation Type in Sale = Inclusive
  await app.ensureSetting('Calculation Type in Sale = Inclusive', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Make the sale calculation Inclusive for this test (put back after it; other tests change it)
  await app.ensureSetting('Calculation Type in Sale #1 = Inclusive');
  await app.assertSetting('Calculation Type in Sale #1 = Inclusive');
  // Start with Vat On MRP = No
  await app.assertSetting('Vat On MRP = No');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // New bill opens with the party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party', { note: 'New bill opens with the party list (Ask Party in Retail Billing = Ask)' });
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor moves to the first Product cell
  await app.sleep(3);
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText('Sample Patient', { insideModal: true });
  await app.sleep(2);
  // The patient's doctor fills in by itself
  await app.assertValue('[formcontrolname="DoctorName"]', 'Sample Doctor');
  // The patient switched the party to its own ledger: pick the party again
  await app.click('[formcontrolname="ledgerName"]', { note: 'The patient switched the party to its own ledger: pick the party again' });
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor goes to the first Product cell and the item list opens
  await app.waitText('Select Item');
  // Type QA_Item_GST12 (the item list opens and filters)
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
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  // Take the batch
  await app.press('Enter', { note: 'Take the batch' });
  // Cursor on quantity
  await app.assertVisible('#txt-unitToEnteredValue-0');
  await app.sleep(1);
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor on the rate
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  // Keep the rate (MRP)
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(2);
  // CGST 6.43
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"6.43")][1]');
  // SGST 6.43
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"6.43")][1]');
  // Inclusive at MRP 120: taxable 107.14, CGST 6.43, SGST 6.43, total 120.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"120.00")]');
  await app.screenshot('TC_CHEM_123_no');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Esc Close the empty bill that opens next
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  // Back on the dashboard
  await app.assertVisible('text=Getting Started');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Vat On MRP = Yes');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // New bill opens with the party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party', { note: 'New bill opens with the party list (Ask Party in Retail Billing = Ask)' });
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor moves to the first Product cell
  await app.sleep(3);
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText('Sample Patient', { insideModal: true });
  await app.sleep(2);
  // The patient's doctor fills in by itself
  await app.assertValue('[formcontrolname="DoctorName"]', 'Sample Doctor');
  // The patient switched the party to its own ledger: pick the party again
  await app.click('[formcontrolname="ledgerName"]', { note: 'The patient switched the party to its own ledger: pick the party again' });
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor goes to the first Product cell and the item list opens
  await app.waitText('Select Item');
  // Type QA_Item_GST12 (the item list opens and filters)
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
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  // Take the batch
  await app.press('Enter', { note: 'Take the batch' });
  // Cursor on quantity
  await app.assertVisible('#txt-unitToEnteredValue-0');
  await app.sleep(1);
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor on the rate
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  // Keep the rate (MRP)
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(2);
  // CGST 6.43
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"6.43")][1]');
  // SGST 6.43
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"6.43")][1]');
  // Inclusive at MRP 120: taxable 107.14, CGST 6.43, SGST 6.43, total 120.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"120.00")]');
  await app.screenshot('TC_CHEM_123_yes');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Esc Close the empty bill that opens next
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  // Back on the dashboard
  await app.assertVisible('text=Getting Started');
  await app.press('Alt+h');
  await app.sleep(2);
  // Put the setting back
  await app.setSetting('Vat On MRP = No');
});
