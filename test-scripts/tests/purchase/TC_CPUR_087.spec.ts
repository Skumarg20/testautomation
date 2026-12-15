// TC_CPUR_087: 'Configure Purchase Bill List' = Yes lets the user choose list columns (Invoice No. / Entry No.)
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, settings, list, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Configure Purchase Bill List = Yes (4593, default No); Display Invoice No (4595, default Yes); Display Entry No (4594, default No)
//   - Manual steps: set Display Entry No = Yes -> Purchase > Bill
//   - Answered from KB: jira:MBC-14348 (Done) - the 'Configure Purchase Bill List' Control Room setting has a Configure button showing two Yes/No options 'Display entry no' and 'Display bill no'; the default is Bill No / Invoice No.
//   - KB: registry settings 4593, 4594, 4595; jira:MBC-14411; crawl settings 'Configure Purchase Bill List = Yes'; jira:MBC-14348 (Done: configure purchase bill list options)
// Expected:
//   - Entry No. column appears in the purchase list; with Display Invoice No = No the Invoice No. column is hidden
// Destructive: yes
// spec-hash: 6f64407ecf9eed13
import { test, expect } from '../../lib/fixtures';

test('\'Configure Purchase Bill List\' = Yes lets the user choose list columns (Invoice… → in QA Billing General → Entry No. column appears in the purchase list; with Display Invoice N…', { tag: ['@TC_CPUR_087', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_087', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Configure Purchase Bill List = Yes'] });
  // Precondition: Configure Purchase Bill List = Yes
  await app.ensureSetting('Configure Purchase Bill List = Yes', { optionalEnv: true });
  await app.setSetting('Configure Purchase Bill List = Yes');
  // Sub-window field (4594)
  await app.setSetting('Display Entry No = Yes');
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
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill list
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Entry No. column appears
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Entry No")]');
  await app.screenshot('TC_CPUR_087_entry');
  // Sub-window field (4595)
  await app.setSetting('Display Invoice No = No');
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
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill list
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Invoice No. column hidden
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Invoice No")]');
  await app.screenshot('TC_CPUR_087_noinv');
  await app.cleanup(async () => {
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
