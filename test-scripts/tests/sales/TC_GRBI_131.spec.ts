// TC_GRBI_131: Weighing barcode whose item part is unknown shows the Not Available alert, not a zero-qty row
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, barcode, weighing, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Separator '@'
//   - Manual steps: Sale > Bill -> scan '999999@0.5'
//   - KB: processout.transaction.component.ts:8126 (barcode = part before separator); 09 doc K13
// Expected:
//   - Alert '<barcode caption> Not Available'; no row added
// Destructive: yes
// spec-hash: 9d56cd8359fffe7c
import { test, expect } from '../../lib/fixtures';

test('Weighing barcode whose item part is unknown shows the Not Available alert, not… → in QA Billing General → set Barcode Required = Master wise → Alert \'<barcode caption> Not Available\'; no row added', { tag: ['@TC_GRBI_131', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_131', createsData: false });
  await app.useCompany('QA Billing General');
  // Barcode column in the sale bill
  await app.setSetting('Barcode Required = Master wise');
  // Weighing scale on; separator '@' must already be saved in its Configure window (precondition)
  await app.setSetting('Weighing Scale Required = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Barcode cell row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1.5);
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('@', { target: '#txt-tmp_barcode-0' });
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('.', { target: '#txt-tmp_barcode-0' });
  await app.press('5', { target: '#txt-tmp_barcode-0' });
  await app.assertValue('#txt-tmp_barcode-0', '999999@0.5');
  // Scan 999999@0.5
  await app.press('Enter', { target: '#txt-tmp_barcode-0' });
  await app.sleep(2.5);
  // Alert: <barcode caption> Not Available
  await app.waitText('Not Available');
  await app.screenshot('TC_GRBI_131');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK"]', { insideModal: true });
  await app.sleep(2.5);
  // No row added
  await app.assertText('Total : 0 Product');
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
