// TC_CPUR_139: Enable / disable Purchase Return Challan in Control Room
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, settings, menu, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Purchase Return Challan = Yes, then No
//   - KB: careportal:296725#0, registry menu 603437921579827 'Return Challan' /purchase/purchasereturnchallan
// Expected:
//   - Yes: Purchase > Return Challan is shown; No: hidden
// Destructive: yes
// spec-hash: b51b54f734277fd0
import { test, expect } from '../../lib/fixtures';

test('Enable / disable Purchase Return Challan in Control Room → in QA Billing General → set Purchase Return Challan = Yes → Yes: Purchase > Return Challan is shown; No: hidden', { tag: ['@TC_CPUR_139', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_139', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Purchase Return Challan = Yes'] });
  // Precondition: Purchase Return Challan = Yes
  await app.ensureSetting('Purchase Return Challan = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Turn on (runner/put-back restores)
  await app.setSetting('Purchase Return Challan = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.sleep(1);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Yes: Purchase > Return Challan shown
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-3-") and @title="Return Challan"]');
  // Open it
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return Challan"]');
  await app.sleep(4);
  await app.assertText('Return Challan');
  await app.screenshot('TC_CPUR_139_yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Turn off
  await app.setSetting('Purchase Return Challan = No');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.reload();
  await app.sleep(4);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // No: Return Challan hidden
  await app.assertNotVisible('xpath=//a[starts-with(@id,"menu-3-") and @title="Return Challan"]');
  // Return still shown
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.screenshot('TC_CPUR_139_no');
  await app.cleanup(async () => {
    // Put back (QA value No)
    await app.setSetting('Purchase Return Challan = No');
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
