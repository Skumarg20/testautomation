// TC_SALE_307: Patient doctor at start
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-143 (Ajay row 143)
//   - Group: Patient/doctor (chemist)
//   - Manual steps: Mandatory at start → open bill
//   - Needs: chemist account
// Expected:
//   - Focus should move to patient/doctor field
// Destructive: yes
// spec-hash: ec654fd0db6f6ae9
import { test, expect } from '../../lib/fixtures';

test('Patient doctor at start → in QA Chemist → set Patient & Doctor Name Y-must N-not necessary… → set Ask patient start and save ? = Start → Focus should move to patient/doctor field', { tag: ['@TC_SALE_307', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_307', createsData: false });
  await app.useCompany('QA Chemist');
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = Yes');
  // CR 2371 = Start
  await app.setSetting('Ask patient start and save ? = Start');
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
  // Party Cash Account
  await app.click('[formcontrolname="ledgerName"]');
  // Leave the party
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_SALE_307');
  // Cursor goes to the patient field (Patient Mob./ID / Patient Name) before the grid
  await app.assertVisible('[formcontrolname*="atient"]:focus');
  // Doctor field present after the patient field
  await app.assertVisible('[formcontrolname="DoctorName"]');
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
