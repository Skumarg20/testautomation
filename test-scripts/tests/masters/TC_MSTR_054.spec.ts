// TC_MSTR_054: Delete a user group with no ledgers
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, unverified, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-11 (KB #478035fd; CODE DELETE AccountGroup/Delete -> usp_AccountGroupMasterDelete (codekb:MargBooks:api#004a478f))
//   - Group: Account group
// Expected:
//   - Group removed from the list. Confirmation text UNVERIFIED
// Destructive: yes
// spec-hash: 7e71b57fa9aacfee
import { test, expect } from '../../lib/fixtures';

test('Delete a user group with no ledgers → in QA Billing General → pick QA_Grp_C_054_ → save → Group removed from the list. Confirmation text UNVERIFIED', { tag: ['@TC_MSTR_054', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_054', createsData: true });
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
  // Group Name
  await app.fill('xpath=//input[@formcontrolname="name" or @id="name" or @id="txtGroupName"]', 'QA_Grp_C_054_{now}');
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
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Search QA_Grp_C_054_{now}
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'QA_Grp_C_054_{now}');
  await app.sleep(2);
  // Delete on the row
  await app.click('xpath=(//*[normalize-space()="QA_Grp_C_054_{now}"]/ancestor::*[@role="row" or self::tr][1]//button[starts-with(@id,"Griddeletetbtn") or contains(@title,"Delete")])[1]');
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Record Deleted Successfully');
  await app.sleep(2);
  // Search QA_Grp_C_054_{now}
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'QA_Grp_C_054_{now}');
  await app.sleep(2);
  // Group gone
  await app.assertNoText('QA_Grp_C_054_{now}');
  await app.screenshot('TC_MSTR_054');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
