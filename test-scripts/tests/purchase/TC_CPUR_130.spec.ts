// TC_CPUR_130: 'Purchase Return' = No hides Purchase > Return
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, settings, menu, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Purchase Return = No, then Yes
//   - KB: onedrive MB_Menu.xlsx (Action = No -> menu Hidden), crawl settings 'Purchase Return = Yes'
// Expected:
//   - No: Return is missing from the Purchase menu; Yes: shown
// Destructive: yes
// spec-hash: 7e9cf8d9374e5e8f
import { test, expect } from '../../lib/fixtures';

test('\'Purchase Return\' = No hides Purchase > Return → in QA GST Billing General → set Purchase Return = No → set Purchase Return = Yes → No: Return is missing from the Purchase menu; Yes: shown', { tag: ['@TC_CPUR_130', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_130', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Purchase Return = No'] });
  // Precondition: Purchase Return = No
  await app.ensureSetting('Purchase Return = No', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Save and refresh (runner accepts the refresh alert)
  await app.setSetting('Purchase Return = No');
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
  // Purchase > Return not in the menu
  await app.assertNotVisible('xpath=//a[@title="Return" and starts-with(@id,"menu-3-")]');
  await app.screenshot('TC_CPUR_130_no');
  // Back to Yes
  await app.setSetting('Purchase Return = Yes');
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
  // Purchase > Return shown
  await app.assertVisible('xpath=//a[@title="Return" and starts-with(@id,"menu-3-")]');
  // Open Purchase > Return
  await app.click('xpath=//a[@title="Return" and starts-with(@id,"menu-3-")]');
  await app.sleep(4);
  // Its list opens
  await app.waitText('Purchase Return');
  await app.screenshot('TC_CPUR_130_yes');
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
