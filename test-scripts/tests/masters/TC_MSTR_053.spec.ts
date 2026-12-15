// TC_MSTR_053: Delete a group that a ledger uses
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-10 (KB careportal_enriched_v5.csv#478035fd; CODE AccountGroupDal.Delete reads dbo.LedgerMaster (codekb:MargBooks:api#4dadb5bb))
//   - Group: Account group
// Expected:
//   - Refused: a group selected in a ledger cannot be deleted
// Destructive: yes
// spec-hash: 4f4932de3fdd721d
import { test, expect } from '../../lib/fixtures';

test('Delete a group that a ledger uses → in QA Billing General → pick QA_Grp_B053 → save → pick QA_Exp_B053 → Refused: a group selected in a ledger cannot be deleted', { tag: ['@TC_MSTR_053', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_053', createsData: true });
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
  await app.fill('xpath=//input[@id="name" or @formcontrolname="name"]', 'QA_Grp_B053');
  await app.click('#drpUnderGroup');
  await app.fill('#drpUnderGroup', 'Indirect');
  await app.sleep(2);
  // Under Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(1);
  // Save (F10)
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.fill('#txtlegername', 'QA_Exp_B053');
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', 'QA_Grp_B053');
  await app.sleep(2);
  // Group QA_Grp_B053
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="QA_Grp_B053"]');
  await app.sleep(1);
  await app.assertValue('#drpAccountGroup', 'QA_Grp_B053');
  // F10 Save
  await app.click('#btn-Save');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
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
  await app.fill('input[placeholder="Search here.."]', 'QA_Grp_B053');
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_B053"]]');
  // Delete group
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_B053"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Ledger Available!');
  await app.sleep(2);
  // Group still listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_B053"]]');
  await app.screenshot('TC_MSTR_053');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    // Ledger list
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(3);
    // Search QA_Exp_B053
    await app.fill('input[placeholder="Search here.."]', 'QA_Exp_B053');
    await app.sleep(3);
    // Click the QA_Exp_B053 row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_B053"]]');
    // Delete QA_Exp_B053
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_B053"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // QA_Exp_B053 gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_B053"]]');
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
    await app.fill('input[placeholder="Search here.."]', 'QA_Grp_B053');
    await app.sleep(2);
    // Click the QA_Grp_B053 row
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_B053"]]');
    // Delete QA_Grp_B053
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_B053"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
  });
});
