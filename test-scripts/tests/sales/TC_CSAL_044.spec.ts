// TC_CSAL_044: Two bill discount slabs combine as 1-(1-d1)(1-d2) (10% + 10% = 19% effective)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, calculation, discount, passed
// Preconditions:
//   - Data: one item, amount 1000 after item discounts, 0% tax
//   - Manual steps: Sale > Bill -> item -> Tab -> bill discount 1 = 10, bill discount 2 = 10 -> Save
//   - KB: sales-purchase/06-calculation-engine CALC-009; 17-purchase-sale-entry-reference applyBillDiscount
//   - Sale Bill Setting > Ask Bill Discount & Item Discount on Billing > Configure > Bill Discount2 (Sale) ticked in the steps and unticked again at the end (QA Grocery default: unticked)
// Expected:
//   - Bill discount 1 = 100.00, bill discount 2 = 90.00, total 190.00 (19%); invoice 810.00
// Destructive: yes
// spec-hash: 06d491cd737d2ba4
import { test, expect } from '../../lib/fixtures';

test('Two bill discount slabs combine as 1-(1-d1)(1-d2) (10% + 10% = 19% effective) → in QA Grocery → save → pick QA_Item_GST12 → Bill discount 1 = 100.00, bill discount 2 = 90.00, total 190.00 (19%)…', { tag: ['@TC_CSAL_044', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_044', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Bill Discount & Item Discount on Billing > Configure
  await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
  await app.waitText('Bill Discount2');
  await app.sleep(1);
  // Tick Bill Discount2 (Sale)
  await app.click('#billdiscount2Sale', { insideModal: true });
  // Save the card
  await app.press('F10');
  await app.sleep(3);
  // Close the panel
  await app.press('Escape');
  await app.sleep(3);
  // Second bill discount box shown
  await app.assertVisible('[formcontrolname="billDiscountInPercent2"]');
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  await app.press('0', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 10
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  // Rate 100 (amount 1000)
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Customer Name
  await app.fill('[formcontrolname="PatientName"]', 'QA_BD044');
  // Bill discount 1
  await app.click('[formcontrolname="billDiscountInPercent"]');
  await app.press('Control+a', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.press('1', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.press('0', { target: '[formcontrolname="billDiscountInPercent"]' });
  // 10%
  await app.press('Enter');
  await app.sleep(1);
  // Cursor in bill discount 2
  await app.assertVisible('[formcontrolname="billDiscountInPercent2"]:focus');
  await app.press('Control+a', { target: '[formcontrolname="billDiscountInPercent2"]' });
  await app.press('1', { target: '[formcontrolname="billDiscountInPercent2"]' });
  await app.press('0', { target: '[formcontrolname="billDiscountInPercent2"]' });
  // 10%
  await app.press('Enter');
  await app.sleep(2);
  // Total Disc. 190.00 (100 + 90 = 19%)
  await app.assertVisible('xpath=//span[contains(text(),"Total Disc")][contains(.,"190.00")]');
  // Invoice Value 810.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"810.00")]');
  await app.screenshot('TC_CSAL_044');
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Bill Discount & Item Discount on Billing > Configure
  await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
  await app.waitText('Bill Discount2');
  await app.sleep(1);
  // Untick Bill Discount2 again (restore)
  await app.click('#billdiscount2Sale', { insideModal: true });
  // Save the card
  await app.press('F10');
  await app.sleep(3);
  // Close the panel
  await app.press('Escape');
  await app.sleep(3);
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
});
