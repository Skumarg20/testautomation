// TC_SALE_148: Exclusive + bill discount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-177 (Ajay row 177)
//   - Group: GST and tax
//   - Manual steps: Exclusive GST → apply bill discount
//   - Needs: any trade
//   - Settings: Calculation Type in Sale = Exclusive (QA GST Chemist default was Inclusive; set for this run)
// Expected:
//   - GST and invoice total should calculate correctly
// spec-hash: 5a2f1025c8b42d74
import { test, expect } from '../../lib/fixtures';

test('Exclusive + bill discount → in QA GST Chemist → set Calculation Type in Sale #1 = Exclusive → GST and invoice total should calculate correctly', { tag: ['@TC_SALE_148', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_148', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist', { preconds: ['Calculation Type in Sale = Exclusive', 'Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Calculation Type in Sale = Exclusive
  await app.ensureSetting('Calculation Type in Sale = Exclusive', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.ensureSetting('Calculation Type in Sale #1 = Exclusive');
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
  // CGST 7.20
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"7.20")][1]');
  // Before discount: 120 + 12% = 134.40
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"134.40")]');
  // Bill Discount % field
  await app.click('[formcontrolname="billDiscountInPercent"]');
  await app.press('Control+a');
  // Bill discount 10%
  await app.press('1');
  await app.press('0');
  await app.press('Tab');
  await app.sleep(2);
  // CGST 6.48
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"6.48")][1]');
  // SGST 6.48
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"6.48")][1]');
  // 10% bill discount: taxable 108.00, CGST 6.48, SGST 6.48, total 120.96
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"120.96")]');
  await app.screenshot('TC_SALE_148');
  // Leave the unsaved bill (Alt+H dashboard)
  await app.press('Alt+h');
  // Transaction data will be lost?
  await app.waitText('will be loss');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
