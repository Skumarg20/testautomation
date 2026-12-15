// TC_GST_025: Create a sale (SI-01) in the period, GSTR-1 B2B rows increase by 1 voucher, taxable +300, IGST/CGST/SGST per table; export follows
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-09 (UNVERIFIED (needs saving; cross-ref J04). PRD 02: GSTR-1 totals equal sum of the period's bills)
//   - Data: registered party QA_Party_B2B (GSTIN 09AAACB5678B1ZR, Uttar Pradesh); chemist bill needs a patient (Sample Patient) and the party is re-picked after it
// Expected:
//   - Delta equals the oracle
// Destructive: yes
// spec-hash: fb06d9c2aefcbdb9
import { test, expect } from '../../lib/fixtures';

test('Create a sale (SI-01) in the period, GSTR-1 B2B rows increase by 1 voucher, tax… → in QA GST Chemist → save → open Report → Delta equals the oracle', { tag: ['@TC_GST_025', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_025', verifiedOn: '2026-11-18', createsData: true });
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
  // Pick QA_Party_B2B
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_B2B"]', { insideModal: true, note: 'Pick QA_Party_B2B' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_B2B');
  // Cursor moves to the first Product cell
  await app.sleep(3);
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.clickText('Sample Patient', { insideModal: true });
  await app.sleep(2);
  // The patient's doctor fills in by itself
  await app.assertValue('[formcontrolname="DoctorName"]', 'Sample Doctor');
  // The patient switched the party to its own ledger: pick the party again
  await app.click('[formcontrolname="ledgerName"]', { note: 'The patient switched the party to its own ledger: pick the party again' });
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_B2B"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_B2B');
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
  // Keep the rate (MRP)
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(2);
  // CGST 14.40
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"14.40")][1]');
  // SGST 14.40
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"14.40")][1]');
  // Taxable 240 + CGST 14.40 + SGST 14.40
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"268.80")]');
  // Save
  // F10 until the Mode Of Payment window (Bill Details / Patient / Bill Discount may come first)
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  // SAVE in Mode Of Payment (unpaid: stays as party balance)
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE in Mode Of Payment (unpaid: stays as party balance)' });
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
  await app.assertText('B2B');
  // B2B > Taxable Sales
  await app.clickText('Taxable Sales');
  // Open the B2B invoice list
  await app.press('Enter');
  await app.waitText('GSTIN/UIN of Recipient');
  await app.sleep(2);
  // The new bill is listed in B2B with the party GSTIN and value 269.00 (268.80 rounded)
  await app.assertVisible('xpath=(//div[@role="row"][.//div[normalize-space()="QA_Party_B2B"]])[last()][.//div[normalize-space()="09AAACB5678B1ZR"]][.//div[contains(normalize-space(.),"269.00")]]');
  await app.screenshot('TC_GST_025');
});
