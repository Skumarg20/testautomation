// TC_SALE_014: Invoice amount, Exclusive and Inclusive GST, with item/volume discounts
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md GS-01
//   - Status: QUESTION: formula lived in a helper never committed
// Expected:
//   - Inclusive (company default): 2 x 100 incl. -> taxable 178.57, CGST 10.71, SGST 10.71, invoice value 199.99
//   - Ctrl+R Exclusive: taxable 200.00, CGST 12.00, SGST 12.00, invoice value 224.00
// spec-hash: 453c206c4a11d2b4
import { test, expect } from '../../lib/fixtures';

test('Invoice amount, Exclusive and Inclusive GST, with item/volume discounts → in QA GST Chemist → Inclusive (company default): 2 x 100 incl. -> taxable 178.57, CGST 10…', { tag: ['@TC_SALE_014', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_014', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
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
  // Close the item list if it opened by itself
  await app.press('Escape', { optional: true });
  await app.sleep(1);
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
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  // Cursor on the rate
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  // Rate entered
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(2);
  // CGST 10.71
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"10.71")][1]');
  // SGST 10.71
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"10.71")][1]');
  // Inclusive (company default): 2 x 100 = 200 incl. -> taxable 178.57, CGST 10.71 + SGST 10.71, invoice 199.99
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"199.99")]');
  // Ctrl+R: change calculation to Exclusive
  await app.press('Control+r');
  await app.sleep(3);
  // CGST 12.00
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"12.00")][1]');
  // SGST 12.00
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"12.00")][1]');
  // Exclusive: taxable 200.00 + GST 24.00 = 224.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"224.00")]');
  await app.screenshot('TC_SALE_014');
  // Ctrl+R again: back to Inclusive (the bill remembers the last calculation type)
  await app.press('Control+r');
  await app.sleep(3);
  // Inclusive again: 199.99
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"199.99")]');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
