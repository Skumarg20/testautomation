// TC_GARM_012: Multi Group window opens with Group Name, Parameter Wise / Serial No. Wise and parameter grid
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:garment, masters, ui, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Master > Inventory Master > Multi Group (+)
//   - KB: system-kb master.md item-17 part-10 (title Group Master; fields Group Name, Parameter Wise, Serial No. Wise, Parameter Name, Input Method, Predefined Value, Link barcode with this Parameter; grid S.NO, Parameter Name, Input Method, Barcode Linked, Predefined Value, Action); onedrive MB_Parameter_Final.docx#1
// Expected:
//   - Group Master window with the listed fields; note 'You can use maximum 5 Parameter' shown under the Parameter Wise inputs
// Destructive: yes
// spec-hash: a72b48cdc098f0b1
import { test, expect } from '../../lib/fixtures';

test('Multi Group window opens with Group Name, Parameter Wise / Serial No. Wise and… → in QA Garment → Group Master window with the listed fields; note \'You can use maximum…', { tag: ['@TC_GARM_012', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_012', createsData: false });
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
  await app.assertVisible('#txtGroupname');
  await app.assertText('Parameter Wise');
  await app.assertText('Serial No. Wise');
  // Parameter Wise
  await app.click('xpath=//label[@for="txtisParameter"] | //input[@id="txtisParameter"]');
  await app.sleep(1);
  // Parameter Name
  await app.assertVisible('#txtparamname');
  // Input Method
  await app.assertVisible('#parammethod');
  await app.assertText('Predefined Value');
  await app.assertText('Link barcode with this Parameter');
  await app.assertText('Save Parameter');
  // Red note
  await app.assertText('You can use maximum 5 Parameter');
  await app.assertText('Parameter Name');
  await app.assertText('Input Method');
  await app.assertText('Barcode Linked');
  // Grid column S.NO
  await app.assertText('S.NO');
  await app.screenshot('TC_GARM_012');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    // Discard? -> Yes (when asked)
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
