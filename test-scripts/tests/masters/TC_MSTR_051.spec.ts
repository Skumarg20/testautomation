// TC_MSTR_051: Create a group with the name of a predefined group (e.g. Sundry Debtors)
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-08 (CODE #58e75544 (no filter on predefined rows))
//   - Group: Account group
// Expected:
//   - Refused as a duplicate (AG-06 applies to predefined groups too)
// Destructive: yes
// spec-hash: e93eac94f11c612e
import { test, expect } from '../../lib/fixtures';

test('Create a group with the name of a predefined group (e.g. Sundry Debtors) → in QA Billing General → open Group → save → Refused as a duplicate (AG-06 applies to predefined groups too)', { tag: ['@TC_MSTR_051', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_051', createsData: true });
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
  await app.fill('#name', 'Sundry Debtors');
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
  await app.assertNoText('Record Saved Successfully');
  await app.screenshot('TC_MSTR_051');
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
