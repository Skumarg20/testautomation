// TC_SALE_206: After logging in/logging out, check that the settings remain the same.
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-049 (Sale checklist row 49)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Setting: Mode of Payment required in Sale = No before the case (the steps set it to Yes, log out, log in, check it, and set it back to No)
// Destructive: yes
// spec-hash: 2c3810f085ce22c8
import { test, expect } from '../../lib/fixtures';

test('After logging in/logging out, check that the settings remain the same. → in QA Billing General → set Mode of Payment required in Sale = Yes → set Mode of Payment required in Sale = No', { tag: ['@TC_SALE_206', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_206', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Mode of Payment required in Sale = No before the case'] });
  // Precondition: Mode of Payment required in Sale = No before the case
  await app.ensureSetting('Mode of Payment required in Sale = No before the case', { optionalEnv: true });
  // Change a setting before logging out
  await app.setSetting('Mode of Payment required in Sale = Yes');
  await app.press('Alt+H');
  // Profile picture menu
  await app.click('#dropdownMenuButton');
  await app.clickText('Logout');
  await app.sleep(3);
  // Sign in again
  await app.relogin();
  // Signed in again with the same company
  await app.assertText('QA Billing General');
  // Setting changed before logout is kept
  await app.assertSetting('Mode of Payment required in Sale = Yes');
  await app.assertSetting('Ask Party in Retail Billing #1 = Don\'t Ask');
  await app.assertSetting('Lot Rate Calculation = F7 Key');
  await app.cleanup(async () => {
    // Put the setting back
    await app.setSetting('Mode of Payment required in Sale = No');
    await app.assertSetting('Mode of Payment required in Sale = No');
  });
});
