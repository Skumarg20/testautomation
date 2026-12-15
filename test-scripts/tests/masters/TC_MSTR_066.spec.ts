// TC_MSTR_066: Ledger name duplicate when "Ledger Name Duplicate allowed ?" = No
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md GL-06 (KB careportal_enriched_v5.csv#3b37ea40, #c4c32709)
//   - Group: Non-party ledger (expense, income, bank, tax)
// Expected:
//   - Alert "Ledger Name Already Exist"
// Destructive: yes
// spec-hash: 5cc7eb39842bd297
import { test, expect } from '../../lib/fixtures';

test('Ledger name duplicate when "Ledger Name Duplicate allowed ?" = No → in QA Billing General → set Ledger Name Duplicate allowed? = No → pick QA_Exp_Dup_066_ → save → Alert "Ledger Name Already Exist"', { tag: ['@TC_MSTR_066', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_066', createsData: true });
  await app.useCompany('QA Billing General');
  await app.setSetting('Ledger Name Duplicate allowed? = No');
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
  await app.fill('#txtlegername', 'QA_Exp_Dup_066_{now}');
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
  await app.sleep(1.5);
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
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
  await app.fill('#txtlegername', 'QA_Exp_Dup_066_{now}');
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
  await app.sleep(1.5);
  // Save the duplicate
  await app.press('F10');
  await app.sleep(2);
  await app.waitText('Already Exist');
  await app.screenshot('TC_MSTR_066_same');
  // Close without saving
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
  // Discard? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  await app.fill('#txtlegername', 'QA_EXP_DUP_066_{now}');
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
  await app.sleep(1.5);
  // Upper-case duplicate
  await app.press('F10');
  await app.sleep(2);
  await app.waitText('Already Exist');
  await app.assertNoText('Record Saved Successfully');
  await app.screenshot('TC_MSTR_066');
  // Close without saving
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
  // Discard? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Search QA_Exp_Dup_066
  await app.fill('input[placeholder="Search here.."]', 'QA_Exp_Dup_066');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Dup_066_{now}"]]');
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_EXP_DUP_066_{now}"]]');
  await app.cleanup(async () => {
    // Search QA_Exp_Dup_066_{now}
    await app.fill('input[placeholder="Search here.."]', 'QA_Exp_Dup_066_{now}');
    await app.sleep(3);
    // Delete QA_Exp_Dup_066_{now} (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Dup_066_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
