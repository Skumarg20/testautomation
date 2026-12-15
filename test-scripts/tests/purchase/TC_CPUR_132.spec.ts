// TC_CPUR_132: Purchase Type field in Purchase Return via Advance Setting
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, return, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Purchase > Return (+) -> Settings -> Purchase Return Debit Setting -> Advance Setting -> Ask Purchase Type at the time of Billing? = Yes
//   - KB: careportal:307488#0
// Expected:
//   - Purchase Type field appears in the Purchase Return Debit Note window
// Destructive: yes
// spec-hash: e8ba4fb0477667ea
import { test, expect } from '../../lib/fixtures';

test('Purchase Type field in Purchase Return via Advance Setting → in QA Billing General → Purchase Type field appears in the Purchase Return Debit Note window', { tag: ['@TC_CPUR_132', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_132', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Ask Purchase Type at the time of Billing? = Yes'] });
  // Precondition: Ask Purchase Type at the time of Billing? = Yes
  await app.ensureSetting('Ask Purchase Type at the time of Billing? = Yes', { optionalEnv: true });
  await app.setSetting('Ask Purchase Type at the time of Billing? = Yes');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // Purchase > Return > Create
  await app.openScreen('purchase_return');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry date
  await app.press('Enter');
  await app.sleep(2);
  // Close Bill Details opened for the default party
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.sleep(1.5);
  // Purchase Type field shown
  await app.assertText('Purchase Type');
  await app.screenshot('TC_CPUR_132_yes');
  await app.cleanup(async () => {
    // Clean-up: close a popup if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Close without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(2);
  await app.openScreen('dashboard');
  await app.cleanup(async () => {
    await app.waitText('Net Sale');
  });
  await app.setSetting('Ask Purchase Type at the time of Billing? = No');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // Purchase > Return > Create
  await app.openScreen('purchase_return');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry date
  await app.press('Enter');
  await app.sleep(2);
  // Close Bill Details opened for the default party
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.sleep(1.5);
  // Purchase Type field not shown
  await app.assertNoText('Purchase Type');
  await app.screenshot('TC_CPUR_132_no');
  await app.cleanup(async () => {
    // Clean-up: close a popup if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Close without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(2);
  await app.openScreen('dashboard');
  await app.cleanup(async () => {
    await app.waitText('Net Sale');
  });
});
