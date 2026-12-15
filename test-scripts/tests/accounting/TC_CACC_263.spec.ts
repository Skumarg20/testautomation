// TC_CACC_263: Receipt double entry is reached only through the Single / Double radio
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, navigation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Is double entry required = Yes
//   - KB: menu-master open-questions.md OQ-M2 (MenuMaster has Payment 51, Online Payment 52, Receipt 53, no 54; double entry receipt via the radio)
// Expected:
//   - The Receipt menu opens single entry; switching the radio gives double entry; there is no separate double-entry receipt menu
// Destructive: yes
// spec-hash: 308acc675a27f4a1
import { test, expect } from '../../lib/fixtures';

test('Receipt double entry is reached only through the Single / Double radio → in QA Billing General → open Dashboard → The Receipt menu opens single entry; switching the radio gives double…', { tag: ['@TC_CACC_263', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_263', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Is double entry required = Yes'] });
  // Precondition: Is double entry required = Yes
  await app.ensureSetting('Is double entry required = Yes', { optionalEnv: true });
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // Control Room id 4071
  await app.setSetting('Is double entry required = Yes');
  await app.assertSetting('Is double entry required = Yes');
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Receipt
  await app.fill('input[placeholder="Type to search"]', 'Receipt', { insideModal: true });
  await app.sleep(2);
  // Receipt menu item exists
  await app.assertVisible('xpath=//p[contains(normalize-space(),"Receipt")]');
  // No separate double-entry receipt menu
  await app.assertNotVisible('xpath=//p[contains(normalize-space(),"Double")]');
  await app.press('Escape');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New receipt
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(3);
  await app.assertText('Single');
  await app.assertText('Double');
  // Single radio (selected by default)
  await app.assertVisible('xpath=//input[@type="radio"][following-sibling::*[1][contains(normalize-space(),"Single")] or ../descendant-or-self::*[contains(normalize-space(),"Single")]][@checked or contains(@class,"checked")] | //label[contains(normalize-space(),"Single")]/input[@type="radio"]');
  // Switch to Double
  await app.clickText('Double');
  await app.sleep(2);
  await app.assertText('Dr');
  await app.assertText('Cr');
  await app.screenshot('TC_CACC_263');
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put back (runner also restores)
    await app.setSetting('Is double entry required = No');
  });
});
