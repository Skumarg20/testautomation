// TC_CMAS_003: A predefined account group cannot be edited
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Group list -> select predefined 'Sundry Debtors' -> Edit -> change the name -> Update
//   - KB: margerpdal/AccountGroup.cs:309 CanEditAccountGroup (rows with complinkid = 0 are predefined); backend-pattern-and-relationships.md#3-1-soft-delete
//   - Open question: exact refusal text is not in the KB
// Expected:
//   - The update is refused and the predefined group keeps its name
// Destructive: yes
// spec-hash: 22ebd788036799e8
import { test, expect } from '../../lib/fixtures';

test('A predefined account group cannot be edited → in QA Billing General → open Group → save → The update is refused and the predefined group keeps its name', { tag: ['@TC_CMAS_003', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_003', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'Sundry Debtors');
  await app.sleep(3);
  // Select the predefined row
  await app.click('xpath=(//*[normalize-space()="Sundry Debtors"])[1]', { note: 'Select the predefined row' });
  // Edit/F3
  await app.press('F3');
  await app.sleep(3);
  await app.screenshot('TC_CMAS_003_edit');
  // Try to rename (only if the form opened)
  await app.fill('#name', 'Sundry Debtors QA', { optional: true });
  // Update
  await app.press('F10', { optional: true });
  await app.sleep(3);
  // Exact message shown
  await app.screenshot('TC_CMAS_003_msg');
  // Change refused
  await app.assertNoText('Record Updated Successfully');
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Master > Accounts Master > Group
  await app.openScreen('group');
  await app.waitText('Account Group List');
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'Sundry Debtors');
  await app.sleep(3);
  // Original name kept
  await app.assertVisible('xpath=(//*[normalize-space()="Sundry Debtors"])[1]');
  // No renamed group
  await app.assertNotVisible('xpath=//*[normalize-space()="Sundry Debtors QA"]');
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
