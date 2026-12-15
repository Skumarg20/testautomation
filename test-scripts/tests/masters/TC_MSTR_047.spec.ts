// TC_MSTR_047: Save a group without a name
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-04 (KB #d96b054c (field list); wording UNVERIFIED)
//   - Group: Account group
// Expected:
//   - Save refused (name is mandatory). Wording UNVERIFIED
// Destructive: yes
// spec-hash: ea861a4a5b7847f1
import { test, expect } from '../../lib/fixtures';

test('Save a group without a name → in QA Billing General → save → Save refused (name is mandatory). Wording UNVERIFIED', { tag: ['@TC_MSTR_047', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_047', createsData: true });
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
  await app.click('#drpUnderGroup');
  await app.fill('#drpUnderGroup', 'Indirect');
  await app.sleep(2);
  // Under Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(1);
  // Save (F10)
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.sleep(3);
  await app.assertNoText('Record Saved Successfully');
  // Form stays open
  await app.assertText('Create Account Group');
  // Group Name invalid
  await app.assertVisible('xpath=//input[@id="name" or @formcontrolname="name"][contains(@class,"ng-invalid")]');
  await app.screenshot('TC_MSTR_047');
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
