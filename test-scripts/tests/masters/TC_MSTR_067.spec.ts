// TC_MSTR_067: Move a ledger to another account group
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md GL-07 (KB careportal_enriched_v5.csv#980bd762)
//   - Group: Non-party ledger (expense, income, bank, tax)
// Expected:
//   - The ledger now belongs to the new group (Modify shows it)
// Destructive: yes
// spec-hash: 2915b3c847820572
import { test, expect } from '../../lib/fixtures';

test('Move a ledger to another account group → in QA Billing General → pick QA_Grp_F1_067 → save → pick QA_Grp_F2_067 → pick QA_Exp_Move_067 → The ledger now belongs to the new group (Modify shows it)', { tag: ['@TC_MSTR_067', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_067', createsData: true });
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
  await app.fill('#name', 'QA_Grp_F1_067');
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
  await app.fill('#name', 'QA_Grp_F2_067');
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
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Create ledger
  await app.press('F2');
  await app.waitText('GST Verification');
  await app.sleep(3);
  // Ledger Name
  await app.fill('#txtlegername', 'QA_Exp_Move_067');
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
  await app.press('1');
  await app.sleep(2.5);
  // QA_Grp_F1_067
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="QA_Grp_F1_067"]');
  await app.sleep(1.5);
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Search QA_Exp_Move_067
  await app.fill('input[placeholder="Search here.."]', 'QA_Exp_Move_067');
  await app.sleep(3);
  // Click the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Move_067"]]');
  // Edit (modify) on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Move_067"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  await app.assertValue('#drpAccountGroup', 'QA_Grp_F1_067');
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
  await app.press('2');
  await app.sleep(2.5);
  // QA_Grp_F2_067
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="QA_Grp_F2_067"]');
  await app.sleep(1.5);
  // F10 Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Search QA_Exp_Move_067
  await app.fill('input[placeholder="Search here.."]', 'QA_Exp_Move_067');
  await app.sleep(3);
  // Click the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Move_067"]]');
  // Edit (modify) on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Move_067"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(3);
  // Reopened: new group kept
  await app.assertValue('#drpAccountGroup', 'QA_Grp_F2_067');
  await app.screenshot('TC_MSTR_067');
  await app.press('Escape');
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
  // Search QA_Grp_F1_067
  await app.fill('input[placeholder="Search here.."]', 'QA_Grp_F1_067', { optional: true });
  await app.sleep(2);
  // Delete QA_Grp_F1_067 (clean-up)
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_F1_067"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.assertNoText('Ledger Available');
  // F1 deleted
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_F1_067"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    // Ledger list (Alt+L)
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(2);
    // Search QA_Exp_Move_067
    await app.fill('input[placeholder="Search here.."]', 'QA_Exp_Move_067');
    await app.sleep(3);
    // Delete QA_Exp_Move_067 (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Move_067"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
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
    // Search QA_Grp_F1_067
    await app.fill('input[placeholder="Search here.."]', 'QA_Grp_F1_067', { optional: true });
    await app.sleep(2);
    // Delete QA_Grp_F1_067 (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_F1_067"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Search QA_Grp_F2_067
    await app.fill('input[placeholder="Search here.."]', 'QA_Grp_F2_067', { optional: true });
    await app.sleep(2);
    // Delete QA_Grp_F2_067 (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Grp_F2_067"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
