// TC_CMAS_050: Cost Centre Management = Yes shows Master > Accounts Master > Cost Centre; No hides it
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Cost Centre Management = Yes, then No (restore original)
//   - KB: CostCenter_Functional_Specification_DRAFT.md#5 (CC-AC-001, CC-AC-003); crawl shows Cost Centre Group and Cost Centre Master pages
// Expected:
//   - With Yes the Cost Centre submenu (Cost Centre Group, Cost Centre Master) is shown for that company only; with No it is absent
// Destructive: yes
// spec-hash: e504f18cbe03b079
import { test, expect } from '../../lib/fixtures';

test('Cost Centre Management = Yes shows Master > Accounts Master > Cost Centre; No h… → in QA Billing General → With Yes the Cost Centre submenu (Cost Centre Group, Cost Centre Mast…', { tag: ['@TC_CMAS_050', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_050', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Cost Centre Management = Yes'] });
  // Precondition: Cost Centre Management = Yes
  await app.ensureSetting('Cost Centre Management = Yes', { optionalEnv: true });
  // Runner restores the setting after the run
  await app.setSetting('Cost Centre Management = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Cost Centre
  await app.fill('input[placeholder="Type to search"]', 'Cost Centre', { insideModal: true });
  await app.sleep(2);
  // Open Master / Accounts Master / Cost Centre / Cost Centre Group
  await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Cost Centre / Cost Centre Group"]', { insideModal: true });
  await app.waitText('Cost Centre Group');
  await app.sleep(2);
  await app.assertText('Cost Centre Group');
  await app.screenshot('TC_CMAS_050_yes');
  await app.setSetting('Cost Centre Management = No');
  await app.reload();
  await app.sleep(3);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Cost Centre', { insideModal: true });
  await app.sleep(2);
  // Menu hidden with No
  await app.assertNotVisible('xpath=//p[normalize-space()="Master / Accounts Master / Cost Centre / Cost Centre Group"]');
  await app.screenshot('TC_CMAS_050_no');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Put back
    await app.setSetting('Cost Centre Management = No');
  });
});
