// TC_CMAS_067: Required Country of origin in Item Master = Yes shows a Country of origin field
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, settings, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Required Country of origin in Item Master = Yes, then No
//   - KB: settings crawl
//   - Open question: re-checked KB (docs) - no doc found for 'Required Country of origin in Item Master'; whether the field is mandatory is still unknown.
// Expected:
//   - The field appears with Yes and is hidden with No
// Destructive: yes
// spec-hash: 905de2ee4dd81e82
import { test, expect } from '../../lib/fixtures';

test('Required Country of origin in Item Master = Yes shows a Country of origin field → in QA Billing General → The field appears with Yes and is hidden with No', { tag: ['@TC_CMAS_067', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_067', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Required Country of origin in Item Master = Yes'] });
  // Precondition: Required Country of origin in Item Master = Yes
  await app.ensureSetting('Required Country of origin in Item Master = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Required Country of origin in Item Master = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Country of origin field shown on Create Item
  await app.assertVisible('xpath=//label[starts-with(normalize-space(),"Country")]');
  await app.screenshot('TC_CMAS_067_yes');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Required Country of origin in Item Master = No');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Field hidden when No
  await app.assertNotVisible('xpath=//label[starts-with(normalize-space(),"Country")]');
  await app.screenshot('TC_CMAS_067_no');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.assertSetting('Required Country of origin in Item Master = No');
  });
});
