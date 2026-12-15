// TC_MSTR_063: Modify a non-party ledger (change GST Applicable or the account group), Update
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md GL-03 (KB careportal_enriched_v5.csv#980bd762 (change account group via Modify Ledger))
//   - Group: Non-party ledger (expense, income, bank, tax)
//   - Data: QA_Exp_Ledger (Indirect Expenses, GST Not Applicable) created once for this case
// Expected:
//   - "Record Updated Successfully"; the change shows on reopen
// spec-hash: 3a136aeef5280e45
import { test, expect } from '../../lib/fixtures';

test('Modify a non-party ledger (change GST Applicable or the account group), Update → in QA GST Chemist → pick QA_Exp_Ledger → "Record Updated Successfully"; the change shows on reopen', { tag: ['@TC_MSTR_063', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_063', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  // Search QA_Exp_Ledger (QA expense ledger, Indirect Expenses, GST Not Applicable)
  await app.fill('input[placeholder="Search here.."]', 'QA_Exp_Ledger');
  await app.sleep(3);
  // Click the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Ledger"]]');
  // Edit (modify) on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Ledger"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('GST Applicable');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Exp_Ledger');
  // Account Group
  await app.click('#drpAccountGroup');
  await app.press('Control+a');
  // Type Direct Exp
  await app.press('D');
  await app.press('i');
  await app.press('r');
  await app.press('e');
  await app.press('c');
  await app.press('t');
  await app.press(' ');
  await app.press('E');
  await app.press('x');
  await app.press('p');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#drpAccountGroup', 'Direct Expenses');
  // F10 Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  // Message: Record Updated Successfully.
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.screenshot('TC_MSTR_063');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  // Search QA_Exp_Ledger (QA expense ledger, Indirect Expenses, GST Not Applicable)
  await app.fill('input[placeholder="Search here.."]', 'QA_Exp_Ledger');
  await app.sleep(3);
  // Click the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Ledger"]]');
  // Edit (modify) on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Exp_Ledger"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('GST Applicable');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_Exp_Ledger');
  // Reopened: the new group is kept
  await app.assertValue('#drpAccountGroup', 'Direct Expenses');
  await app.cleanup(async () => {
    // Account Group
    await app.click('#drpAccountGroup');
    await app.press('Control+a');
    // Type Indirect Exp
    await app.press('I');
    await app.press('n');
    await app.press('d');
    await app.press('i');
    await app.press('r');
    await app.press('e');
    await app.press('c');
    await app.press('t');
    await app.press(' ');
    await app.press('E');
    await app.press('x');
    await app.press('p');
    await app.sleep(2);
    await app.press('Enter');
    await app.sleep(1);
    await app.assertValue('#drpAccountGroup', 'Indirect Expenses');
    // F10 Update
    await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
    // Message: Record Updated Successfully.
    await app.waitText('Record Updated Successfully');
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
