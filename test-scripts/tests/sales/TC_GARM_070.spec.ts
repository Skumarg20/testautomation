// TC_GARM_070: Edit a saved sale - remove one variant row, its stock returns
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, edit, stock, passed
// Preconditions:
//   - Data: saved sale S/Black x1 + M/Red x1
//   - Manual steps: open bill -> variant window -> delete M/Red -> Save
//   - KB: transaction-flow.md 7g (existing bill: removed row ActionType Delete, isDelete 1)
//   - Data used by the steps: today's cash bill QA_Shirt Black/S 11110005 x1 + Red/M 11110006 x1
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - M/Red stock +1; bill total reduced by the M/Red amount; party ledger reduced
// Destructive: yes
// spec-hash: 76d6a67d1c58b6ee
import { test, expect } from '../../lib/fixtures';

test('Edit a saved sale - remove one variant row, its stock returns → in QA Garment → open Sale Bill → pick QA_Shirt → save → M/Red stock +1; bill total reduced by the M/Red amount; party ledger…', { tag: ['@TC_GARM_070', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_070', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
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
  // Black/S 11110005 balance before
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110005")]]//div[@col-id="balanceQty"]', 'b0', { note: 'Black/S 11110005 balance before' });
  // Red/M 11110006 balance before
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110006")]]//div[@col-id="balanceQty"]', 'r0', { note: 'Red/M 11110006 balance before' });
  // Variant 11110005
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110005")]', { insideModal: true, note: 'Variant 11110005' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '1');
  await app.press('Enter');
  await app.sleep(2);
  // Variant 11110006
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110006")]', { insideModal: true, note: 'Variant 11110006' });
  await app.press('Enter');
  await app.sleep(1.5);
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
  // Line 1: QA_Shirt qty 2.00 rate 330.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"2.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"330.00")]]');
  // amount 660.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"660.00")]]');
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
  // GST Invoice List
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(4);
  // Focus our bill row
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="{ctx.bno}"]');
  await app.sleep(1.5);
  // Row = our bill (660.00)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]][contains(.,"660.00")]');
  // Edit (pencil) on our bill
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//action/button[contains(@class,"edit")]');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // QA_Shirt line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Enter reopens the variant (qty) window
  await app.press('Enter', { note: 'Enter reopens the variant (qty) window' });
  await app.sleep(2.5);
  // Variant window: Red/M 11110006 qty 1
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="BarCode" and contains(.,"11110006")]][.//div[@col-id="qty" and contains(.,"1.00")]]', { note: 'Variant window: Red/M 11110006 qty 1' });
  // Delete the Red/M row
  await app.click('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="BarCode" and contains(.,"11110006")]]//div[@col-id="action"]//button', { insideModal: true });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Red/M row gone
  await app.assertNotVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="BarCode" and contains(.,"11110006")]]');
  // F10 commits
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 1.00 rate 300.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"300.00")]]');
  // amount 300.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"300.00")]]');
  // Invoice Value 300.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"300.00")]');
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
  // GST Invoice List
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(4);
  // Focus our bill row
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="{ctx.bno}"]');
  await app.sleep(1.5);
  // Row = our bill (300.00)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]][contains(.,"300.00")]');
  // Bill total reduced by the Red/M amount (660 -> 300)
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]][contains(.,"660.00")]');
  await app.press('Alt+h');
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
  // Red/M 11110006 stock back to its balance before the bill (+1)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110006")]]//div[@col-id="balanceQty"][contains(.,"{ctx.r0}")]', { note: 'Red/M 11110006 stock back to its balance before the bill (+1)' });
  // Black/S 11110005 still sold (before - 1)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110005")]]//div[@col-id="balanceQty"][contains(.,"{ctx.b0-1}")]');
  await app.screenshot('TC_GARM_070');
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
    // Row = our bill (300.00)
    await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]][contains(.,"300.00")]');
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
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
