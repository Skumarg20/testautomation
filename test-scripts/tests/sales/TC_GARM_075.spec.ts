// TC_GARM_075: Allow Negative Stock Billing = Yes lets a zero-stock variant be sold
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, stock, settings, passed
// Preconditions:
//   - Settings: Allow Negative Stock Billing = Yes (backup/restore)
//   - Data: M/Red stock 0
//   - Open question: getParamenterItemBarCode hides rows with balance 0 except some data types - does the variant list offer M/Red at all with negative allowed? (procedure has @negative parameter). Re-check 2026-11-17: no parameter-specific source; jira:MBC-18286 (Done) notes order-to-bill picks a 0-stock batch when negative is enabled (batch, not variant)
//   - KB: getParamenterItemBarCode parameters (@negative); 09 K5
//   - Setting: Sale Bill Setting > Advance Setting > Stock Negative allowed (#negativeAllowed) = Yes during the steps, No again at the end (QA Garment value No)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - With negative stock allowed a variant can be sold beyond its balance: Red/M sold at balance + 1 saves without a stock warning and its stock becomes -1.00 (variant list shows -1.00)
//   - A variant whose balance is exactly 0 is not listed in the variant window even with negative allowed (recorded, not asserted)
// Destructive: yes
// spec-hash: 456f6d77b33736b2
import { test, expect } from '../../lib/fixtures';

test('Allow Negative Stock Billing = Yes lets a zero-stock variant be sold → in QA Garment → open Sale Bill → pick QA_Shirt → save → With negative stock allowed a variant can be sold beyond its balance…', { tag: ['@TC_GARM_075', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_075', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Allow Negative Stock Billing = Yes', 'Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Allow Negative Stock Billing = Yes
  await app.ensureSetting('Allow Negative Stock Billing = Yes', { optionalEnv: true, note: 'Precondition: Allow Negative Stock Billing = Yes' });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Bill number
  await app.readValue('[formcontrolname="entryNo"]', 'bno');
  await app.sleep(2);
  // Sale Bill Setting (Settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Stock Negative allowed = Yes
  await app.select('#negativeAllowed', 'Yes', { note: 'Stock Negative allowed = Yes' });
  await app.sleep(1);
  await app.assertValue('#negativeAllowed', 'Yes');
  // Close the panel (applies)
  await app.press('Escape');
  await app.sleep(3);
  // First Barcode cell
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
  // Red/M 11110002 balance
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110002")]]//div[@col-id="balanceQty"]', 'r0', { note: 'Red/M 11110002 balance' });
  // Variant Red/M 11110002
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110002")]', { insideModal: true, note: 'Variant Red/M 11110002' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  // Qty = balance + 1
  await app.fill('#txt-qty-0', '{ctx.r0+1}', { insideModal: true, note: 'Qty = balance + 1' });
  await app.press('Enter');
  await app.sleep(2.5);
  // No 'Available Stock Is' warning (negative allowed)
  await app.assertNotVisible('xpath=//*[contains(normalize-space(.),"Available Stock Is")][not(*)]', { note: 'No \'Available Stock Is\' warning (negative allowed)' });
  // Variant list now shows Red/M 11110002 at -1.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110002")]]//div[@col-id="balanceQty"][contains(.,"-")][contains(.,"1.00")]', { note: 'Variant list now shows Red/M 11110002 at -1.00' });
  // Close the variant list
  await app.press('Escape', { note: 'Close the variant list' });
  await app.sleep(1.5);
  // Qty window keeps balance + 1
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="BarCode" and contains(.,"11110002")]][.//div[@col-id="qty" and contains(.,"{ctx.r0+1}")]]', { note: 'Qty window keeps balance + 1' });
  // F10 commits
  await app.press('F10');
  await app.sleep(2.5);
  // Line: QA_Shirt balance + 1 at 360.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"{ctx.r0+1}")]][.//div[@col-id="salePurchaseRate" and contains(.,"360.00")]]', { note: 'Line: QA_Shirt balance + 1 at 360.00' });
  // Save the bill
  await app.press('F10');
  await app.sleep(3);
  // Mode Of Payment SAVE, if it shows
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE" or normalize-space()="Save"]', { optional: true, insideModal: true });
  // Saved: print popup
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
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
  // After saving: Red/M 11110002 stock is -1.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110002")]]//div[@col-id="balanceQty"][contains(.,"-")][contains(.,"1.00")]', { note: 'After saving: Red/M 11110002 stock is -1.00' });
  await app.screenshot('TC_GARM_075');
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
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // GST Invoice List
    await app.press('Alt+m');
    await app.waitText('GST Invoice List');
    await app.sleep(4);
    // Focus our bill row
    await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="{ctx.bno}"]');
    await app.sleep(1.5);
    // Row = our bill (Cash Account)
    await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]][contains(.,"Cash Account")]');
    // Clean-up: three-dot menu of our bill
    await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(1);
    // Delete
    await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//*[contains(@class,"dropdown-item") and normalize-space()="Delete"]');
    await app.sleep(2);
    await app.waitText('Do you want to delete this');
    // Confirmation names our bill
    await app.assertText('{ctx.bno}');
    // Yes, delete
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    await app.waitText('GST Invoice List');
    await app.sleep(2);
    // Our bill is gone from the list
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]');
    await app.press('Alt+h');
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(2);
    // Sale > Bill > + (new bill)
    await app.openScreen('sale_bill');
    await app.waitText('Invoice Value');
    await app.sleep(4);
    // Close the Set Transaction Preferences popup and click the first Barcode cell
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
    // Sale Bill Setting (Settings icon)
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    // Stock Negative allowed = No
    await app.select('#negativeAllowed', 'No', { note: 'Stock Negative allowed = No' });
    await app.sleep(1);
    await app.assertValue('#negativeAllowed', 'No');
    // Close the panel (applies)
    await app.press('Escape');
    await app.sleep(3);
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
