// TC_CPUR_090: Opening the file picker without Import From / method warns 'Select import From and create new method name!'
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:all, import, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: F11 -> leave Import From / Method empty -> File Path
//   - KB: codekb md marg-setup-module/import-backup-migration.md 3.6 (AlertMsg.importtypeSelect)
// Expected:
//   - Warning 'Select import From and create new method name!' and the file picker does not open
// Destructive: yes
// spec-hash: 6611b88ea980f132
import { test, expect } from '../../lib/fixtures';

test('Opening the file picker without Import From / method warns \'Select import From… → in QA GST Billing General → pick QA_Supplier → Warning \'Select import From and create new method name!\' and the file…', { tag: ['@TC_CPUR_090', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_090', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No. QA-090-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-090-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // past Invoice Date
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('input[id^="txtentryNo"]');
  // F11: import window
  await app.press('F11', { target: 'input[id^="txtentryNo"]' });
  await app.sleep(2);
  // Click File Path with Import From and Method empty
  await app.clickText('File Path', { insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select import From and create new method name!');
  await app.screenshot('TC_CPUR_090');
  await app.cleanup(async () => {
    // Leave the bill unsaved
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
