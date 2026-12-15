// TC_MSTR_056: Group name: long, special characters (& / ( ) .), leading/trailing spaces
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, boundary, unverified, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-13 (UNVERIFIED)
//   - Group: Account group
// Expected:
//   - UNVERIFIED limits; predefined names already contain & / ( ) . - so these characters must be accepted
// Destructive: yes
// spec-hash: df2920d1f1e4bb21
import { test, expect } from '../../lib/fixtures';

test('Group name: long, special characters (& / ( ) .), leading/trailing spaces → in QA Billing General → pick QA_Grp_056 → save → UNVERIFIED limits; predefined names already contain & / ( ) . - so th…', { tag: ['@TC_MSTR_056', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_056', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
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
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // Group Name (id 'name' from backend/knowledge/accounts.yaml)
  await app.fill('#name', 'QA_Grp_056 & Co. (A/B) - Test');
  await app.click('#drpUnderGroup');
  await app.press('Control+a');
  await app.press('I');
  await app.press('n');
  await app.press('d');
  await app.press('i');
  await app.press('r');
  await app.sleep(2.5);
  // Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(1.5);
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")][not(ancestor::ngb-modal-window)]');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Special characters stored
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_056 & Co. (A/B) - Test"]]');
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // 100-character name
  await app.fill('#name', 'QA_Grp_Long_056_XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX');
  // Field keeps 40 characters (maxLength 40 in knowledge)
  await app.assertValue('#name', 'QA_Grp_Long_056_XXXXXXXXXXXXXXXXXXXXXXXX');
  await app.screenshot('TC_MSTR_056_long');
  // Close without saving
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
  // Discard? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // Group Name (id 'name' from backend/knowledge/accounts.yaml)
  await app.fill('#name', '  QA_Grp_Space_056  ');
  await app.click('#drpUnderGroup');
  await app.press('Control+a');
  await app.press('I');
  await app.press('n');
  await app.press('d');
  await app.press('i');
  await app.press('r');
  await app.sleep(2.5);
  // Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(1.5);
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")][not(ancestor::ngb-modal-window)]');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // Group Name (id 'name' from backend/knowledge/accounts.yaml)
  await app.fill('#name', 'QA_Grp_Space_056');
  await app.click('#drpUnderGroup');
  await app.press('Control+a');
  await app.press('I');
  await app.press('n');
  await app.press('d');
  await app.press('i');
  await app.press('r');
  await app.sleep(2.5);
  // Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(1.5);
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")][not(ancestor::ngb-modal-window)]');
  // Trimmed duplicate refused: 'Account Group Name Already Exists !'
  await app.waitText('Already Exists');
  await app.screenshot('TC_MSTR_056');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    // Discard? -> Yes (when asked)
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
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
    // Search QA_Grp_056 & Co. (A/B) - Test
    await app.fill('input[placeholder="Search here.."]', 'QA_Grp_056 & Co. (A/B) - Test', { optional: true });
    await app.sleep(2);
    // Delete QA_Grp_056 & Co. (A/B) - Test (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_056 & Co. (A/B) - Test"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Search QA_Grp_Space_056
    await app.fill('input[placeholder="Search here.."]', 'QA_Grp_Space_056', { optional: true });
    await app.sleep(2);
    // Delete QA_Grp_Space_056 (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_Space_056"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
