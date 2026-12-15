// TC_GRBI_112: Scanning the same weighing barcode item twice merges quantity into the existing row
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, barcode, weighing, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Separator '@'; single-unit item (conversion 1); Control Room 'Item merge in sale' = Yes, then No
//   - Data: item barcode 000001 rate 250
//   - Manual steps: Sale > Bill -> scan '000001@0.2' -> scan '000001@0.3'
//   - KB: CALC-INV-01 (Sale merge: quantity = existing + DefaultQty x conversion, Common.service.ts:3042); jira:MBC-233, jira:MBC-17601, jira:MBC-17850; live crawl Billing_General_Testing (Item merge in sale, select#ddl4342 = No)
//   - Answered from KB: scanning the same barcode again should merge into the existing line when merge is enabled (jira:MBC-233 Done, jira:MBC-17601 Done 'multiple scan it should merge'); merge enabled vs disabled is a tested setting (jira:MBC-17850 Pass); the setting is 'Item merge in sale', No in the live Billing company.
// Expected:
//   - Item merge in sale = Yes: one row with Qty 0.5 and Amount 125.00
//   - Item merge in sale = No: the two scans stay as separate rows (0.2 and 0.3)
// Destructive: yes
// spec-hash: 7d65532e8798b47e
import { test, expect } from '../../lib/fixtures';

test('Scanning the same weighing barcode item twice merges quantity into the existing… → in QA Billing General → Item merge in sale = Yes: one row with Qty 0.5 and Amount 125.00', { tag: ['@TC_GRBI_112', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_112', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Control Room \'Item merge in sale = Yes'] });
  // Precondition: Control Room 'Item merge in sale = Yes
  await app.ensureSetting('Control Room \'Item merge in sale = Yes', { optionalEnv: true });
  // Barcode column in the sale bill
  await app.setSetting('Barcode Required = Master wise');
  // Weighing scale on; separator '@' must already be saved in its Configure window (precondition)
  await app.setSetting('Weighing Scale Required = Yes');
  await app.setSetting('Item merge in sale = Yes');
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
  // Barcode cell row 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1.5);
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('1', { target: '#txt-tmp_barcode-1' });
  await app.press('@', { target: '#txt-tmp_barcode-1' });
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('.', { target: '#txt-tmp_barcode-1' });
  await app.press('3', { target: '#txt-tmp_barcode-1' });
  await app.assertValue('#txt-tmp_barcode-1', '000001@0.3');
  // Scan 000001@0.3
  await app.press('Enter', { target: '#txt-tmp_barcode-1' });
  await app.sleep(2.5);
  // Merge Yes: one row with Qty 0.500
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(normalize-space(),"0.5")]');
  // Amount 125.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount"][contains(normalize-space(),"125.00")]');
  // Only one row
  await app.assertText('Total : 1 Product');
  await app.screenshot('TC_GRBI_112_merge');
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
  await app.setSetting('Item merge in sale = No');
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
  // Barcode cell row 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1.5);
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('1', { target: '#txt-tmp_barcode-1' });
  await app.press('@', { target: '#txt-tmp_barcode-1' });
  await app.press('0', { target: '#txt-tmp_barcode-1' });
  await app.press('.', { target: '#txt-tmp_barcode-1' });
  await app.press('3', { target: '#txt-tmp_barcode-1' });
  await app.assertValue('#txt-tmp_barcode-1', '000001@0.3');
  // Scan 000001@0.3
  await app.press('Enter', { target: '#txt-tmp_barcode-1' });
  await app.sleep(2.5);
  // Row 1 Qty 0.200
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity"][contains(normalize-space(),"0.2")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount"][contains(normalize-space(),"50.00")]');
  // Row 2 Qty 0.300
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="quantity"][contains(normalize-space(),"0.3")]');
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="DisplayAmount"][contains(normalize-space(),"75.00")]');
  await app.assertText('Total : 2 Product');
  await app.screenshot('TC_GRBI_112_nomerge');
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
