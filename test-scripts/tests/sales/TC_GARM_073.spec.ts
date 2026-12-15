// TC_GARM_073: Closing an unsaved bill releases the variant hold
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, stock, concurrency, unverified, passed
// Preconditions:
//   - Data: as TC_GARM_072
//   - Manual steps: close Sale Bill 1 with Esc without saving -> Sale Bill 2 variant list again
//   - Open question: is the hold released on Esc, on removing the row, or only after a timeout? Re-check 2026-11-17: no KB source found (jira:MBC-727 is a manual un-hold data fix)
//   - KB: SaleParameterInvetoryComponents.deleteParameterSaleHoldStock (saleHoldStock/DeleteParameterizeHoldStock)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - Black/S (11110001) shows its whole balance again as soon as the unsaved Sale Bill 1 is closed
// spec-hash: 61e9e6fe4daa630a
import { test, expect } from '../../lib/fixtures';

test('Closing an unsaved bill releases the variant hold → in QA Garment → open Sale Bill → pick QA_Shirt → save → Black/S (11110001) shows its whole balance again as soon as the unsav…', { tag: ['@TC_GARM_073', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_073', verifiedOn: '2026-11-19', createsData: true });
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
  // let Sale Bill 2 load (party Cash Account)
  await app.sleep(6);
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
  // Close the list in Sale Bill 2
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the qty window
  await app.press('Escape');
  await app.sleep(1.5);
  // Back to Sale Bill 1 (tab)
  await app.clickText('Sale Bill 1');
  await app.sleep(2);
  // Esc Close Sale Bill 1 without saving
  await app.clickText('Close');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2.5);
  // Esc Close Sale Bill 2
  await app.clickText('Close');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2.5);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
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
  // Black/S 11110001 shows its whole balance again (hold released)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110001")]]//div[@col-id="balanceQty"][contains(.,"{ctx.blk0}")]', { note: 'Black/S 11110001 shows its whole balance again (hold released)' });
  await app.screenshot('TC_GARM_073');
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
  });
});
