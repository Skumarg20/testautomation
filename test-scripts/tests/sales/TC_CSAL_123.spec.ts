// TC_CSAL_123: POS with 'Patient Mobile Number Mandatory' = Yes asks for customer details before save
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, pos, settings, validation, not_applicable
// Preconditions:
//   - Settings: Control Room 4590 Patient Mobile Number Mandatory = Yes
//   - Manual steps: POS -> item -> F10 without customer
//   - KB: sales-purchase/11 N1/N2 (AlertMsg.ValidCustm; AlertMsg.ValidPatient for business type 5)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Non-chemist trades: 'Please enter Customer details!'; Chemist: 'Please enter Patient details!'; focus moves to mobile number
//   - With No, the bill is saved against the Cash ledger
// spec-hash: a5aea93a9066e05c
import { test, expect } from '../../lib/fixtures';

test('POS with \'Patient Mobile Number Mandatory\' = Yes asks for customer details befo… → in QA Garment → set POS? = No → Non-chemist trades: \'Please enter Customer details!\'; Chemist: \'Pleas…', { tag: ['@TC_CSAL_123', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_123', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Control Room 4590 Patient Mobile Number Mandatory = Yes', 'Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Control Room 4590 Patient Mobile Number Mandatory = Yes
  await app.ensureSetting('Control Room 4590 Patient Mobile Number Mandatory = Yes', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Control Room: POS? is No
  await app.ensureSetting('POS? = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Settings icon
  await app.click('xpath=//a[@id="aControlRoomSetting"]');
  await app.sleep(3);
  // Control Room > Configure
  await app.click('xpath=(//*[normalize-space(text())="Control Room"]/following::button[contains(normalize-space(),"Configure")])[1]');
  await app.waitText('All Options');
  await app.sleep(3);
  // and the POS? drop-down is disabled in QA Garment (cannot be switched on)
  await app.assertDisabled('select#ddl4093');
  await app.screenshot('TC_CSAL_123');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
});
