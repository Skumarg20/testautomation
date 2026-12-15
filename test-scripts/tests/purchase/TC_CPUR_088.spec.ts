// TC_CPUR_088: F11 in Invoice No. opens the Import Bill window
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, import, keyboard, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Purchase > Bill -> Create -> Start Manual Entry -> supplier -> F11 in Invoice No.
//   - KB: careportal:296951#3, careportal:308404#0, e2e_scripts/scenarios/purchase.md (placeholder 'F11 - Import')
// Expected:
//   - 'Import Bill' window opens with Import From, Method Name, File Path and Show un-matched options
// Destructive: yes
// spec-hash: ea19002bdd5495c4
import { test, expect } from '../../lib/fixtures';

test('F11 in Invoice No. opens the Import Bill window → in QA Billing General → \'Import Bill\' window opens with Import From, Method Name, File Path a…', { tag: ['@TC_CPUR_088', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_088', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA88{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Back into Invoice No. (placeholder 'F11 - Import')
  await app.click('[formcontrolname="entryNo"]');
  // F11: import
  await app.press('F11', { target: '[formcontrolname="entryNo"]' });
  await app.sleep(3);
  // 'Import Bill' window
  await app.waitText('Import Bill');
  // Method Name field
  await app.assertText('Method');
  // Show Un-Matched field
  await app.assertText('Un-Match');
  await app.screenshot('TC_CPUR_088');
  // Close the import window
  await app.press('Escape');
  await app.sleep(2);
  // Import window closed
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Import Bill")]');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
