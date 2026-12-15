// TC_CMAS_005: Account Group list shows a tree with Expand/Collapse All and search
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, list, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Master > Accounts Master > Group -> use Collapse All, Expand All, type 'Sundry' in search
//   - KB: CostCenter_UI_Component_Mapping.md#2 (reference: Account Group list is an ag-Grid tree with Expand/Collapse All, search, export)
// Expected:
//   - Child groups fold under their parent with Collapse All and show again with Expand All; search narrows the tree to matching groups
// Destructive: yes
// spec-hash: fe30f089a13477e2
import { test, expect } from '../../lib/fixtures';

test('Account Group list shows a tree with Expand/Collapse All and search → in QA Billing General → Child groups fold under their parent with Collapse All and show again…', { tag: ['@TC_CMAS_005', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_005', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Group
  await app.fill('input[placeholder="Type to search"]', 'Group', { insideModal: true });
  await app.sleep(2);
  // Open Master / Accounts Master / Group
  await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Group"]', { insideModal: true });
  await app.waitText('Account Group List');
  await app.sleep(2);
  await app.clickText('Collapse All');
  await app.sleep(2);
  // Children folded
  await app.assertNoText('Sundry Debtors');
  await app.clickText('Expand All');
  await app.sleep(2);
  await app.assertText('Sundry Debtors');
  // Search Sundry
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'Sundry');
  await app.sleep(2);
  await app.assertText('Sundry Creditors');
  await app.assertText('Sundry Debtors');
  // Non-matching groups hidden
  await app.assertNoText('Indirect Expenses');
  // Clear search
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', '');
  await app.sleep(2);
  await app.assertText('Indirect Expenses');
  await app.screenshot('TC_CMAS_005');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
