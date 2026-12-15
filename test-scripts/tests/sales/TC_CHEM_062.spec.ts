// TC_CHEM_062: Chemist cash bill saves without patient name when Patient & Doctor Name = No
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, patient, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Patient & Doctor Name Y-must N-not necessary = No (backup -> change -> restore)
//   - Manual steps: Sale > Bill -> Cash -> item -> Save with no patient
//   - KB: registry:setting:4028; transaction-flow.md :10527
// Expected:
//   - Bill saved without patient / doctor
// Destructive: yes
// spec-hash: 6e7325e5195f7cd5
import { test, expect } from '../../lib/fixtures';

test('Chemist cash bill saves without patient name when Patient & Doctor Name = No → in QA Chemist → set Patient & Doctor Name Y-must N-not necessary… → open Sale Bill → Bill saved without patient / doctor', { tag: ['@TC_CHEM_062', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_062', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Patient & Doctor Name Y-must N-not necessary = No'] });
  // Precondition: Patient & Doctor Name Y-must N-not necessary = No
  await app.ensureSetting('Patient & Doctor Name Y-must N-not necessary = No', { optionalEnv: true });
  // CR 4028; runner restores
  await app.setSetting('Patient & Doctor Name Y-must N-not necessary = No');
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
  await app.screenshot('TC_CHEM_062');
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
