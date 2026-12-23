// TC_SALE_008: Save a bill by barcode / item code / description / mixed
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md CR-08
//   - Status: Ported, asserts print preview appears
//   - Setting: Barcode Required = Batch wise
//   - Cash bills need a patient: CASH Patient (brings CASH Doctor)
// Expected:
//   - A bill whose lines come from a barcode and from the item description (mixed) saves
//   - After save the print popup (Preview / Print) appears
// Destructive: yes
// spec-hash: 786d942d6c5b771b
import { test, expect } from '../../lib/fixtures';

test('Save a bill by barcode / item code / description / mixed → in QA Chemist → open Sale Bill → pick QA_Item_GST5 → save → A bill whose lines come from a barcode and from the item description…', { tag: ['@TC_SALE_008', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_008', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Barcode Required = Batch wise'] });
  // Precondition: Barcode Required = Batch wise
  await app.ensureSetting('Barcode Required = Batch wise', { optionalEnv: true, note: 'Precondition: Barcode Required = Batch wise' });
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan barcode 21110003
  await app.fill('#txt-tmp_barcode-0', '21110003');
  await app.press('Enter');
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  // Line 1 batchLinkID shows QAB3
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")])[1]');
  // Move to the next line
  await app.press('Enter');
  await app.sleep(1);
  // Enter on the empty Barcode cell of line 2 opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell of line 2 opens Select Item' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('QA_Item_GST5');
  // Pick QA_Item_GST5 from the item list
  await app.clickText('QA_Item_GST5', { insideModal: true, note: 'Pick QA_Item_GST5 from the item list' });
  // The batch window opens (first batch QAB1 highlighted, FIFO order QAB1, QANE1, QAB2, QAB3)
  await app.waitText('Closing Qty.', { note: 'The batch window opens (first batch QAB1 highlighted, FIFO order QAB1, QANE1, QAB2, QAB3)' });
  await app.waitText('QAC1');
  await app.sleep(2);
  // Take the only batch QAC1
  await app.press('Enter', { note: 'Take the only batch QAC1' });
  await app.sleep(2);
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-1', '1');
  await app.press('Enter');
  // Line 2 itemLinkID shows QA_Item_GST5
  await app.assertVisible('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")])[1]');
  // Leave the line (closes the Last Deal panel that covers the header)
  await app.press('Enter');
  await app.sleep(1);
  // Patient Name (required for a cash bill)
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.clickText('CASH Patient', { insideModal: true });
  // The patient brings its doctor
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  // Save (first F10 stops on Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Save again: Mode Of Payment opens
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save in Mode Of Payment
  await app.click('role=button:SAVE', { insideModal: true });
  // App confirms the save
  await app.waitText('Sale Bill Saved Successfully');
  // Print popup (preview/print choice) appears
  await app.assertText('Select Format');
  await app.screenshot('TC_SALE_008');
});
