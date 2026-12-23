// TC_CSAL_083: Sale Order menu appears only when Control Room 'Sale Order' = Yes
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, sale-order, passed
// Preconditions:
//   - Settings: Control Room > Sale Order = No, then Yes (accept save and refresh)
//   - KB: careportal:296708
// Expected:
//   - No: Sale > Order is not in the menu; Yes: Sale > Order is shown
// Destructive: yes
// spec-hash: 58b185778e839601
import { test, expect } from '../../lib/fixtures';

test('Sale Order menu appears only when Control Room \'Sale Order\' = Yes → in QA Grocery → set Sale Order = Yes → set Sale Order = No → No: Sale > Order is not in the menu; Yes: Sale > Order is shown', { tag: ['@TC_CSAL_083', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_083', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Sale Order = No'] });
  // Precondition: Sale Order = No
  await app.ensureSetting('Sale Order = No', { optionalEnv: true });
  // Company default Yes
  await app.ensureSetting('Sale Order = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Side menu: Purchase (so Sale opens fresh)
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-3-") and contains(normalize-space(.),"Purchase")]');
  await app.sleep(1);
  // Side menu: open Sale
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-2-") and contains(normalize-space(.),"Sale")]');
  await app.sleep(2);
  // Sale menu is open (Bill shown)
  await app.assertVisible('xpath=//a[@title="Bill" and starts-with(@id,"menu-2-")]');
  // Sale > Order shown
  await app.assertVisible('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
  await app.screenshot('TC_CSAL_083_yes');
  // Close the Sale group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-2-") and contains(normalize-space(.),"Sale")]');
  await app.sleep(1);
  // Sale Order = No (save and refresh)
  await app.setSetting('Sale Order = No');
  await app.press('Alt+h');
  await app.sleep(3);
  // Side menu: Purchase (so Sale opens fresh)
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-3-") and contains(normalize-space(.),"Purchase")]');
  await app.sleep(1);
  // Side menu: open Sale
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-2-") and contains(normalize-space(.),"Sale")]');
  await app.sleep(2);
  // Sale menu is open (Bill shown)
  await app.assertVisible('xpath=//a[@title="Bill" and starts-with(@id,"menu-2-")]');
  // Sale > Order not in the menu
  await app.assertNotVisible('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
  await app.screenshot('TC_CSAL_083_no');
  // Close the Sale group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-2-") and contains(normalize-space(.),"Sale")]');
  await app.sleep(1);
  // Back to Yes
  await app.setSetting('Sale Order = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Side menu: Purchase (so Sale opens fresh)
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-3-") and contains(normalize-space(.),"Purchase")]');
  await app.sleep(1);
  // Side menu: open Sale
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-2-") and contains(normalize-space(.),"Sale")]');
  await app.sleep(2);
  // Sale menu is open (Bill shown)
  await app.assertVisible('xpath=//a[@title="Bill" and starts-with(@id,"menu-2-")]');
  // Sale > Order shown
  await app.assertVisible('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
  await app.screenshot('TC_CSAL_083_yes');
  // Close the Sale group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-2-") and contains(normalize-space(.),"Sale")]');
  await app.sleep(1);
});
