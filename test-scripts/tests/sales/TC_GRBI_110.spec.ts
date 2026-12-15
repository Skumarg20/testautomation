// TC_GRBI_110: Weighing barcode with separator but nothing after it falls back to default quantity
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, barcode, weighing, boundary, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Separator '@'; Control Room > POS? > Default Qty (4097) = 1; item/category/agency default qty off
//   - Data: item barcode 000001
//   - Manual steps: Sale > Bill -> scan '000001@'
//   - KB: processout.transaction.component.ts:8126-8129 (DefQty set only when split[1] not empty); CALC-INV-01 (DefQty 0 -> default chain, else CR 4097)
// Expected:
//   - Item 000001 is added with Qty = 1
// Destructive: yes
// spec-hash: ddd2802784c9d734
import { test, expect } from '../../lib/fixtures';

test('Weighing barcode with separator but nothing after it falls back to default quan… → in QA Billing General → set Barcode Required = Master wise → Item 000001 is added with Qty = 1', { tag: ['@TC_GRBI_110', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_110', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Default Qty = 1'] });
  // Precondition: Default Qty = 1
  await app.ensureSetting('Default Qty = 1', { optionalEnv: true });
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
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('1', { target: '#txt-tmp_barcode-0' });
  await app.press('@', { target: '#txt-tmp_barcode-0' });
  await app.assertValue('#txt-tmp_barcode-0', '000001@');
  // Scan 000001@
  await app.press('Enter', { target: '#txt-tmp_barcode-0' });
  await app.sleep(2.5);
  // No barcode alert
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Not Available")]');
  // Item added as a new row
  await app.assertText('Total : 1 Product');
  // Qty = Control Room Default Qty 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(normalize-space(),"1")]');
  await app.screenshot('TC_GRBI_110');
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
