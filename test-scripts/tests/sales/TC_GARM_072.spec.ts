// TC_GARM_072: Variant in an open unsaved bill is held - another bill sees reduced balance
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, stock, concurrency, passed
// Preconditions:
//   - Data: S/Black stock 2
//   - Manual steps: Sale Bill 1 -> S/Black qty 2 -> F10 (do not save) -> open Sale Bill 2 (Alt+N) -> QA_Shirt variant list
//   - KB: 09-inventory-barcode-batch-serial.md 2.3 (balanceQty = balanceQty + previous hold - open hold from ParameterizeSaleHoldStock); SaleParameterInvetoryComponents calls saleHoldStock/SaveParameterizeSaleHoldStock
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - In Sale Bill 2, S/Black is not offered (balance 0)
// spec-hash: ecabaf7ad6a29a72
import { test, expect } from '../../lib/fixtures';

test('Variant in an open unsaved bill is held - another bill sees reduced balance → in QA Garment → open Sale Bill → pick QA_Shirt → save → In Sale Bill 2, S/Black is not offered (balance 0)', { tag: ['@TC_GARM_072', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_072', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens its variant list
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Black/S 11110001 balance
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110001")]]//div[@col-id="balanceQty"]', 'blk0', { note: 'Black/S 11110001 balance' });
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110001")]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  // Qty = the whole Black/S 11110001 balance
  await app.fill('#txt-qty-0', '{ctx.blk0}', { insideModal: true, note: 'Qty = the whole Black/S 11110001 balance' });
  await app.press('Enter');
  await app.sleep(2);
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Sale Bill 1: Black/S 11110001 x whole balance (not saved)
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"{ctx.blk0}")]]', { note: 'Sale Bill 1: Black/S 11110001 x whole balance (not saved)' });
  // Open Sale Bill 2
  await app.press('Alt+n');
  await app.sleep(4);
  await app.waitText('Sale Bill 2');
  // First Barcode cell of Sale Bill 2 (the hidden Sale Bill 1 grid comes first in the page)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="tmp_barcode"])[3]');
  // Enter on the empty Barcode cell
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens its variant list
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Sale Bill 2: Black/S 11110001 is not offered (all held by Sale Bill 1)
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110001")]');
  // other variants still offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]]//div[@col-id="BarCode"]');
  await app.screenshot('TC_GARM_072');
  await app.cleanup(async () => {
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
