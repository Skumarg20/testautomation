// TC_GRBI_118: Weighing quantity in the barcode beats every default quantity
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, barcode, weighing, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Separator '@'; Item default qty flag ticked; Default Qty = 2
//   - Data: item barcode 000001 with item default sale qty 3
//   - Manual steps: Sale > Bill -> scan '000001@0.8'
//   - KB: CALC-INV-01 (If DefQty > 0 it wins)
// Expected:
//   - Qty = 0.8
// Destructive: yes
// spec-hash: f173a5132770c1df
import { test, expect } from '../../lib/fixtures';

test('Weighing quantity in the barcode beats every default quantity → in QA Billing General → set Barcode Required = Master wise → set Weighing Scale Required = Yes → Qty = 0.8', { tag: ['@TC_GRBI_118', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_118', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Default Qty = 2'] });
  // Precondition: Default Qty = 2
  await app.ensureSetting('Default Qty = 2', { optionalEnv: true });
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
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('.', { target: '#txt-tmp_barcode-0' });
  await app.press('8', { target: '#txt-tmp_barcode-0' });
  await app.assertValue('#txt-tmp_barcode-0', '000001@0.8');
  // Scan 000001@0.8
  await app.press('Enter', { target: '#txt-tmp_barcode-0' });
  await app.sleep(2.5);
  // Qty 0.800 from the barcode
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(normalize-space(),"0.8")]');
  // Not 3 (item default) nor 2 (CR default)
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][starts-with(normalize-space(),"3") or starts-with(normalize-space(),"2")]');
  await app.screenshot('TC_GRBI_118');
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
