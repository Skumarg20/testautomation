// TC_GRBI_104: Weighing barcode on a decimal item is not losing its quantity (regression MBC-16751)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, barcode, weighing, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Separator '@' in Weighing Scale Configuration
//   - Data: item with Unit in Decimal = Y and barcode 000001
//   - Manual steps: Sale > Bill -> scan '000001@0.2'
//   - KB: jira:MBC-16751 (Bug, To Do: quantity not picked when Unit in Decimal = Yes); CALC-INV-01
// Expected:
//   - Qty 0.2 is picked from the barcode (not the default qty)
// Destructive: yes
// spec-hash: 53b8dd47211aceeb
import { test, expect } from '../../lib/fixtures';

test('Weighing barcode on a decimal item is not losing its quantity (regression MBC-1… → in QA Billing General → set Barcode Required = Master wise → Qty 0.2 is picked from the barcode (not the default qty)', { tag: ['@TC_GRBI_104', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_104', createsData: false });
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
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('1', { target: '#txt-tmp_barcode-0' });
  await app.press('@', { target: '#txt-tmp_barcode-0' });
  await app.press('0', { target: '#txt-tmp_barcode-0' });
  await app.press('.', { target: '#txt-tmp_barcode-0' });
  await app.press('2', { target: '#txt-tmp_barcode-0' });
  await app.assertValue('#txt-tmp_barcode-0', '000001@0.2');
  // Scan 000001@0.2
  await app.press('Enter', { target: '#txt-tmp_barcode-0' });
  await app.sleep(2.5);
  // Qty 0.2 from the barcode
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(normalize-space(),"0.2")]');
  // Not the default qty 1
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][normalize-space()="1.000" or normalize-space()="1.00" or normalize-space()="1"]');
  await app.screenshot('TC_GRBI_104');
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
