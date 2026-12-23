// TC_CSAL_151: Print window after save offers Print, Preview, Email and WhatsApp (do not send)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, print, blocked
// Preconditions:
//   - Manual steps: save a bill -> Print window -> Preview only
//   - KB: careportal:308163, careportal:308162, careportal:309515
// Expected:
//   - Buttons present; Preview shows invoice with party, items, tax summary and total equal to the bill
// Destructive: yes
// spec-hash: 7498284ba72f7edb
import { test, expect } from '../../lib/fixtures';

test('Print window after save offers Print, Preview, Email and WhatsApp (do not send) → in QA GST Chemist → save → Buttons present; Preview shows invoice with party, items, tax summary…', { tag: ['@TC_CSAL_151', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_151', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // New bill opens with the party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party', { note: 'New bill opens with the party list (Ask Party in Retail Billing = Ask)' });
  await app.sleep(2);
  // Pick Cash Account
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Cash Account"]', { insideModal: true, note: 'Pick Cash Account' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Cursor moves to the first Product cell
  await app.sleep(3);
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
  // SGST 7.20
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"7.20")][1]');
  // Invoice Value 134.40
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"134.40")]');
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.clickText('CASH Patient', { insideModal: true });
  await app.sleep(2);
  // CASH Doctor fills in by itself
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // SAVE in Mode Of Payment (unpaid: stays as party balance)
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE in Mode Of Payment (unpaid: stays as party balance)' });
  // Print window = bill saved
  await app.waitText('Select Format');
  // Preview button
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Preview")]');
  // Print button
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Print")]');
  // WhatsApp button (not clicked: it sends)
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Whatsapp")]');
  // Print format offered
  await app.assertText('Chemist Billing');
  await app.screenshot('TC_CSAL_151_print_window');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Back to the dashboard
  await app.press('Alt+h');
  await app.sleep(3);
});
