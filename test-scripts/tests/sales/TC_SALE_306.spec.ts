// TC_SALE_306: Patient doctor optional
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-142 (Ajay row 142)
//   - Group: Patient/doctor (chemist)
//   - Manual steps: Disable mandatory → leave doctor blank
//   - Needs: chemist account
// Expected:
//   - Bill should save
// Destructive: yes
// spec-hash: dafbde731b8907c0
import { test, expect } from '../../lib/fixtures';

test('Patient doctor optional → in QA Chemist → set Patient & Doctor Name Y-must N-not necessary… → save → Bill should save', { tag: ['@TC_SALE_306', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_306', createsData: true });
  await app.useCompany('QA Chemist');
  // Patient & Doctor not necessary
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = No');
  // Dashboard first
  await app.press('Alt+H');
  await app.sleep(3);
  // Only if an unsaved bill was open: Yes, leave it
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard loaded
  await app.waitText('Welcome To Marg Books');
  await app.sleep(3);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Sale bill opens
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Click the bill Date (also closes the Set Transaction Preferences popup when it shows)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account and the bill number fill in
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan barcode 21110003 (QA_BATCH item, batch QAB3)
  await app.fill('#txt-tmp_barcode-0', '21110003', { note: 'Scan barcode 21110003 (QA_BATCH item, batch QAB3)' });
  await app.press('Enter');
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  // Item row added (batch QAB3)
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")])[1]', { note: 'Item row added (batch QAB3)' });
  // Leave the line (closes the Last Deal panel)
  await app.press('Enter');
  await app.sleep(1);
  // Patient left empty
  await app.assertValue('[formcontrolname="PatientName"]', '');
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
  // Print popup appears
  await app.assertText('Select Format');
  await app.screenshot('TC_SALE_306');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // No required-field flag on Patient
  await app.assertNotVisible('[formcontrolname="PatientName"].ng-invalid');
  await app.cleanup(async () => {
    // Close a print popup, if shown
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: leave the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close button of the bill
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
