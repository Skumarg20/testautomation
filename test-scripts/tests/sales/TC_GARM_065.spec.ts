// TC_GARM_065: Save is refused when the line qty differs from the sum of its variant quantities
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, validation, negative, passed
// Preconditions:
//   - Data: line QA_Shirt with variants S/Black 2 + M/Red 1 (line qty 3)
//   - Manual steps: change line Qty in the grid to 5 without reopening the variant window -> F10 Save
//   - Open question: exact text of AlertMsg.SelectParameterQauntity is not in KB
//   - KB: processout.transaction.component.ts save check (ParametersInventory == 'T', quantity != sum of saleParameterizeDetails qty -> Alert Warning item name + AlertMsg.SelectParameterQauntity, throw)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size; item MRP 400, Sale Rate 350) with variants from purchase QA-SH1 (QA_Supplier): 11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330
// Expected:
//   - The grid Qty of a parameter line cannot be changed on its own: typing in it reopens the qty window and the line keeps the variant total (3.00), so no qty/variant mismatch can reach Save
// spec-hash: 9874b8724c1ddf71
import { test, expect } from '../../lib/fixtures';

test('Save is refused when the line qty differs from the sum of its variant quantities → in QA Garment → open Sale Bill → save → The grid Qty of a parameter line cannot be changed on its own: typing…', { tag: ['@TC_GARM_065', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_065', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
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
  // Variant Black
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Black' });
  // Enter opens the qty window
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor in the Qty cell of the qty window
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('2');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '2');
  await app.press('Enter');
  await app.sleep(2);
  // Variant Red
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Red' });
  // Enter opens the qty window
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor in the Qty cell of the qty window
  await app.assertVisible('#txt-qty-1:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-1', '1');
  await app.press('Enter');
  await app.sleep(2);
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 3.00 rate 320.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"3.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"320.00")]]');
  // amount 960.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"960.00")]]');
  // Line Qty cell (3.00)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.press('Control+a');
  // Try to type 5 over the line qty
  await app.press('5');
  await app.sleep(1.5);
  // The qty window opens again with the variant rows (Black 2, Red 1)
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]][.//div[@col-id="qty" and contains(.,"1.00")]]', { note: 'The qty window opens again with the variant rows (Black 2, Red 1)' });
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]][.//div[@col-id="qty" and contains(.,"2.00")]]');
  // Esc back to the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Line 1: QA_Shirt qty 3.00 rate 320.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"3.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"320.00")]]');
  // amount 960.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"960.00")]]');
  // Line qty is not 5: it stays the variant sum, so the mismatch cannot be saved
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"5.00")]', { note: 'Line qty is not 5: it stays the variant sum, so the mismatch cannot be saved' });
  await app.screenshot('TC_GARM_065');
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
