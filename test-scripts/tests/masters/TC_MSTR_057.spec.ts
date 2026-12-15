// TC_MSTR_057: Rename a group used by ledgers
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-14 (CODE usp_AccountGroupMasterUpdate updates by @linkid (#241b0cbc))
//   - Group: Account group
// Expected:
//   - Ledgers keep pointing to the group (link by id, not name). UNVERIFIED in UI
// Destructive: yes
// spec-hash: 1931af2989408f59
import { test, expect } from '../../lib/fixtures';

test('Rename a group used by ledgers → in QA Billing General → open Group → pick QA_GrpD057_ → save → pick QA_ExpD057_ → Ledgers keep pointing to the group (link by id, not name). UNVERIFIED…', { tag: ['@TC_MSTR_057', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_057', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // Group Name
  await app.fill('#name', 'QA_GrpD057_{now}');
  // Under Group
  await app.click('#drpUnderGroup');
  await app.press('I');
  await app.press('n');
  await app.press('d');
  await app.press('i');
  await app.press('r');
  await app.sleep(2.5);
  // Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(1.5);
  await app.assertValue('#drpUnderGroup', 'Indirect Expenses');
  // Save (F10)
  await app.press('F10');
  await app.sleep(2);
  await app.waitText('Record Saved Successfully');
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Create ledger
  await app.press('F2');
  await app.waitText('GST Verification');
  await app.sleep(3);
  // Ledger Name
  await app.fill('#txtlegername', 'QA_ExpD057_{now}');
  await app.click('#drpAccountGroup');
  await app.press('Control+A');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('G');
  await app.press('r');
  await app.press('p');
  await app.press('D');
  await app.press('0');
  await app.press('5');
  await app.press('7');
  await app.sleep(2.5);
  // QA_GrpD057_{now}
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="QA_GrpD057_{now}"]');
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'QA_GrpD057_{now}');
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_GrpD057_{now}');
  await app.sleep(3);
  // Select the group row
  await app.click('xpath=(//*[normalize-space()="QA_GrpD057_{now}"])[1]', { note: 'Select the group row' });
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Account Group');
  await app.sleep(2);
  await app.assertValue('#name', 'QA_GrpD057_{now}');
  await app.click('#name');
  await app.press('Control+a');
  await app.fill('#name', 'QA_GrpD057R_{now}');
  // Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_ExpD057_{now}');
  await app.sleep(3);
  // Select the ledger row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_ExpD057_{now}"]]', { note: 'Select the ledger row' });
  // Edit/F3 on that row
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_ExpD057_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('GST Applicable');
  await app.sleep(2);
  await app.assertValue('#txtlegername', 'QA_ExpD057_{now}');
  // Ledger follows the renamed group (linked by id)
  await app.assertValue('#drpAccountGroup', 'QA_GrpD057R_{now}');
  await app.screenshot('TC_MSTR_057');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
