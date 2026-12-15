// TC_CMAS_007: Ledger Name Duplicate allowed? = Yes lets a second ledger with the same name be saved
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, settings, positive, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Ledger Name Duplicate allowed? = Yes
//   - Data: ledger QA_Dup_Party under Sundry Debtors
//   - Manual steps: Ledger -> Create -> Ledger Name QA_Dup_Party, group Sundry Debtors -> Save
//   - KB: ledger-flow.md#i-business-rules (16: duplicate LedgerName blocks only when ledgerName == 'F'); backend-pattern-and-relationships.md#3 (Ledger duplicate bypass flag IsDuplicateAllowed)
// Expected:
//   - The second ledger is saved; the list shows two QA_Dup_Party rows
// Destructive: yes
// spec-hash: 7604e72ed32fa6a1
import { test, expect } from '../../lib/fixtures';

test('Ledger Name Duplicate allowed? = Yes lets a second ledger with the same name be… → in QA Billing General → The second ledger is saved; the list shows two QA_Dup_Party rows', { tag: ['@TC_CMAS_007', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_007', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Ledger Name Duplicate allowed? = Yes'] });
  // Precondition: Ledger Name Duplicate allowed? = Yes
  await app.ensureSetting('Ledger Name Duplicate allowed? = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Control Room (runner puts it back after the run)
  await app.setSetting('Ledger Name Duplicate allowed? = Yes');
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
  // Party name
  await app.fill('#txtlegername', 'QA_Dup_Party007');
  // Group Sundry Debtors (default)
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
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
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  // Party name
  await app.fill('#txtlegername', 'QA_Dup_Party007');
  // Group Sundry Debtors (default)
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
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
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Search QA_Dup_Party007
  await app.fill('input[placeholder="Search here.."]', 'QA_Dup_Party007');
  await app.sleep(3);
  // No duplicate-name warning
  await app.assertNoText('Ledger name');
  // Two QA_Dup_Party007 rows
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Dup_Party007"]])[2]');
  await app.screenshot('TC_CMAS_007');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    // Ledger list
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(3);
    // Search QA_Dup_Party007
    await app.fill('input[placeholder="Search here.."]', 'QA_Dup_Party007');
    await app.sleep(3);
    // Click the first QA_Dup_Party007 row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Dup_Party007"]])[1]');
    // Delete first QA_Dup_Party007
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Dup_Party007"]])[1]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // Click the second QA_Dup_Party007 row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Dup_Party007"]])[1]');
    // Delete second QA_Dup_Party007
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Dup_Party007"]])[1]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
    // Put the setting back
    await app.setSetting('Ledger Name Duplicate allowed? = No');
  });
});
