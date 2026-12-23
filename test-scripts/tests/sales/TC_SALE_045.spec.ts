// TC_SALE_045: Modify Sale Challan (increase qty)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-002 (Stock row 3)
//   - Group: Stock effect
//   - Manual steps: Edit existing Challan, increase qty
//   - Needs: any trade
//   - Settings: Sale Challan = Yes (Control Room; was No, set by the steps and put back to No at the end - a failed run leaves it Yes)
//   - Data: QA_Item_GST5 (non-batch), Cash Account; stock is read at run time (Item List), the challan uses rate 41 so its amount (82.00 -> 205.00) identifies it in the list
// Expected:
//   - Additional stock is deducted
// Known issue: yes
// Destructive: yes
// spec-hash: 482fa823bd8758c6
import { test, expect } from '../../lib/fixtures';

test('Modify Sale Challan (increase qty) → in QA Automobile → set Sale Challan = Yes → pick QA_Item_GST5 → save → set Sale Challan = No → Additional stock is deducted', { tag: ['@TC_SALE_045', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_045', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Sale Challan = Yes'] });
  // Precondition: Sale Challan = Yes
  await app.ensureSetting('Sale Challan = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Shows Sale > Challan and Alt+C (was No)
  await app.setSetting('Sale Challan = Yes');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Search QA_Item_GST5
  await app.fill('placeholder=Search here..', 'QA_Item_GST5');
  await app.sleep(3);
  await app.waitText('QA_Item_GST5');
  // Stock of QA_Item_GST5 before the challan
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST5"]]//div[@col-id="Opening"]', 's0', { note: 'Stock of QA_Item_GST5 before the challan' });
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New sale challan (Alt+C)
  await app.press('Alt+C');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // If the list is still open, Enter on the found item
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space(.)="QA_Item_GST5"]', optional: true });
  await app.sleep(2, { optional: true });
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 41 (distinct amount 82.00 to find the challan in the list)
  await app.fill('#txt-salePurchaseRate-0', '41', { insideModal: true });
  await app.assertValue('#txt-salePurchaseRate-0', '41');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Invoice value 82.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"82.00")]');
  // Save the challan
  await app.press('F10');
  await app.waitText('Sale Challan Saved Successfully');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the next empty challan
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Search QA_Item_GST5
  await app.fill('placeholder=Search here..', 'QA_Item_GST5');
  await app.sleep(3);
  await app.waitText('QA_Item_GST5');
  // Challan of 2 reduced the stock by 2
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST5"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s0-2}"]', { note: 'Challan of 2 reduced the stock by 2' });
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Purchase (folds Sale)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale > Challan (list)
  await app.click('xpath=//a[starts-with(@id,"menu-2-1-") and @title="Challan"]');
  await app.waitText('Sale Challan List');
  await app.sleep(3);
  await app.waitText('82.00');
  // Modify the 82.00 challan (pencil)
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and contains(.,"Cash Account")]][.//div[@col-id="totaliteminvoice" and contains(.,"82.00")]])[1]//button[contains(@class,"edit")]');
  await app.waitText('QA_Item_GST5');
  await app.sleep(3);
  // Qty cell of the line
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]');
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+a');
  // Increase qty 2 -> 5
  await app.press('5');
  await app.sleep(0.5);
  await app.assertValue('#txt-quantity-0', '5');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Challan value now 5 x 41 = 205.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"205.00")]');
  // Save the modified challan
  await app.press('F10');
  // App confirms the update
  await app.waitText('Sale Challan Updated Successfully');
  await app.screenshot('TC_SALE_045_8808');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Search QA_Item_GST5
  await app.fill('placeholder=Search here..', 'QA_Item_GST5');
  await app.sleep(3);
  await app.waitText('QA_Item_GST5');
  // After the modify the stock is 5 below the start: the extra 3 were deducted
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST5"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s0-5}"]', { note: 'After the modify the stock is 5 below the start: the extra 3 were deducted' });
  await app.cleanup(async () => {
    // Dashboard (Alt+H)
    await app.press('Alt+H');
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: Purchase (folds Sale)
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Side menu: Sale
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
    await app.sleep(2);
    // Sale > Challan (list)
    await app.click('xpath=//a[starts-with(@id,"menu-2-1-") and @title="Challan"]');
    await app.waitText('Sale Challan List');
    await app.sleep(3);
    await app.waitText('205.00');
    // The test challan (205.00) is the row acted on
    await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and contains(.,"Cash Account")]][.//div[@col-id="totaliteminvoice" and contains(.,"205.00")]])[1]//div[@col-id="totaliteminvoice" and contains(.,"205.00")]');
    // Focus the test challan row first (row menu acts on the focused row)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and contains(.,"Cash Account")]][.//div[@col-id="totaliteminvoice" and contains(.,"205.00")]])[1]//div[@col-id="totaliteminvoice"]');
    // Row menu of the test challan
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and contains(.,"Cash Account")]][.//div[@col-id="totaliteminvoice" and contains(.,"205.00")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
    await app.sleep(2);
    // Delete
    await app.click('xpath=//*[normalize-space()="Delete" and not(*[normalize-space()="Delete"])]', { insideModal: true });
    await app.waitText('Do you want to delete this');
    // Yes, delete
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
    // Dashboard (Alt+H)
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Item list (Alt+I)
    await app.press('Alt+I');
    await app.waitText('Total no of items');
    await app.sleep(3);
    // Search QA_Item_GST5
    await app.fill('placeholder=Search here..', 'QA_Item_GST5');
    await app.sleep(3);
    await app.waitText('QA_Item_GST5');
  });
  // Challan deleted: stock back to the start
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST5"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s0+0}"]', { note: 'Challan deleted: stock back to the start' });
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.waitText('Net Sale');
    // Put the setting back
    await app.setSetting('Sale Challan = No');
  });
});
