// TC_GARM_064: Variant amount at save uses the rate column chosen by Default Billing Rate
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, calculation, settings, passed
// Preconditions:
//   - Settings: Default Billing Rate = Sale Rate (A-Rate), then M.R.P. (backup/restore)
//   - Data: variant S/Black MRP 350, Sale Rate 300
//   - Manual steps: sell S/Black x2 and save in each setting
//   - Answered from KB: Done improvement 'Parameter info window manage default billing rate setting in sale bill' (jira:MBC-7131) - the variant window itself follows Default Billing Rate; the setting lets the user bill at any product rate (MRP, Rate-A, B ...) (careportal:296813)
//   - KB: 09-inventory-barcode-batch-serial.md 2.3 part-3 (processout :17314 qty x element[rate column chosen by DefaultBillingRate]); jira:MBC-7131; careportal:296813
//   - Settings: bill Settings > Advance Setting > Default Billing Rate = A-Rate, then M.R.P. (the steps put A-Rate back)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - A-Rate: variant rate 400.00, amount 800.00; M.R.P.: variant rate 450.00 (its MRP), amount 900.00; the saved bills keep those amounts (QA_Shirt Blue/L x2)
// Destructive: yes
// spec-hash: f3d1f4be992c8bbe
import { test, expect } from '../../lib/fixtures';

test('Variant amount at save uses the rate column chosen by Default Billing Rate → in QA Garment → open Sale Bill → save → A-Rate: variant rate 400.00, amount 800.00; M.R.P.: variant rate 450…', { tag: ['@TC_GARM_064', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_064', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Default Billing Rate = Sale Rate'] });
  // Precondition: Default Billing Rate = Sale Rate
  await app.ensureSetting('Default Billing Rate = Sale Rate', { optionalEnv: true });
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting (Settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Default Billing Rate = A-Rate
  await app.select('#DefaultBillingRate', 'A-Rate');
  await app.sleep(1);
  await app.assertValue('#DefaultBillingRate', 'A-Rate');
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
  // Variant Blue
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Blue"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Blue' });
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
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 2.00 rate 400.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"2.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"400.00")]]');
  // amount 800.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"800.00")]]');
  // Invoice Value 800.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"800.00")]');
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
  // Sale Bill Setting (Settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Default Billing Rate = M.R.P.
  await app.select('#DefaultBillingRate', 'M.R.P.');
  await app.sleep(1);
  await app.assertValue('#DefaultBillingRate', 'M.R.P.');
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
  // Variant Blue
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Blue"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Blue' });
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
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Line 1: QA_Shirt qty 2.00 rate 450.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"2.00")]][.//div[@col-id="salePurchaseRate" and contains(.,"450.00")]]');
  // amount 900.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount" and contains(.,"900.00")]]');
  // Invoice Value 900.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"900.00")]');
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
  // Saved A-Rate bill: 800.00
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"Cash Account")][contains(.,"800.00")]');
  // Saved M.R.P. bill: 900.00
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"Cash Account")][contains(.,"900.00")]');
  await app.screenshot('TC_GARM_064');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    // Sale > Bill > + (new bill)
    await app.openScreen('sale_bill');
    await app.waitText('Invoice Value');
    await app.sleep(4);
    // Sale Bill Setting (Settings icon)
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    await app.clickText('Advance Setting', { insideModal: true });
    // Default Billing Rate = A-Rate
    await app.select('#DefaultBillingRate', 'A-Rate');
    await app.sleep(1);
    await app.assertValue('#DefaultBillingRate', 'A-Rate');
    // Close the panel (applies)
    await app.press('Escape');
    await app.sleep(3);
    // Close the empty bill
    await app.clickText('Close');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
