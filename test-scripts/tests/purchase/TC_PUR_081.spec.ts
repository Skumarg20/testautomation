// TC_PUR_081: Inclusive purchase: base = amount x 100/(100+slab)
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-17 (question)
// Expected:
//   - UNVERIFIED
// Destructive: yes
// spec-hash: 12c9f5ef9f6e1fd8
import { test, expect } from '../../lib/fixtures';

test('Inclusive purchase: base = amount x 100/(100+slab) → in QA GST Computer Hardware → set Calculation Type in Purchase = Inclusive → pick QA_Supplier → pick QA_Item_GST12 → UNVERIFIED', { tag: ['@TC_PUR_081', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_081', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  // CR 130 Inclusive (runner restores after the run)
  await app.setSetting('Calculation Type in Purchase = Inclusive');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-081-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Date: today
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2.5);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Free: none
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 112
  await app.fill('#txt-salePurchaseRate-0', '112', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc %: none
  await app.press('Enter');
  await app.sleep(1.5);
  // CGST 6.00 (112 incl. -> taxable 100)
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"6.00")][1]');
  // SGST 6.00
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"6.00")][1]');
  // Invoice Value 112.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"112.00")]');
  // Tax not added on top
  await app.assertNotVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"125.44")]');
  await app.screenshot('TC_PUR_081_qty1');
  // Open the item list on line 2
  await app.press('Space', { target: '#txt-itemLinkID-1', optional: true, note: 'Open the item list on line 2' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2.5);
  // Line 2 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="1"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-1' });
  // Qty 2
  await app.fill('#txt-quantity-1', '2', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1.5);
  // Free: none
  await app.press('Enter', { target: '#txt-free-1' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-1' });
  // Rate 112
  await app.fill('#txt-salePurchaseRate-1', '112', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.sleep(1.5);
  // Disc %: none
  await app.press('Enter');
  await app.sleep(1.5);
  // CGST 18.00 for total qty 3
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"18.00")][1]');
  // SGST 18.00
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"18.00")][1]');
  // Invoice Value 336.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"336.00")]');
  await app.screenshot('TC_PUR_081_qty3');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
