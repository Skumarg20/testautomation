// TC_CMAS_053: A Cost Centre Group cannot be moved under itself or its child
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_CCG_1 with child QA_CCG_1a
//   - Manual steps: edit QA_CCG_1 -> open Under Group list
//   - KB: CostCenter_UI_Component_Mapping.md#2 (own subtree excluded from Under Group); CostCenter_API_Design.md#9
// Expected:
//   - QA_CCG_1 and QA_CCG_1a are not offered as Under Group
// Destructive: yes
// spec-hash: 2e0bc673b7320874
import { test, expect } from '../../lib/fixtures';

test('A Cost Centre Group cannot be moved under itself or its child → in QA Billing General → set Cost Centre Management = Yes → save → QA_CCG_1 and QA_CCG_1a are not offered as Under Group', { tag: ['@TC_CMAS_053', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_053', createsData: true });
  await app.useCompany('QA Billing General');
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
  await app.press('F2');
  await app.sleep(2);
  await app.fill('#name', 'QA_CCG_053', { insideModal: true });
  await app.press('F10');
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.press('F2');
  await app.sleep(2);
  await app.fill('#name', 'QA_CCG_053a', { insideModal: true });
  await app.select('#underGroup', 'QA_CCG_053');
  await app.press('F10');
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_CCG_053"]]');
  // Edit
  await app.press('F3');
  await app.sleep(2);
  // Neither itself nor child offered
  await app.assertNotVisible('xpath=//select[@id="underGroup"]/option[normalize-space()="QA_CCG_053" or normalize-space()="QA_CCG_053a"]');
  await app.screenshot('TC_CMAS_053');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Put back
    await app.setSetting('Cost Centre Management = No');
  });
});
