// TC_CPUR_109: Purchase type field in purchase order via Advance Setting
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, order, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Purchase Order -> Settings -> Advance Setting -> Ask Purchase Type at the time of Billing? = Yes
//   - KB: careportal:307515#0
// Expected:
//   - Purchase Type field appears in the purchase order
// Destructive: yes
// spec-hash: 59adb6dcb39f3f17
import { test, expect } from '../../lib/fixtures';

test('Purchase type field in purchase order via Advance Setting → in QA GST Billing General → set Ask Purchase Type at the time of Billing? =… → Purchase Type field appears in the purchase order', { tag: ['@TC_CPUR_109', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_109', createsData: false });
  await app.useCompany('QA GST Billing General', { preconds: ['Ask Purchase Type at the time of Billing? = Yes'] });
  // Precondition: Ask Purchase Type at the time of Billing? = Yes
  await app.ensureSetting('Ask Purchase Type at the time of Billing? = Yes', { optionalEnv: true });
  // CR 129; runner restores
  await app.setSetting('Ask Purchase Type at the time of Billing? = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // List: Order
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
  await app.waitText('Purchase Order');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.sleep(3);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Purchase Type field shown in the order header
  await app.assertText('Purchase Type');
  await app.screenshot('TC_CPUR_109_yes');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
  await app.setSetting('Ask Purchase Type at the time of Billing? = No');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // List: Order
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Order"]');
  await app.waitText('Purchase Order');
  await app.sleep(3);
  await app.press('F2');
  await app.sleep(3);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Field not shown
  await app.assertNoText('Purchase Type');
  await app.screenshot('TC_CPUR_109_no');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
