// TC_CSAL_003: Editing a saved bill to an earlier date is blocked when Sale BackDate Billing = No
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, settings, negative, date, edit, passed
// Preconditions:
//   - Settings: Control Room > Sale BackDate Billing (CR 4200) = No; user is NOT super admin
//   - Data: a QA_ sale bill dated today
//   - Manual steps: Sale > Bill list -> Edit the QA_ bill -> change bill date to yesterday -> Save
//   - KB: sales-purchase/13 M1-M13 (DC.backDate DC:2728-2739: on edit, original date > new date is blocked); 16a M12
// Expected:
//   - Alert 'Back Date Billing Not Allowed' and the bill is not saved with the earlier date
//   - Moving the date later (still within FY and not future) is allowed
// spec-hash: 71cedb0bebb38664
import { test, expect } from '../../lib/fixtures';

test('Editing a saved bill to an earlier date is blocked when Sale BackDate Billing =… → in QA Automobile → Alert \'Back Date Billing Not Allowed\' and the bill is not saved with…', { tag: ['@TC_CSAL_003', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_003', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile', { preconds: ['Sale BackDate Billing = No'] });
  // Precondition: Sale BackDate Billing = No
  await app.ensureSetting('Sale BackDate Billing = No', { optionalEnv: true });
  // Control Room: Sale BackDate Billing = No
  await app.ensureSetting('Sale BackDate Billing = No');
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Sale bill list (Alt+M)
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(4);
  // Edit the newest QA bill (dated today)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="entryNo" and string-length(normalize-space())=7]])[last()]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_');
  await app.sleep(3);
  await app.click('xpath=//input[contains(@class,"mydate")]', { insideModal: true });
  await app.sleep(1);
  // Change the bill date to yesterday
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today-1}', { insideModal: true });
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Alert: Back Date Billing Not Allowed
  await app.waitText('Back Date Billing Not Allowed');
  await app.screenshot('TC_CSAL_003_8808');
  await app.sleep(4);
  // Leave the bill (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  // Yes: close without saving
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
});
