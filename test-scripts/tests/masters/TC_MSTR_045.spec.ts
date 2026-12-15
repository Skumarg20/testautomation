// TC_MSTR_045: Create a group: Group Name, Under Group (a parent such as Bank Accounts or Indirect Expenses), Prohibited = No, Save
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-02 (KB careportal_enriched_v5.csv#d96b054c)
//   - Group: Account group
// Expected:
//   - "Record Saved Successfully"; the new group is listed under its parent
// Destructive: yes
// spec-hash: 45faa8e983582ae8
import { test, expect } from '../../lib/fixtures';

test('Create a group: Group Name, Under Group (a parent such as Bank Accounts or Indi… → in QA Billing General → open Group → save → "Record Saved Successfully"; the new group is listed under its parent', { tag: ['@TC_MSTR_045', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_045', createsData: true });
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
  await app.fill('#name', 'QA_Grp_045_{now}');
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
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Grp_045_{now}');
  await app.sleep(3);
  await app.assertVisible('xpath=//*[normalize-space()="QA_Grp_045_{now}"]');
  // Parent shown
  await app.assertVisible('xpath=//*[normalize-space()="Indirect Expenses"]');
  await app.screenshot('TC_MSTR_045');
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
