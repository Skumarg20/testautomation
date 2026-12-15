// TC_CHEM_066: Ask patient start and save = Save: patient window opens when saving the bill
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, patient, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Ask patient start and save ? = Save (crawl value)
//   - Manual steps: Sale > Bill -> Cash -> item -> Save
//   - KB: ContRoomSettingSaleBill Askpatientstartandsave
// Expected:
//   - Patient / doctor window appears at save time; after filling it the bill is saved
// Destructive: yes
// spec-hash: 01c2e8bb8de2429a
import { test, expect } from '../../lib/fixtures';

test('Ask patient start and save = Save: patient window opens when saving the bill → in QA Chemist → Patient / doctor window appears at save time; after filling it the bi…', { tag: ['@TC_CHEM_066', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_066', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Ask patient start and save ? = Save'] });
  // Precondition: Ask patient start and save ? = Save
  await app.ensureSetting('Ask patient start and save ? = Save', { optionalEnv: true });
  // Crawl value Save
  await app.ensureSetting('Ask patient start and save ? = Save');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_bill');
  // Click the bill Date (also closes the Set Transaction Preferences popup)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today's date; Cash Account fills in
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan barcode 21110003 (stock batch item)
  await app.fill('#txt-tmp_barcode-0', '21110003', { note: 'Scan barcode 21110003 (stock batch item)' });
  await app.press('Enter');
  // Quantity 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  // Line 1 has the batch
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")])[1]', { note: 'Line 1 has the batch' });
  // Leave the line
  await app.press('Enter');
  await app.sleep(1);
  // Patient not asked at start
  await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space()="PATIENT LIST"]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // Patient part asked at save time
  await app.assertVisible('xpath=//*[contains(normalize-space(text()),"Patient")]');
  // Not saved before patient is given
  await app.assertNoText('Sale Bill Saved Successfully');
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.waitText('CASH Patient');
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
  // Print popup appears
  await app.assertText('Select Format');
  await app.screenshot('TC_CHEM_066');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Close any popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close an open bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
  });
});
