// TC_CPUR_145: Purchase Type field in Brk/Exp Issue via its settings
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, brkexp, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Purchase > Brk/Exp Issue (+) -> Settings -> Brk/Exp Issue Setting -> Advance Setting -> Ask Purchase Type at the time of Billing? = Yes
//   - KB: careportal:307481#0
// Expected:
//   - Purchase Type field appears in the Brk/Exp Issue window
// Destructive: yes
// spec-hash: f507efc471e550a8
import { test, expect } from '../../lib/fixtures';

test('Purchase Type field in Brk/Exp Issue via its settings → in QA Chemist → set Brk/Exp Entry = Yes → set BRK/EXP Issue = Yes → Purchase Type field appears in the Brk/Exp Issue window', { tag: ['@TC_CPUR_145', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_145', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Ask Purchase Type at the time of Billing? = Yes'] });
  // Precondition: Ask Purchase Type at the time of Billing? = Yes
  await app.ensureSetting('Ask Purchase Type at the time of Billing? = Yes', { optionalEnv: true });
  await app.setSetting('Brk/Exp Entry = Yes');
  await app.setSetting('BRK/EXP Issue = Yes');
  await app.setSetting('Ask Purchase Type at the time of Billing? = Yes');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // Purchase > Brk/Exp Issue > Create
  await app.openScreen('purchase_brk_exp');
  await app.sleep(3);
  // Close the party list if it opens
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.sleep(1.5);
  // Purchase Type field shown
  await app.assertText('Purchase Type');
  await app.screenshot('TC_CPUR_145_yes');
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
  // Purchase > Brk/Exp Issue > Create
  await app.openScreen('purchase_brk_exp');
  await app.sleep(3);
  // Close the party list if it opens
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.sleep(1.5);
  // Purchase Type field not shown
  await app.assertNoText('Purchase Type');
  await app.screenshot('TC_CPUR_145_no');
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
