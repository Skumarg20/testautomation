// TC_GARM_084: Sale bill print with a parameter template shows Size / Color per line
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:garment, sales, print, passed
// Preconditions:
//   - Data: saved sale with QA_Shirt S/Black + M/Red
//   - Manual steps: Print / Preview -> choose a parameter-page format (library TC_SALE checklist names a 'Parameter Page' format) -> preview only
//   - Answered from KB: the parameter-wise invoice format is the 'Parameter-Page' template - Utilities & Tools > Invoice Template -> module 'Sale Bill' -> 'Parameter-Page' -> 'Set As Default' makes the Parameter wise Invoice Format the default (careportal:308450)
//   - KB: test-cases/library/sales.yaml checklist (print formats incl. Parameter Page); careportal:308450
//   - Format: Sale Bill print popup > Select Format = Para-Serial-Page (QA Garment default)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - With 'Parameter-Page' (set as default for Sale Bill, or chosen at print) the preview shows the variant details (Size / Color) per line
// Destructive: yes
// spec-hash: a4cf488661bbb15c
import { test, expect } from '../../lib/fixtures';

test('Sale bill print with a parameter template shows Size / Color per line → in QA Garment → open Sale Bill → pick QA_Shirt → save → With \'Parameter-Page\' (set as default for Sale Bill, or chosen at pri…', { tag: ['@TC_GARM_084', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_084', verifiedOn: '2026-11-20', createsData: true });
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
  // Saved: Print popup
  await app.waitText('Select Format');
  // Format = Para-Serial-Page (the parameter-wise sale bill template)
  await app.assertValue('xpath=(//ngb-modal-window)[last()]//select[@id=\'format\']', 'Para-Serial-Page');
  // Para-Serial-Page offered
  await app.assertOptions('xpath=(//ngb-modal-window)[last()]//select[@id=\'format\']', 'Para-Serial-Page');
  // F Preview (opens the PDF preview in a new browser tab)
  await app.click('xpath=(//ngb-modal-window)[last()]//button[starts-with(@id,"preview")]', { insideModal: true });
  await app.sleep(10);
  await app.screenshot('TC_GARM_084');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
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
  });
});
