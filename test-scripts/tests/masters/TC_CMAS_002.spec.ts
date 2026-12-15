// TC_CMAS_002: Account Group name longer than 40 characters is cut at 40
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, boundary, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Group -> Create -> type a 45 character name starting QA_ -> Under Group 'Indirect Expenses' -> Save
//   - KB: simple-masters-a.md#2-account-group (name maxLength 40)
// Expected:
//   - The field accepts at most 40 characters; the saved group name has 40 characters
// Destructive: yes
// spec-hash: dba8a504e440ee79
import { test, expect } from '../../lib/fixtures';

test('Account Group name longer than 40 characters is cut at 40 → in QA Billing General → save → The field accepts at most 40 characters; the saved group name has 40…', { tag: ['@TC_CMAS_002', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_002', createsData: true });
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
  // 45 characters
  await app.fill('xpath=//input[@formcontrolname="name" or @id="name" or @id="txtGroupName"]', 'QA_Long_Group_Name_ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  // Cut at 40
  await app.assertValue('xpath=//input[@formcontrolname="name" or @id="name" or @id="txtGroupName"]', 'QA_Long_Group_Name_ABCDEFGHIJKLMNOPQRSTU');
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
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  // Search QA_Long
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'QA_Long');
  await app.sleep(2);
  await app.assertText('QA_Long_Group_Name_ABCDEFGHIJKLMNOPQRSTU');
  await app.screenshot('TC_CMAS_002');
  await app.cleanup(async () => {
    // Search QA_Long
    await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'QA_Long');
    await app.sleep(2);
    // Delete on the row
    await app.click('xpath=(//*[normalize-space()="QA_Long_Group_Name_ABCDEFGHIJKLMNOPQRSTU"]/ancestor::*[@role="row" or self::tr][1]//button[starts-with(@id,"Griddeletetbtn") or contains(@title,"Delete")])[1]');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
