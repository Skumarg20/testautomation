// TC_CACC_062: Inter-state sale to unregistered consumer above the limit lands in B2C (Large)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, calculation, passed
// Preconditions:
//   - Data: QA_ unregistered party of another state; sale above the B2C Large threshold
//   - Answered from KB: careportal:298302 - an inter-state sale to a consumer/unregistered party with transaction value above 2.5 Lakhs is a B2C Large invoice; below 2.5 Lakhs it is B2C Small. (The KB states 2.5 lakh; the revised Rs 1 lakh limit is not mentioned.)
//   - KB: careportal:298302 (B2C Large: inter-state sale to consumer above a value); careportal:298302#2
//   - Data: QA_Party_Interstate (Sundry Debtor, Delhi, unregistered); stock negative allowed (qty 2100 against 100 in stock)
// Expected:
//   - An inter-state bill to the unregistered party above Rs 2,50,000 is counted in B2C(Large) with IGST; a bill below Rs 2,50,000 goes to B2C(Small)
// Destructive: yes
// spec-hash: a7744232eea2b7f0
import { test, expect } from '../../lib/fixtures';

test('Inter-state sale to unregistered consumer above the limit lands in B2C (Large) → in QA GST Chemist → save → open Report → An inter-state bill to the unregistered party above Rs 2,50,000 is co…', { tag: ['@TC_CACC_062', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_062', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // The bill is saved without an M.R. name (QA baseline of QA GST Chemist: No; put back after the test)
  await app.ensureSetting('M.R Required In Sale? = No');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // New bill opens with the party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party', { note: 'New bill opens with the party list (Ask Party in Retail Billing = Ask)' });
  await app.sleep(2);
  // Pick QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true, note: 'Pick QA_Party_Interstate' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Interstate');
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
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Interstate');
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
  // Qty 2100
  await app.press('2');
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  // Cursor on the rate
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  // Keep the rate (MRP)
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(2);
  // IGST 30,240.00
  await app.assertVisible('xpath=//*[normalize-space()="IGST"]/following::*[contains(normalize-space(.),"30,240.00")][1]');
  // Taxable 2,52,000 + IGST 30,240 (inter-state: IGST, no CGST/SGST)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"2,82,240.00")]');
  await app.screenshot('TC_CACC_062_bill');
  // Save
  // F10 until the Mode Of Payment window (Bill Details / Patient / Bill Discount may come first)
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  // SAVE in Mode Of Payment (unpaid: stays as party balance)
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE in Mode Of Payment (unpaid: stays as party balance)' });
  // Bill above 50,000 asks for an E-way Bill
  await app.waitText('Want to generate E-way Bill');
  // Later (no e-way bill)
  await app.click('#btnLater', { insideModal: true });
  // Print window = bill saved
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Back to the dashboard
  await app.press('Alt+h');
  await app.sleep(3);
  // Dashboard
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // B2C(Large) Invoices
  await app.clickText('B2C(Large)', { exact: false });
  // Open the B2C(Large) invoice list
  await app.press('Enter');
  await app.waitText('Place Of Supply');
  await app.sleep(2);
  // The 2,82,240 inter-state bill (place of supply Delhi) is listed in B2C(Large)
  await app.assertVisible('xpath=//div[@role="row"][.//div[contains(normalize-space(.),"282240.00")]][.//div[contains(normalize-space(.),"Delhi")]]');
  await app.screenshot('TC_CACC_062');
});
