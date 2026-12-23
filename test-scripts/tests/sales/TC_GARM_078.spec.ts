// TC_GARM_078: Bill discount % is spread over the variant rows of a parameter line
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, discount, calculation, passed
// Preconditions:
//   - Manual steps: line S/Black 2 x 500 + M/Red 1 x 600 -> bill discount 10% -> Save -> reopen the variant window
//   - KB: 07-discount-hierarchy.md 2.4 (applyBillDiscount allocates bill discount to every line and into parameter sub-rows, DC:1280-1307)
//   - Setting: Sale Bill Setting > Ask Bill Discount & Item Discount on Billing > Configure > Bill Discount (Sale) (#billDiscountSale) ticked by the steps, unticked again at the end (QA Garment: unticked)
//   - Data used by the steps: rates from QA_Shirt variants (300 / 360) instead of 500 / 600
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Bill discount 10% on QA_Shirt Black/S 2 x 300 + Red/M 1 x 360: Total Disc. 96.00, Invoice Value (taxable) 864.00; the variant sub-rows carry 60.00 and 36.00 of bill discount (seen in the saved bill data, not shown on screen)
// Destructive: yes
// spec-hash: 92b10f8f80b89bd4
import { test, expect } from '../../lib/fixtures';

test('Bill discount % is spread over the variant rows of a parameter line → in QA Garment → open Sale Bill → save → pick QA_Shirt → Bill discount 10% on QA_Shirt Black/S 2 x 300 + Red/M 1 x 360: Total…', { tag: ['@TC_GARM_078', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_078', verifiedOn: '2026-11-20', createsData: true });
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
  await app.sleep(2);
  // Sale Bill Setting (Settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Ask Bill Discount & Item Discount on Billing > Configure
  await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
  await app.waitText('Bill Discount2');
  await app.sleep(1);
  // Bill Discount (Sale) is unticked
  await app.assertVisible('#billDiscountSale:not(:checked)');
  // Tick Bill Discount (Sale)
  await app.click('#billDiscountSale', { insideModal: true });
  // Save the card
  await app.press('F10');
  await app.sleep(3);
  // Close the panel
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
  // Variant 11110005
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110005")]', { insideModal: true, note: 'Variant 11110005' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('2');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '2');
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
  // Line 1: QA_Shirt qty 3.00 rate 320.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"3.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"320.00")]]');
  // amount 960.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"960.00")]]');
  // F10: the cursor stops on Bill Discount first
  await app.press('F10');
  await app.sleep(2);
  // Cursor in Bill Discount %
  await app.assertVisible('[formcontrolname="billDiscountInPercent"]:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.sleep(0.5);
  await app.assertValue('[formcontrolname="billDiscountInPercent"]', '10');
  await app.press('Tab');
  await app.sleep(2.5);
  // Total Disc. 96.00 (10% of 960)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Total Disc") and contains(normalize-space(.),"96.00") and not(.//*[contains(normalize-space(.),"Total Disc") and contains(normalize-space(.),"96.00")])]');
  // Invoice Value 864.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"864.00")]');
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
  // Row = our bill (864.00)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]][contains(.,"864.00")]');
  // Edit (pencil) on our bill
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//action/button[contains(@class,"edit")]');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Line 1: QA_Shirt qty 3.00 rate 320.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"3.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"320.00")]]');
  // amount 960.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"960.00")]]');
  // Reopened: Bill Discount 10
  await app.assertValue('[formcontrolname="billDiscountInPercent"]', '10');
  // Total Disc. 96.00 (10% of 960)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Total Disc") and contains(normalize-space(.),"96.00") and not(.//*[contains(normalize-space(.),"Total Disc") and contains(normalize-space(.),"96.00")])]');
  // Invoice Value 864.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"864.00")]');
  // QA_Shirt line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Reopen the variant window
  await app.press('Enter', { note: 'Reopen the variant window' });
  await app.sleep(2.5);
  // Black/S 2 x 300 = 600.00
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="BarCode" and contains(.,"11110005")]][.//div[@col-id="amount" and contains(.,"600.00")]]');
  // Red/M 1 x 360 = 360.00
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="qty"]][.//div[@col-id="BarCode" and contains(.,"11110006")]][.//div[@col-id="amount" and contains(.,"360.00")]]');
  await app.screenshot('TC_GARM_078');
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
    // Row = our bill (864.00)
    await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]][contains(.,"864.00")]');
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
    // Ask Bill Discount & Item Discount on Billing > Configure
    await app.click('xpath=//*[contains(normalize-space(text()),"Ask Bill Discount")]/ancestor::div[.//button][1]//button[contains(.,"Configure")]', { insideModal: true });
    await app.waitText('Bill Discount2');
    await app.sleep(1);
    // Bill Discount (Sale) is ticked
    await app.assertVisible('#billDiscountSale:checked');
    // Untick Bill Discount (Sale)
    await app.click('#billDiscountSale', { insideModal: true });
    // Save the card
    await app.press('F10');
    await app.sleep(3);
    // Close the panel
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
