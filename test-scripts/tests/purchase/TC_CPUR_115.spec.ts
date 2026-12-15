// TC_CPUR_115: 'Purchase Challan' = No hides Purchase > Challan; Yes shows it
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, menu, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Purchase Challan = No, then Yes
//   - KB: onedrive MB_Menu.xlsx (Action = No -> menu Hidden), crawl settings 'Purchase Challan = Yes'
// Expected:
//   - No: Challan is missing from the Purchase menu; Yes: Purchase > Challan is shown
// Destructive: yes
// spec-hash: 2542cff3ee89e82f
import { test, expect } from '../../lib/fixtures';

test('\'Purchase Challan\' = No hides Purchase > Challan; Yes shows it → in QA GST Billing General → set Purchase Challan = No → No: Challan is missing from the Purchase menu; Yes: Purchase > Challa…', { tag: ['@TC_CPUR_115', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_115', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Purchase Challan = No'] });
  // Precondition: Purchase Challan = No
  await app.ensureSetting('Purchase Challan = No', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Save and refresh (runner accepts the refresh alert)
  await app.setSetting('Purchase Challan = No');
  await app.press('Alt+h');
  await app.sleep(3);
  // Side menu: fold the other group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-2-")]');
  await app.sleep(1);
  // Side menu: open group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase menu is open (Bill shown)
  await app.assertVisible('xpath=//a[@title="Bill" and starts-with(@id,"menu-3-")]');
  // Purchase > Challan not in the menu
  await app.assertNotVisible('xpath=//a[@title="Challan" and starts-with(@id,"menu-3-")]');
  await app.screenshot('TC_CPUR_115_no');
  // Back to Yes
  await app.setSetting('Purchase Challan = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Side menu: fold the other group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-2-")]');
  await app.sleep(1);
  // Side menu: open group
  await app.click('xpath=//ul[@id="ul_id"]/li/a[starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase menu is open (Bill shown)
  await app.assertVisible('xpath=//a[@title="Bill" and starts-with(@id,"menu-3-")]');
  // Purchase > Challan shown
  await app.assertVisible('xpath=//a[@title="Challan" and starts-with(@id,"menu-3-")]');
  // Open Purchase > Challan
  await app.click('xpath=//a[@title="Challan" and starts-with(@id,"menu-3-")]');
  await app.sleep(4);
  // Its list opens
  await app.waitText('Purchase Challan');
  await app.screenshot('TC_CPUR_115_yes');
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
