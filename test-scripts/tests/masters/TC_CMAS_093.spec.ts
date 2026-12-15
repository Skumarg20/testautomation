// TC_CMAS_093: Agency marked Main Group with a parent is refused by the server
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Agency subgroup required? = Yes
//   - KB: simple-masters-a.md#9-part-5 (parentlinkid != 0 and maingroup == 1 rejected, ErrItemCompanyparentandmaingroup)
//   - Open question: re-checked KB (code) - ErrItemCompanyparentandmaingroup text not found; whether the screen lets the user pick both is still unknown.
// Expected:
//   - Save refused
// Destructive: yes
// spec-hash: ef457b9065faf8fc
import { test, expect } from '../../lib/fixtures';

test('Agency marked Main Group with a parent is refused by the server → in QA Billing General → set Agency subgroup required? = Yes → pick QA_SubAgency_MG093 → save → Save refused', { tag: ['@TC_CMAS_093', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_093', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Agency subgroup required? = Yes'] });
  // Precondition: Agency subgroup required? = Yes
  await app.ensureSetting('Agency subgroup required? = Yes', { optionalEnv: true });
  await app.setSetting('Agency subgroup required? = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Agency
  await app.fill('input[placeholder="Type to search"]', 'Agency', { insideModal: true });
  await app.sleep(2);
  // Open Master / Inventory Master / Agency
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Agency"]', { insideModal: true });
  await app.waitText('List');
  await app.sleep(2);
  await app.press('F2');
  await app.sleep(3);
  await app.fill('#txtCName', 'QA_SubAgency_MG093');
  await app.select('#drpMainGroup', 'Yes');
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(3);
  // Not saved with a parent and Main Group Yes
  await app.assertNoText('Record Saved Successfully');
  await app.screenshot('TC_CMAS_093');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
