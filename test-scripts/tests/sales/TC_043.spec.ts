// TC_043: Future Date Not Allowed → Open Control Room → Disable Future-Date Billing → Open Sale Bill → Enter Future Date
// Source YAML: test-cases/saved/TC_043.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:creation.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-07 12:59
//   - Source: ANUJ RAGHAV's creation.spec.ts (Playwright), converted to Studio steps
//   - Note: Settings: Sale Future Date Billing = No (set by the test, put back after it)
// Expected:
//   - Alert 'Future Date Billing Not Allowed'
// spec-hash: e185ca813dc742da
import { test, expect } from '../../lib/fixtures';

test('Future Date Not Allowed → Open Control Room → Disable Future-Date Billing → Open Sale Bill → Enter Future Date', { tag: ['@TC_043', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_043', createsData: false });
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room: Sale Future Date Billing = No for this test (put back after it)
  await app.ensureSetting('Sale Future Date Billing = No');
  // Alt+N: new Sale Bill
  await app.press('Alt+n');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Close the party list (if it opened) to reach the date
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Party"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Bill date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Tomorrow's date
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today+1}');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Alert: Future Date Billing Not Allowed
  await app.waitText('Future Date Billing Not Allowed');
  await app.sleep(1.5);
  await app.assertNotVisible('xpath=//input[contains(@class,"mydate")][@value="{today+1}"]', { optional: true });
  await app.screenshot('ANUJ_CR_FUTURE_NO');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(1.5);
    // Close without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
