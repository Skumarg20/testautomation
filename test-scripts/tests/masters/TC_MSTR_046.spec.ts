// TC_MSTR_046: Modify a group: Edit icon, change it, Update
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-03 (KB careportal_enriched_v5.csv#478035fd)
//   - Group: Account group
// Expected:
//   - "Record Updated Successfully"
// Destructive: yes
// spec-hash: 34e6e7510fa70931
import { test, expect } from '../../lib/fixtures';

test('Modify a group: Edit icon, change it, Update → in QA Billing General → open Group → pick QA_GrpA046_ → save → pick QA_GrpA046R_ → "Record Updated Successfully"', { tag: ['@TC_MSTR_046', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_046', createsData: true });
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
  await app.fill('#name', 'QA_GrpA046_{now}');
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
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_GrpA046_{now}');
  await app.sleep(3);
  // Select the group row
  await app.click('xpath=(//*[normalize-space()="QA_GrpA046_{now}"])[1]', { note: 'Select the group row' });
  // Edit/F3
  await app.press('F3');
  await app.waitText('Modify Account Group');
  await app.sleep(2);
  await app.assertValue('#name', 'QA_GrpA046_{now}');
  await app.click('#name');
  await app.press('Control+a');
  // New Group Name
  await app.fill('#name', 'QA_GrpA046R_{now}');
  // Update
  await app.click('xpath=//button[contains(normalize-space(.),"Update")]');
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'QA_GrpA046R_{now}');
  await app.sleep(3);
  // Listed under the new name
  await app.assertVisible('xpath=(//*[normalize-space()="QA_GrpA046R_{now}"])[1]');
  await app.fill('input[placeholder="Search here.."]', 'QA_GrpA046_{now}');
  await app.sleep(3);
  // Old name gone
  await app.assertNotVisible('xpath=//*[normalize-space()="QA_GrpA046_{now}"]');
  await app.screenshot('TC_MSTR_046');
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
