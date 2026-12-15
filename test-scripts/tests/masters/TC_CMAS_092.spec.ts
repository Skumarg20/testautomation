// TC_CMAS_092: Agency subgroup required? = Yes shows Main Group and Under Company
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Agency subgroup required? = Yes, then No
//   - Manual steps: Agency -> Create -> Main Group No -> Under Company QA_Agency_1 -> Save
//   - KB: simple-masters-a.md#9 (maingroup visible only when isSubGroup != 'F'; parentlinkid 'Under Company')
// Expected:
//   - Yes: Main Group and Under Company fields shown and sub-agency saved under QA_Agency_1; No: fields hidden
// Destructive: yes
// spec-hash: 2cd85b5e9c0c13b3
import { test, expect } from '../../lib/fixtures';

test('Agency subgroup required? = Yes shows Main Group and Under Company → in QA Billing General → Yes: Main Group and Under Company fields shown and sub-agency saved u…', { tag: ['@TC_CMAS_092', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_092', createsData: false });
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
  await app.waitText('Create');
  await app.sleep(2);
  // Main Group shown
  await app.assertVisible('#drpMainGroup');
  await app.fill('#txtCName', 'QA_SubAgency_092_{now}');
  await app.select('#drpMainGroup', 'No');
  await app.sleep(1);
  await app.assertText('Under Company');
  await app.screenshot('TC_CMAS_092_yes');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Agency subgroup required? = No');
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
  // Hidden with No
  await app.assertNotVisible('#drpMainGroup');
  await app.screenshot('TC_CMAS_092_no');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
