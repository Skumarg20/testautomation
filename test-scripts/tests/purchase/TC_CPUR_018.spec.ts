// TC_CPUR_018: 'Ask Purchase Type at the time of Billing?' = Yes shows Purchase Type; Spacebar opens Purchase Master
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Purchase Bill window -> Settings icon -> Advance Setting -> Ask Purchase Type at the time of Billing? = Yes -> ESC
//   - Manual steps: Create purchase bill -> Spacebar in Purchase Type
//   - KB: careportal:296612#1
// Expected:
//   - Purchase Type field appears in the bill; Spacebar opens 'Purchase Master' window to select a type
//   - With No the Purchase Type field is hidden
// Destructive: yes
// spec-hash: 1c7e85ba57c24df3
import { test, expect } from '../../lib/fixtures';

test('\'Ask Purchase Type at the time of Billing?\' = Yes shows Purchase Type; Spacebar… → in QA Billing General → pick QA_Supplier → Purchase Type field appears in the bill; Spacebar opens \'Purchase Mas…', { tag: ['@TC_CPUR_018', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_018', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Ask Purchase Type at the time of Billing? = Yes'] });
  // Precondition: Ask Purchase Type at the time of Billing? = Yes
  await app.ensureSetting('Ask Purchase Type at the time of Billing? = Yes', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Purchase Bill Setting > Advance Setting
  await app.formSetting('Ask Purchase Type at the time of Billing? = Yes');
  await app.sleep(2);
  // With Yes: Purchase Type field in the bill
  await app.assertVisible('xpath=//label[contains(normalize-space(.),"Purchase Type")]');
  // Purchase Type box
  await app.click('xpath=//label[contains(normalize-space(.),"Purchase Type")]/following::input[1]');
  // Spacebar
  await app.press('Space');
  // Purchase Master window lists purchase types
  await app.waitText('Purchase Master');
  await app.sleep(1.5);
  // Pick the first type
  await app.press('Enter', { note: 'Pick the first type' });
  await app.sleep(1.5);
  // Type chosen, window closed
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Purchase Master")]');
  await app.screenshot('TC_CPUR_018_yes');
  await app.formSetting('Ask Purchase Type at the time of Billing? = No');
  await app.sleep(2);
  // With No: field not shown
  await app.assertNotVisible('xpath=//label[contains(normalize-space(.),"Purchase Type")]');
  await app.cleanup(async () => {
    // Put the screen setting back
    await app.formSetting('Ask Purchase Type at the time of Billing? = No', { optional: true });
    // Esc: close the open form
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close a party list, if open
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the form
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
