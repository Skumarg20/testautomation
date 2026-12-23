// TC_CSAL_058: Round off = No leaves paise in the invoice value
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, roundoff, passed
// Preconditions:
//   - Settings: Round off Required in Sale? = No
//   - Data: bill total 100.37
//   - KB: sales-purchase/08 D1 (roundofftax runs only when SaleRoundoff != 0)
//   - Control Room 'Round off Required in Sale?' options are Auto / Upper / Lower / None; 'No' = None (QA Grocery default Auto; steps set None and put Auto back)
//   - Bill total 100.37 made by typing rate 100.37 for QA_Item_GST12 x1 (no tax in this GST-unregistered company)
// Expected:
//   - Invoice value 100.37, no Round Off line
// Destructive: yes
// spec-hash: 360d3225c3119ea1
import { test, expect } from '../../lib/fixtures';

test('Round off = No leaves paise in the invoice value → in QA Grocery → set Round off Required in Sale? = None → set Round off Required in Sale? = Auto → Invoice value 100.37, no Round Off line', { tag: ['@TC_CSAL_058', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_058', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Round off Required in Sale? = No'] });
  // Precondition: Round off Required in Sale? = No
  await app.ensureSetting('Round off Required in Sale? = No', { optionalEnv: true });
  // Round off = No (None)
  await app.setSetting('Round off Required in Sale? = None');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('.', { target: '#txt-salePurchaseRate-0' });
  await app.press('3', { target: '#txt-salePurchaseRate-0' });
  await app.press('7', { target: '#txt-salePurchaseRate-0' });
  // Rate 100.37
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(2);
  // Invoice Value 100.37 (paise kept)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"100.37")]');
  // No Round Off line
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Round Off") or contains(normalize-space(text()),"Round off")]');
  await app.screenshot('TC_CSAL_058');
  await app.cleanup(async () => {
    // Clean-up: close a popup or the bill
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Leave the unsaved bill
    await app.press('Alt+h');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put the setting back
    await app.setSetting('Round off Required in Sale? = Auto');
  });
});
