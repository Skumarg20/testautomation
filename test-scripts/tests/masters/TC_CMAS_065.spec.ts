// TC_CMAS_065: Packing Required? = No hides Packing on Create Item and in master grids
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Packing Required? = No, then Yes
//   - KB: control-room-registry.md part-2 (4 Packing Required?); item-and-pricing-masters.md#6-4 (Packing column hidden when CR 4 index 0 = F)
// Expected:
//   - No: Packing field and grid column hidden; Yes: shown
// Destructive: yes
// spec-hash: 8469f2b6730dffd9
import { test, expect } from '../../lib/fixtures';

test('Packing Required? = No hides Packing on Create Item and in master grids → in QA Billing General → set Packing Required? = No → No: Packing field and grid column hidden; Yes: shown', { tag: ['@TC_CMAS_065', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_065', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Packing Required? = No'] });
  // Precondition: Packing Required? = No
  await app.ensureSetting('Packing Required? = No', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Packing Required? = No');
  // Reviewer remark (14-Dec-2026): after a setting change the page must be refreshed before Create Item / the list show it
  await app.reload();
  await app.sleep(6);
  await app.assertSetting('Packing Required? = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // No: Packing field hidden
  await app.assertNotVisible('#txtPacking');
  await app.screenshot('TC_CMAS_065_no');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // No Packing column (11-Dec-2026: Item List headers carry no col-id; found by the header text "Packing", seen live)
  // Live 15-Dec-2026: the header cell holds more than its text (menu / filter icons), so the column is found by the
  // header's text element
  await app.assertNotVisible('xpath=//*[contains(@class,"ag-header-cell-text")][normalize-space()="Packing"]');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Packing Required? = Yes');
  // Reviewer remark (14-Dec-2026): after a setting change the page must be refreshed before Create Item / the list show it
  await app.reload();
  await app.sleep(6);
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Yes: Packing field shown
  await app.assertVisible('#txtPacking');
  await app.screenshot('TC_CMAS_065_yes');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Packing column shown
  await app.assertVisible('xpath=//*[contains(@class,"ag-header-cell-text")][normalize-space()="Packing"]');
});
