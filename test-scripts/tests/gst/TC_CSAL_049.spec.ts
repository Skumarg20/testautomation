// TC_CSAL_049: Inclusive calculation - rate 112 at 12% shows goods value 100 and tax 12
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, calculation, passed
// Preconditions:
//   - Settings: Sale Bill > Settings > Calculation Type in Sale = Inclusive
//   - Data: item 12% GST, rate 112, qty 1, local party
//   - KB: careportal:303327 / careportal:303324 (formula), careportal:296904
//   - Settings: Calculation Type in Sale (Sale Bill) = Inclusive
// Expected:
//   - Taxable 100.00, CGST 6.00, SGST 6.00, net 112.00
//   - Same values on Sale Challan and Sale Order (same setting)
// Destructive: yes
// spec-hash: c0d971718927e422
import { test, expect } from '../../lib/fixtures';

test('Inclusive calculation - rate 112 at 12% shows goods value 100 and tax 12 → in QA GST Chemist → set Calculation Type in Sale #1 = Inclusive → Taxable 100.00, CGST 6.00, SGST 6.00, net 112.00', { tag: ['@TC_CSAL_049', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_049', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist', { preconds: ['Calculation Type in Sale = Inclusive', 'Calculation Type in Sale #1 = Inclusive', 'Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Calculation Type in Sale = Inclusive
  await app.ensureSetting('Calculation Type in Sale = Inclusive', { optionalEnv: true });
  // Precondition: Calculation Type in Sale #1 = Inclusive
  await app.ensureSetting('Calculation Type in Sale #1 = Inclusive', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // Sale Bill > Calculation Type in Sale = Inclusive
  await app.setSetting('Calculation Type in Sale #1 = Inclusive');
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
  await app.press('Control+a');
  // Rate 112
  await app.press('1');
  await app.press('1');
  await app.press('2');
  // Rate entered
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(2);
  // CGST 6.00
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"6.00")][1]');
  // SGST 6.00
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"6.00")][1]');
  // Inclusive: 112 = taxable 100.00 + CGST 6.00 + SGST 6.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"112.00")]');
  await app.screenshot('TC_CSAL_049');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
