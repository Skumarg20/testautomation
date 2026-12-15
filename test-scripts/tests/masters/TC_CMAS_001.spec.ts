// TC_CMAS_001: Account Group whose name equals its Under Group is refused
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, negative, validation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Master > Accounts Master > Group -> Create -> Group Name = 'Sundry Debtors' style name equal to the chosen Under Group (e.g. Under Group 'Indirect Expenses', name 'Indirect Expenses') -> Save
//   - KB: add.accountgroup.component.ts:153-179 checkDuplicateGroupName; simple-masters-a.md#2-account-group
// Expected:
//   - The Group Name field shows 'Group name can not be same as Under Group Name', focus returns to the name, nothing is saved
// Destructive: yes
// spec-hash: bc1965214e202a5f
import { test, expect } from '../../lib/fixtures';

test('Account Group whose name equals its Under Group is refused → in QA Billing General → save → The Group Name field shows \'Group name can not be same as Under Group…', { tag: ['@TC_CMAS_001', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_001', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Group
  await app.fill('input[placeholder="Type to search"]', 'Group', { insideModal: true });
  await app.sleep(2);
  // Open Master / Accounts Master / Group
  await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Group"]', { insideModal: true });
  await app.waitText('Account Group List');
  await app.sleep(2);
  // Create
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // Under Group
  await app.click('#drpUnderGroup');
  await app.press('Control+a');
  await app.press('I');
  await app.press('n');
  await app.press('d');
  await app.press('i');
  await app.press('r');
  await app.press('e');
  await app.press('c');
  await app.press('t');
  await app.sleep(2);
  // Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(1);
  // Group Name = Under Group
  await app.fill('xpath=//input[@formcontrolname="name" or @id="name" or @id="txtGroupName"]', 'Indirect Expenses');
  await app.press('Tab');
  // Save
  await app.press('F10');
  await app.waitText('Group name can not be same as Under Group Name');
  await app.assertNoText('Record Saved Successfully');
  await app.screenshot('TC_CMAS_001');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
