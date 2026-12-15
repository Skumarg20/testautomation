// TC_GRBI_022: F11 on Invoice No. opens the Import Bill popup
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:grocery, keyboard, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Purchase > Bill -> Create -> select party -> cursor on Invoice No. -> press F11
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (On pressing F11 on Invoice No field, Import Bill popup window will open); Kirana.docx#1 (Invoice Number remark 'On F11 Import')
// Expected:
//   - Import Bill popup opens; Esc closes it and returns to Invoice No.
// Destructive: yes
// spec-hash: 8eb6647bec9f33ad
import { test, expect } from '../../lib/fixtures';

test('F11 on Invoice No. opens the Import Bill popup → in QA GST Grocery → Import Bill popup opens; Esc closes it and returns to Invoice No.', { tag: ['@TC_GRBI_022', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_022', createsData: false });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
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
  await app.screenshot('TC_GRBI_022');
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
