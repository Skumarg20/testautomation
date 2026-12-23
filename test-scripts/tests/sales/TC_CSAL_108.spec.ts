// TC_CSAL_108: Sale Return Challan menu follows Control Room 'Sale Return Challan'
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, sale-return, passed
// Preconditions:
//   - Settings: Control Room > Sale Return Challan = Yes / No
//   - KB: careportal:296692
//   - Settings: Control Room > Sale Return Challan (No as found; the steps set Yes then put No back)
// Expected:
//   - Yes: Sale > Return Challan is available; No: hidden
// Destructive: yes
// spec-hash: 5c1b84d5e8ed705d
import { test, expect } from '../../lib/fixtures';

test('Sale Return Challan menu follows Control Room \'Sale Return Challan\' → in QA Computer Hardware → set Sale Return Challan = No → Yes: Sale > Return Challan is available; No: hidden', { tag: ['@TC_CSAL_108', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_108', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Sale Return Challan = Yes / No'] });
  // Precondition: Sale Return Challan = Yes / No
  await app.ensureSetting('Sale Return Challan = Yes / No', { optionalEnv: true });
  // Default No
  await app.setSetting('Sale Return Challan = No');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(4);
  // Side menu: Purchase (folds Sale)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale menu is open
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Bill"]');
  // No: Sale > Return Challan is hidden
  await app.assertNotVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Return Challan"]');
  await app.setSetting('Sale Return Challan = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(4);
  // Side menu: Purchase (folds Sale)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale menu is open
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Bill"]');
  // Yes: Sale > Return Challan is shown
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Return Challan"]');
  await app.screenshot('TC_CSAL_108');
  await app.press('Alt+H');
  await app.sleep(3);
  // Put the setting back
  await app.setSetting('Sale Return Challan = No');
});
