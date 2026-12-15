// TC_MSTR_060: Jira "Account Group Fixed ID duplicate issue"
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-17 (KB jira_vectordb.csv#5cf8b56c)
//   - Group: Account group
// Expected:
//   - Duplicate fixed ids on groups have occurred; a regression check after group create is advisable
// Destructive: yes
// spec-hash: 6c1002ecc7519bbb
import { test, expect } from '../../lib/fixtures';

test('Jira "Account Group Fixed ID duplicate issue" → in QA Billing General → pick QA_Grp_Fix1_060 → save → pick QA_Grp_Fix2_060 → Duplicate fixed ids on groups have occurred; a regression check after…', { tag: ['@TC_MSTR_060', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_060', createsData: true });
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
  await app.fill('#name', 'QA_Grp_Fix1_060');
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
  await app.fill('#name', 'QA_Grp_Fix2_060');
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
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_Fix1_060"]]');
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_Fix2_060"]]');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('GST Verification');
  await app.sleep(3);
  await app.click('#drpAccountGroup');
  await app.press('Control+a');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('G');
  await app.press('r');
  await app.press('p');
  await app.press('_');
  await app.press('F');
  await app.press('i');
  await app.press('x');
  await app.sleep(2.5);
  await app.assertVisible('xpath=(//*[@role="listbox"]//*[@role="option"][normalize-space()="QA_Grp_Fix1_060"])[1]');
  // Listed once
  await app.assertNotVisible('xpath=(//*[@role="listbox"]//*[@role="option"][normalize-space()="QA_Grp_Fix1_060"])[2]');
  await app.assertVisible('xpath=(//*[@role="listbox"]//*[@role="option"][normalize-space()="QA_Grp_Fix2_060"])[1]');
  await app.assertNotVisible('xpath=(//*[@role="listbox"]//*[@role="option"][normalize-space()="QA_Grp_Fix2_060"])[2]');
  await app.screenshot('TC_MSTR_060');
  await app.press('Escape');
  await app.press('Escape');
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
    // Search QA_Grp_Fix1_060
    await app.fill('input[placeholder="Search here.."]', 'QA_Grp_Fix1_060', { optional: true });
    await app.sleep(2);
    // Delete QA_Grp_Fix1_060 (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_Fix1_060"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Search QA_Grp_Fix2_060
    await app.fill('input[placeholder="Search here.."]', 'QA_Grp_Fix2_060', { optional: true });
    await app.sleep(2);
    // Delete QA_Grp_Fix2_060 (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_Fix2_060"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
