// TC_MCAU_023: Duplicate parameter name in the same group is flagged while typing
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:mobile, trade:computer, trade:automobile, masters, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Multi Group (+) -> Parameter Wise -> add 'Colour' -> type 'Colour' again as a new Parameter Name
//   - Open question: exact message text not in the KB. Re-check 2026-11-17: only code (realTimeDuplicateNameCheck sets form error isDuplicate on paramname and refocuses it); no docs source and no message text
//   - KB: parameterinventoryconfig.components.ts:973-986 realTimeDuplicateNameCheck (gridData.find on trimmed ParameterName), bound to (keyup)
// Expected:
//   - A duplicate-name warning appears and the second 'Colour' row is not added
// Destructive: yes
// spec-hash: 4781817eab15a8e5
import { test, expect } from '../../lib/fixtures';

test('Duplicate parameter name in the same group is flagged while typing → in QA Mobile Trade → pick QA_TmpDup_023 → save → A duplicate-name warning appears and the second \'Colour\' row is not a…', { tag: ['@TC_MCAU_023', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_023', createsData: true });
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
  // Group Name
  await app.fill('#txtGroupname', 'QA_TmpDup_023');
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
  // Colour row added
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Colour"]]');
  // Type Colour again
  await app.fill('#txtparamname', 'Colour');
  await app.sleep(1);
  // Duplicate flagged / focus stays on Parameter Name
  await app.assertVisible('#txtparamname.ng-invalid, #txtparamname.is-invalid, #txtparamname:focus');
  await app.clickText('Save Parameter');
  await app.sleep(1.5);
  // No second Colour row
  await app.assertNotVisible('xpath=(//div[@role="row"][.//div[normalize-space()="Colour"]])[2]');
  await app.screenshot('TC_MCAU_023');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    // Discard? -> Yes (when asked)
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
