// TC_CPUR_098: 'Purchase Order' = No hides Purchase > Order; Yes shows it
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, menu, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Dashboard Settings -> Control Room -> Configure -> search 'Purchase Order' -> No, ESC, Save Changes Yes; then Yes
//   - KB: careportal:296710#0, onedrive MB_Menu.xlsx (Control Room Action = No -> menu Hidden), crawl settings 'Purchase Order = Yes'
// Expected:
//   - No: Purchase > Order is not in the menu; Yes: it is shown again
// Destructive: yes
// spec-hash: 7bdbf04c62e36537
import { test, expect } from '../../lib/fixtures';

test('\'Purchase Order\' = No hides Purchase > Order; Yes shows it → in QA GST Billing General → set Purchase Order = No → No: Purchase > Order is not in the menu; Yes: it is shown again', { tag: ['@TC_CPUR_098', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_098', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Save and refresh (runner accepts the refresh alert)
  await app.setSetting('Purchase Order = No');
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
  // Purchase > Order not in the menu
  await app.assertNotVisible('xpath=//a[@title="Order" and starts-with(@id,"menu-3-")]');
  await app.screenshot('TC_CPUR_098_no');
  // Back to Yes
  await app.setSetting('Purchase Order = Yes');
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
  // Purchase > Order shown
  await app.assertVisible('xpath=//a[@title="Order" and starts-with(@id,"menu-3-")]');
  // Open Purchase > Order
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-3-")]');
  await app.sleep(4);
  // Its list opens
  await app.waitText('Purchase Order');
  await app.screenshot('TC_CPUR_098_yes');
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
