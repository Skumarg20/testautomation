// TC_MCAU_019: Parameter Wise group allows at most 5 parameters (Brand / Model / Colour / Storage / RAM)
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:mobile, trade:computer, trade:automobile, trade:garment, masters, boundary, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Multi Group (+) -> Group Name 'Mobile Variants' -> Parameter Wise -> add Brand, Model, Colour, Storage, RAM -> try a 6th parameter 'Grade'
//   - KB: careportal:307766 ('maximum of 5 Parameters'); onedrive MB_Parameter_Final.docx#1 (red note 'You can use maximum 5 Parameter')
// Expected:
//   - The note 'You can use maximum 5 Parameter' is shown under the parameter row
//   - 5 parameters are accepted; the 6th is not added
// Destructive: yes
// spec-hash: ab1308496ffe4935
import { test, expect } from '../../lib/fixtures';

test('Parameter Wise group allows at most 5 parameters (Brand / Model / Colour / Stor… → in QA Mobile Trade → save → The note \'You can use maximum 5 Parameter\' is shown under the paramet…', { tag: ['@TC_MCAU_019', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_019', createsData: true });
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
  // Group Name (QA_ name instead of Mobile Variants)
  await app.fill('#txtGroupname', 'QA_MobVar_019');
  // Parameter Wise
  await app.click('xpath=//label[@for="txtisParameter"] | //input[@id="txtisParameter"]');
  await app.sleep(1);
  await app.assertText('You can use maximum 5 Parameter');
  // Parameter Name Brand
  await app.fill('#txtparamname', 'Brand');
  // Input Method Manual
  await app.select('#parammethod', 'Manual');
  // Save Parameter
  await app.clickText('Save Parameter');
  await app.sleep(1.5);
  // Parameter Name Model
  await app.fill('#txtparamname', 'Model');
  // Input Method Manual
  await app.select('#parammethod', 'Manual');
  // Save Parameter
  await app.clickText('Save Parameter');
  await app.sleep(1.5);
  // Parameter Name Colour
  await app.fill('#txtparamname', 'Colour');
  // Input Method Manual
  await app.select('#parammethod', 'Manual');
  // Save Parameter
  await app.clickText('Save Parameter');
  await app.sleep(1.5);
  // Parameter Name Storage
  await app.fill('#txtparamname', 'Storage');
  // Input Method Manual
  await app.select('#parammethod', 'Manual');
  // Save Parameter
  await app.clickText('Save Parameter');
  await app.sleep(1.5);
  // Parameter Name RAM
  await app.fill('#txtparamname', 'RAM');
  // Input Method Manual
  await app.select('#parammethod', 'Manual');
  // Save Parameter
  await app.clickText('Save Parameter');
  await app.sleep(1.5);
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Brand"]]');
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Model"]]');
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Colour"]]');
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Storage"]]');
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="RAM"]]');
  // Parameter Name Grade
  await app.fill('#txtparamname', 'Grade');
  // Input Method Manual
  await app.select('#parammethod', 'Manual');
  // Save Parameter
  await app.clickText('Save Parameter');
  await app.sleep(1.5);
  // 6th parameter not added
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="Grade"]]');
  await app.screenshot('TC_MCAU_019');
  // Save
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Saved as Parameter Wise
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_MobVar_019"]][.//div[normalize-space()="Parameter Wise"]]');
  await app.cleanup(async () => {
    // Clean-up
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_MobVar_019"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
