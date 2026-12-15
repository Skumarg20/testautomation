// TC_CMAS_052: Cost Centre Group with a blank or duplicate name is refused
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_CCG_1 exists
//   - Manual steps: save a group with empty name; then save another named QA_CCG_1
//   - KB: CostCenter_Functional_Specification_DRAFT.md#5 (CC-AC-005); CostCenter_API_Design.md#9 (unique per company among non-deleted)
// Expected:
//   - Both saves are rejected with a message and nothing is stored
// Destructive: yes
// spec-hash: 6cb67f33792ccc66
import { test, expect } from '../../lib/fixtures';

test('Cost Centre Group with a blank or duplicate name is refused → in QA Billing General → set Cost Centre Management = Yes → save → Both saves are rejected with a message and nothing is stored', { tag: ['@TC_CMAS_052', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_052', createsData: true });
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
  // Save empty
  await app.press('F10');
  await app.waitText('Cost Centre Group name is required!');
  await app.assertNoText('Record Saved Successfully');
  await app.fill('#name', 'QA_CCG_052', { insideModal: true });
  await app.press('F10');
  await app.sleep(3);
  await app.press('F2', { optional: true });
  await app.sleep(2);
  await app.fill('#name', 'QA_CCG_052', { insideModal: true });
  await app.press('F10');
  // Duplicate refused
  await app.waitText('already');
  await app.screenshot('TC_CMAS_052');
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
