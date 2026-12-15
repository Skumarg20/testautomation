// TC_GARM_090: Scanning the barcode of a fully sold variant
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, barcode, stock, passed
// Preconditions:
//   - Data: M/Red barcode B2, stock 0
//   - Open question: live probe got 'Barcode Not Available' once and a load once for a stock-less item (spec D5); with balance 0 the procedure drops the row. Re-check 2026-11-17: no rule found; only support tickets (support:MB-37865 'Barcode Not Available' with stock present, support:MB-37405 zero-stock barcode views)
//   - KB: spec barcode-generation-scanning.md D5; 09 K5 (rows with balanceQty > 0 only)
//   - Data used by the steps: Red/M 11110002 sold out by a bill the steps save and delete
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Expected: 'Barcode Not Available' or the 'Available stock is 0' alert; no line added
// Destructive: yes
// spec-hash: d896106e9d970c24
import { test, expect } from '../../lib/fixtures';

test('Scanning the barcode of a fully sold variant → in QA Garment → open Sale Bill → pick QA_Shirt → save → Expected: \'Barcode Not Available\' or the \'Available stock is 0\' alert…', { tag: ['@TC_GARM_090', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_090', verifiedOn: '2026-11-20', createsData: true });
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
  // Red/M 11110002 balance
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110002")]]//div[@col-id="balanceQty"]', 'r0', { note: 'Red/M 11110002 balance' });
  // Variant 11110002
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110002")]', { insideModal: true, note: 'Variant 11110002' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  // Qty = the whole balance
  await app.fill('#txt-qty-0', '{ctx.r0}', { insideModal: true, note: 'Qty = the whole balance' });
  await app.press('Enter');
  await app.sleep(2);
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Line: Red/M x whole balance
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"{ctx.r0}")]]', { note: 'Line: Red/M x whole balance' });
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
  // Barcode cell row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan 11110002
  await app.fill('#txt-tmp_barcode-0', '11110002');
  await app.press('Enter');
  await app.sleep(3);
  // Alert for the sold-out variant barcode
  await app.waitText('Barcode Not Available', { note: 'Alert for the sold-out variant barcode' });
  await app.screenshot('TC_GARM_090');
  // OK on the alert
  await app.clickText('OK', { insideModal: true });
  await app.sleep(1.5);
  // no line added for the scan
  await app.assertNotVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]]');
  // Barcode cell row 1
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
  // 11110002 sold out: not in the variant list either
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110002")]', { note: '11110002 sold out: not in the variant list either' });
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
  });
});
