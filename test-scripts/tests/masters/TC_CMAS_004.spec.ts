// TC_CMAS_004: Account Group duplicate check on the server ignores letter case only as SQL collation allows
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: user group QA_Grp_A exists
//   - Manual steps: create a second group 'qa_grp_a' through the screen
//   - KB: add.accountgroup.component.ts:153 (client compares lower-case trimmed names); AccountGroup.cs:292 IsAccountGroupNameExists (name = @name, same company); simple-masters-a.md#1 (AlertMsg.InValidACName 'Account group name already exists !')
//   - Answered from KB: fixed message AlertMsg.InValidACName = 'Account group name already exists !' (simple-masters-a.md#1).
// Expected:
//   - Save refused with 'Account group name already exists !'; only one QA_Grp_A exists
// Destructive: yes
// spec-hash: 3ccbee1fd91a7532
import { test, expect } from '../../lib/fixtures';

test('Account Group duplicate check on the server ignores letter case only as SQL col… → in QA Billing General → save → Save refused with \'Account group name already exists !\'; only one QA_…', { tag: ['@TC_CMAS_004', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_004', createsData: true });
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
  await app.fill('xpath=//input[@formcontrolname="name" or @id="name" or @id="txtGroupName"]', 'QA_Grp_A_004');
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
  await app.press('F10');
  await app.sleep(3);
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Create
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  await app.fill('xpath=//input[@formcontrolname="name" or @id="name" or @id="txtGroupName"]', 'qa_grp_a_004');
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
  await app.press('F10');
  await app.waitText('Account group name already exists');
  await app.assertNoText('Record Saved Successfully');
  await app.screenshot('TC_CMAS_004');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Search QA_Grp_A_004
    await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'QA_Grp_A_004');
    await app.sleep(2);
    // Delete on the row
    await app.click('xpath=(//*[normalize-space()="QA_Grp_A_004"]/ancestor::*[@role="row" or self::tr][1]//button[starts-with(@id,"Griddeletetbtn") or contains(@title,"Delete")])[1]');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
