// TC_GARM_021: Parameters staged with 'Save Parameter' are lost if the group window is closed without Save
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:garment, masters, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Multi Group (+) -> Group Name QA_Tmp -> add Size via Save Parameter -> close (Esc / x) without Save -> reopen Multi Group list
//   - KB: item-master-flow.md 20g (Save Parameter only pushes to parameterDataSave; the HTTP save is commented out; only Save/Update -> SaveGroupMaster -> POST group/SaveGroup persists)
// Expected:
//   - No group QA_Tmp and no Size parameter is saved
// Destructive: yes
// spec-hash: 0a9354bd5ce95970
import { test, expect } from '../../lib/fixtures';

test('Parameters staged with \'Save Parameter\' are lost if the group window is closed… → in QA Garment → pick QA_Tmp021 → save → No group QA_Tmp and no Size parameter is saved', { tag: ['@TC_GARM_021', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_021', createsData: true });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Multi Group
  await app.fill('input[placeholder="Type to search"]', 'Multi Group', { insideModal: true });
  await app.sleep(2);
  // Open Multi Group
  await app.click('xpath=//p[contains(normalize-space(),"Multi Group")]', { insideModal: true });
  await app.sleep(3);
  await app.waitText('Multi Group');
  // Create (+)
  await app.press('F2');
  await app.sleep(2);
  // Group Name
  await app.fill('#txtGroupname', 'QA_Tmp021');
  // Parameter Wise
  await app.click('#txtisParameter');
  await app.sleep(1);
  // Parameter Size
  await app.fill('#txtparamname', 'Size');
  // Input Method Manual
  await app.select('#parammethod', 'Manual', { optional: true });
  await app.clickText('Save Parameter');
  await app.sleep(2);
  // Parameter row staged in the grid
  await app.assertText('Size');
  // Close without Save
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', 'QA_Tmp021', { optional: true });
  await app.sleep(2);
  // QA_Tmp021 not saved
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Tmp021"]]');
  await app.screenshot('TC_GARM_021');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
