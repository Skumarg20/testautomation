// TC_MSTR_061: Create a ledger under Indirect Expenses (or a user group under it): name + account group, Save
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md GL-01 (KB careportal_enriched_v5.csv#b8a0ae88, onedrive_processed_data.csv#f03d3903)
//   - Group: Non-party ledger (expense, income, bank, tax)
// Expected:
//   - Saved; Indirect Expenses ledgers are admin expenses such as office expenses
// Destructive: yes
// spec-hash: a0e518665a299a20
import { test, expect } from '../../lib/fixtures';

test('Create a ledger under Indirect Expenses (or a user group under it): name + acco… → in QA Billing General → save → Saved; Indirect Expenses ledgers are admin expenses such as office ex…', { tag: ['@TC_MSTR_061', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_061', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2');
  await app.waitText('GST Verification');
  await app.sleep(3);
  await app.fill('#txtlegername', 'QA_Exp_061_{now}');
  // Account Group
  await app.click('#drpAccountGroup');
  await app.press('Control+a');
  await app.press('I');
  await app.press('n');
  await app.press('d');
  await app.press('i');
  await app.press('r');
  await app.sleep(2.5);
  // Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'Indirect Expenses');
  await app.assertValue('#ddlGSTApplicability', 'Not Applicable');
  await app.assertVisible('#txtOpeningBalance');
  // no Mobile
  await app.assertNotVisible('#txtMobile');
  // no Station
  await app.assertNotVisible('#ddlstation');
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Search QA_Exp_061_{now}
  await app.fill('input[placeholder="Search here.."]', 'QA_Exp_061_{now}');
  await app.sleep(3);
  // Ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_061_{now}"]]');
  // Edit/F3 on the row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_061_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('GST Applicable');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Exp_061_{now}');
  await app.assertValue('#drpAccountGroup', 'Indirect Expenses');
  await app.screenshot('TC_MSTR_061');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Ledger list (Alt+L)
    await app.press('Alt+l', { optional: true });
    await app.waitText('Ledger Master', { optional: true });
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', 'QA_Exp_061_{now}', { optional: true });
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_061_{now}"]]', { optional: true });
    // Delete (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_061_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
