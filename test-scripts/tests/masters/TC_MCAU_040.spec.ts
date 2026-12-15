// TC_MCAU_040: Multi Group: Group Name is required
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:mobile, trade:computer, trade:automobile, masters, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Multi Group (+) -> leave Group Name blank -> add one parameter -> Save
//   - Open question: message text not in the KB. Re-check 2026-11-17: only code (API GET Group/GroupExist; add.group.component.ts checkDuplicateGroup sets isDuplicate); no required-message text or docs source
//   - KB: parameterinventoryconfig form control Groupname (system-kb master.md part-10)
// Expected:
//   - Save is refused with a Group Name required message
// Destructive: yes
// spec-hash: df906692e7d64197
import { test, expect } from '../../lib/fixtures';

test('Multi Group: Group Name is required → in QA Mobile Trade → save → Save is refused with a Group Name required message', { tag: ['@TC_MCAU_040', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_040', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Multi Group
  await app.fill('input[placeholder="Type to search"]', 'Multi Group', { insideModal: true });
  await app.sleep(2);
  // Open Master / Inventory Master / Multi Group
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Multi Group"]', { insideModal: true });
  await app.waitText('Multi Group');
  await app.sleep(2);
  // Create ('+') a group
  await app.press('F2');
  await app.waitText('Group Master');
  await app.sleep(2);
  // Parameter Wise
  await app.click('xpath=//label[@for="txtisParameter"] | //input[@id="txtisParameter"]');
  await app.sleep(1);
  // Parameter Name Colour
  await app.fill('#txtparamname', 'Colour');
  // Input Method Manual
  await app.select('#parammethod', 'Manual');
  // Save Parameter
  await app.clickText('Save Parameter');
  await app.sleep(1.5);
  // Save with blank Group Name
  await app.press('F10');
  await app.sleep(2);
  await app.assertNoText('Record Saved Successfully');
  // Group Name marked / focused
  await app.assertVisible('#txtGroupname.ng-invalid, #txtGroupname.is-invalid, #txtGroupname:focus');
  await app.screenshot('TC_MCAU_040');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    // Discard? -> Yes (when asked)
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
