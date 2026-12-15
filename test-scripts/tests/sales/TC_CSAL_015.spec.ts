// TC_CSAL_015: Ship To Address = Yes allows a different ship-to address on the sale bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, passed
// Preconditions:
//   - Settings: Control Room > Ship To Address? = Yes (page refresh alert accepted)
//   - Data: party QA_Party1 with an Other/Shipping address saved in the ledger
//   - Manual steps: Sale > Bill > Create -> party -> item -> Tab -> Save -> Bill Details > Bill to Ship to
//   - KB: careportal:308021, careportal:306288, careportal:303026
//   - Settings: Ship To Address? is set by the steps (Yes, then No); the company default is No
// Expected:
//   - With Yes: Other Address field exists in ledger master and Bill to/Ship to can be filled in bill details
//   - With No: the Other Address field is not shown in ledger master
// Destructive: yes
// spec-hash: a376d9707ca4dc2b
import { test, expect } from '../../lib/fixtures';

test('Ship To Address = Yes allows a different ship-to address on the sale bill → in QA Mobile Trade → go to /dashboard → With Yes: Other Address field exists in ledger master and Bill to/Shi…', { tag: ['@TC_CSAL_015', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_015', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Ship To Address? = Yes'] });
  // Precondition: Ship To Address? = Yes
  await app.ensureSetting('Ship To Address? = Yes', { optionalEnv: true });
  // Start on the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Control Room > Ship To Address? = Yes (save, page refresh)
  await app.setSetting('Ship To Address? = Yes');
  await app.assertSetting('Ship To Address? = Yes');
  // Master > Ledger > Create (Create Party)
  await app.goto('/partymaster/action/create');
  await app.waitText('Create Party');
  await app.sleep(2);
  // With Yes: the Other Add. field is in the ledger master
  await app.assertVisible('xpath=//label[normalize-space()="Other Add."]');
  // Other Add. has a Configure button (Multi Address window)
  await app.assertVisible('xpath=//label[normalize-space()="Other Add."]/following::button[normalize-space()="Configure"][1]');
  await app.screenshot('TC_CSAL_015');
  // Leave the empty Create Party form
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Ship To Address? = No
  await app.setSetting('Ship To Address? = No');
  await app.assertSetting('Ship To Address? = No');
  await app.goto('/partymaster/action/create');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Create Party form is open
  await app.assertVisible('xpath=//label[normalize-space()="Mail to"]');
  // With No: the Other Address field is not shown
  await app.assertNotVisible('xpath=//label[normalize-space()="Other Add."]');
  await app.screenshot('TC_CSAL_015_no');
  await app.cleanup(async () => {
    // Back to the dashboard
    await app.goto('/dashboard');
    await app.waitText('Net Sale');
    // Clean-up: Ship To Address? back to No (company default)
    await app.setSetting('Ship To Address? = No');
  });
});
