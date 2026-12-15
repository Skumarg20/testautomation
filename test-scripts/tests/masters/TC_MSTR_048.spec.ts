// TC_MSTR_048: Save a group without an Under Group
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-05 (KB #d96b054c; CODE usp_AccountGroupMasterUpdate takes @parentlinkid (codekb:MargBooks:schema#241b0cbc))
//   - Group: Account group
// Expected:
//   - Save refused. Wording UNVERIFIED
// Destructive: yes
// spec-hash: 647900052a5e73c1
import { test, expect } from '../../lib/fixtures';

test('Save a group without an Under Group → in QA Billing General → pick QA_Grp_NoParent048 → save → Save refused. Wording UNVERIFIED', { tag: ['@TC_MSTR_048', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_048', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Group
  await app.fill('input[placeholder="Type to search"]', 'Group', { insideModal: true });
  await app.sleep(2);
  // Open Master / Accounts Master / Group
  await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Group"]', { insideModal: true });
  await app.sleep(3);
  await app.waitText('Account Group List');
  await app.sleep(2);
  // Create
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // Group Name
  await app.fill('xpath=//input[@id="name" or @formcontrolname="name"]', 'QA_Grp_NoParent048');
  await app.click('#drpUnderGroup');
  await app.press('Control+a');
  // Under Group empty
  await app.press('Delete');
  // Save (F10)
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.sleep(3);
  await app.assertNoText('Record Saved Successfully');
  await app.assertText('Create Account Group');
  // Under Group invalid
  await app.assertVisible('xpath=//input[@id="drpUnderGroup"][contains(@class,"ng-invalid")]');
  await app.screenshot('TC_MSTR_048');
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Grp_NoParent048', { optional: true });
  await app.sleep(2);
  // No row
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_NoParent048"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
