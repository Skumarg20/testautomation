// TC_MSTR_049: Create a group whose name already exists in the company
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-06 (CODE margbookscoreapi:margerpdal/AccountGroup.cs:292-299 IsAccountGroupNameExists (codekb:MargBooks:code#58e75544))
//   - Group: Account group
// Expected:
//   - Refused. The data layer counts rows with the same name in the same company that are not deleted
// Destructive: yes
// spec-hash: 6a7aa47c088dbe3b
import { test, expect } from '../../lib/fixtures';

test('Create a group whose name already exists in the company → in QA Billing General → open Group → pick QA_Grp_049_ → save → Refused. The data layer counts rows with the same name in the same co…', { tag: ['@TC_MSTR_049', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_049', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // Group Name
  await app.fill('#name', 'QA_Grp_049_{now}');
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
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // Group Name
  await app.fill('#name', 'QA_Grp_049_{now}');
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
  await app.waitText('Account Group Name Already Exists');
  await app.screenshot('TC_MSTR_049');
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Grp_049_{now}');
  await app.sleep(3);
  await app.assertVisible('xpath=(//*[normalize-space()="QA_Grp_049_{now}"])[1]');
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
  });
});
