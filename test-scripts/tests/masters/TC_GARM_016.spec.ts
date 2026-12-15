// TC_GARM_016: Duplicate parameter name in the same group is flagged while typing and keeps focus
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:garment, masters, negative, validation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: group being created already has parameter 'Size'
//   - Manual steps: type ' Size ' (with spaces) in Parameter Name
//   - KB: parameterinventoryconfig.components.ts:973-986 realTimeDuplicateNameCheck (compares trimmed names, sets isDuplicate error, refocuses paramname); PWI_Phase1_v1.5.docx#2.2 note c 'Duplicate Parameter Name cannot be saved'
// Expected:
//   - Parameter Name is marked invalid (duplicate) and keeps focus; 'Save Parameter' does not add a second Size row
// Destructive: yes
// spec-hash: bcf74ce97d28790a
import { test, expect } from '../../lib/fixtures';

test('Duplicate parameter name in the same group is flagged while typing and keeps fo… → in QA Garment → pick QA_TmpDup_016 → save → Parameter Name is marked invalid (duplicate) and keeps focus; \'Save P…', { tag: ['@TC_GARM_016', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_016', createsData: true });
  await app.useCompany('QA Garment');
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
  await app.fill('#txtGroupname', 'QA_TmpDup_016');
  // Parameter Wise
  await app.click('xpath=//label[@for="txtisParameter"] | //input[@id="txtisParameter"]');
  await app.sleep(1);
  // Parameter Name Size
  await app.fill('#txtparamname', 'Size');
  // Input Method Manual
  await app.select('#parammethod', 'Manual');
  // Save Parameter
  await app.clickText('Save Parameter');
  await app.sleep(1.5);
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Size"]]');
  // ' Size ' with spaces
  await app.fill('#txtparamname', ' Size ');
  await app.press('Tab');
  await app.sleep(1);
  // Marked invalid / cursor stays
  await app.assertVisible('#txtparamname.ng-invalid, #txtparamname.is-invalid, #txtparamname:focus');
  await app.clickText('Save Parameter');
  await app.sleep(1.5);
  // Still one Size row
  await app.assertNotVisible('xpath=(//div[@role="row"][.//div[normalize-space()="Size"]])[2]');
  await app.screenshot('TC_GARM_016');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    // Discard? -> Yes (when asked)
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
