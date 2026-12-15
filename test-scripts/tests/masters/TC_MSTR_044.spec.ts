// TC_MSTR_044: Open Master > Accounts Master > Group
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-01 (KB careportal_enriched_v5.csv#d96b054c, #478035fd)
//   - Group: Account group
// Expected:
//   - "Account Group List" window with a tree of groups, a Create button (F2) and a search box
// Destructive: yes
// spec-hash: 3434afc23205782d
import { test, expect } from '../../lib/fixtures';

test('Open Master > Accounts Master > Group → in QA Billing General → "Account Group List" window with a tree of groups, a Create button (F…', { tag: ['@TC_MSTR_044', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_044', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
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
  await app.assertText('Create/F2');
  await app.assertText('Collapse All');
  // Search box
  await app.assertVisible('input[placeholder*="Search"]');
  await app.assertText('Indirect Expenses');
  await app.assertText('Expenditure Account');
  // Edit/F3 on rows
  await app.assertVisible('xpath=(//button[starts-with(@id,"Grideditbtn")])[1]');
  // Delete on rows
  await app.assertVisible('xpath=(//button[starts-with(@id,"Griddeletetbtn")])[1]');
  await app.clickText('Collapse All', { exact: false });
  await app.sleep(2);
  await app.screenshot('TC_MSTR_044');
  await app.press('Escape');
});
