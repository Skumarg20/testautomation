// TC_MSTR_052: Delete a predefined group
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md AG-09 (KB careportal_enriched_v5.csv#478035fd)
//   - Group: Account group
// Expected:
//   - Refused: "Predefined Account Groups cannot be deleted"
// Destructive: yes
// spec-hash: 77dc24cd3ed4b6da
import { test, expect } from '../../lib/fixtures';

test('Delete a predefined group → in QA Billing General → Refused: "Predefined Account Groups cannot be deleted"', { tag: ['@TC_MSTR_052', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_052', createsData: false });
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
  // Search Suspense Accounts
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'Suspense Accounts');
  await app.sleep(2);
  // Delete on the row
  await app.click('xpath=(//*[normalize-space()="Suspense Accounts"]/ancestor::*[@role="row" or self::tr][1]//button[starts-with(@id,"Griddeletetbtn") or contains(@title,"Delete")])[1]');
  await app.sleep(2);
  await app.waitText('Pre-Defined Account Group Can\'t Be Deleted!');
  // No confirmation
  await app.assertNoText('Are you sure you want to delete the selected Record?');
  // Still listed
  await app.assertText('Suspense Accounts');
  await app.screenshot('TC_MSTR_052');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
