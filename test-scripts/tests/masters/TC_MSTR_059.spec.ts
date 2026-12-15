// TC_MSTR_059: A group created in company A is absent in company B
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-16 (CODE #58e75544, #bc143a20)
//   - Group: Account group
// Expected:
//   - All group SQL filters by complinkid; UNVERIFIED live
// Destructive: yes
// spec-hash: 391e7a22605c2375
import { test, expect } from '../../lib/fixtures';

test('A group created in company A is absent in company B → in QA GST Billing General → open Group → pick QA_Grp_059_ → save → in QA GST Grocery → All group SQL filters by complinkid; UNVERIFIED live', { tag: ['@TC_MSTR_059', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_059', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  await app.fill('#name', 'QA_Grp_059_{now}');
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
  // Company A saved
  await app.waitText('Record Saved Successfully');
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Search
  await app.fill('input[placeholder="Search here.."]', 'QA_Grp_059_{now}');
  await app.sleep(3);
  await app.assertVisible('xpath=//*[normalize-space()="QA_Grp_059_{now}"]');
  // Switch to company B
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'QA_Grp_059_{now}');
  await app.sleep(3);
  // Company B: no such group
  await app.assertNotVisible('xpath=//*[normalize-space()="QA_Grp_059_{now}"]');
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Account Group');
  await app.sleep(2);
  // Group Name
  await app.fill('#name', 'QA_Grp_059_{now}');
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
  // B accepts the same name
  await app.waitText('Record Saved Successfully');
  await app.assertNoText('Account Group Name Already Exists');
  await app.screenshot('TC_MSTR_059');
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
