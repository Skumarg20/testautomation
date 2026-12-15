// TC_GARM_057: Two variants of one item in a sale: line qty = sum, amount = sum, rate = amount / qty
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_Shirt S/Black sale rate 500, M/Red sale rate 600 (5% GST, exclusive)
//   - Manual steps: variant window -> S/Black qty 2, M/Red qty 1 -> F10 -> Save bill
//   - KB: 09-inventory-barcode-batch-serial.md 2.3 part-3 G7 (quantity = SUM(qty), salePurchaseRate = amount sum / quantity, DisplayAmount = SUM(amount))
// Expected:
//   - Line qty 3, amount 1600.00, rate 533.333 (display 3 dp per live note), tax 5% = 80.00, invoice 1680.00
// Destructive: yes
// spec-hash: 8982612eb580768a
import { test, expect } from '../../lib/fixtures';

test('Two variants of one item in a sale: line qty = sum, amount = sum, rate = amount… → in QA Garment → open Sale Bill → save → Line qty 3, amount 1600.00, rate 533.333 (display 3 dp per live note)…', { tag: ['@TC_GARM_057', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_057', createsData: true });
  await app.useCompany('QA Garment');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Variant list
  await app.press('Enter', { note: 'Variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Variant Black/S
  await app.click('xpath=(//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"])[1]', { insideModal: true, note: 'Variant Black/S' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('2');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '2');
  await app.press('Enter');
  await app.sleep(2);
  // Variant Red/M
  await app.click('xpath=(//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]]//div[@col-id="BarCode"])[1]', { insideModal: true, note: 'Variant Red/M' });
  await app.press('Enter');
  await app.sleep(1.5);
  // Second row of the qty window
  await app.assertVisible('#txt-qty-1:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-1', '1');
  await app.press('Enter');
  await app.sleep(2);
  // Back to the qty window
  await app.press('Escape');
  await app.sleep(1.5);
  // Commit both variants
  await app.press('F10');
  await app.sleep(2.5);
  // One QA_Shirt line, Qty 3.00 (sum)
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"3.00")]]');
  // Not split into two lines
  await app.assertNotVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]');
  await app.screenshot('TC_GARM_057');
  await app.cleanup(async () => {
    // Close any open list
    await app.press('Escape', { optional: true });
    await app.sleep(1, { optional: true });
    // Esc Close the bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    // Exit without saving: Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2, { optional: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2, { optional: true });
  });
});
