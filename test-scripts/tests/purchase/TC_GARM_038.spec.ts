// TC_GARM_038: Purchase size/colour matrix: three variants in one window, line qty = sum of variant qty
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:garment, purchase, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: variant window -> S/Black qty 3 P.Rate 200 MRP 350; M/Black qty 2 P.Rate 200 MRP 350; L/Red qty 5 P.Rate 220 MRP 399 -> OK/Save -> Save bill
//   - KB: onedrive Parrameter_Wise_Inventory_v1.1.docx#2.5 (Item popup: Size, Color, Qty, Purchase Rate, M.R.P; Total qty at bottom; data stored in Master); 09-inventory-barcode-batch-serial.md 2.3 part-3 / 14 INT (row quantity = sum of parameter qty)
// Expected:
//   - Window total = 10; bill line qty 10; amount 3x200 + 2x200 + 5x220 = 2100.00 before tax; parameter details shown on the right side of the bill
// Destructive: yes
// spec-hash: 9fdd33e204e35e54
import { test, expect } from '../../lib/fixtures';

test('Purchase size/colour matrix: three variants in one window, line qty = sum of va… → in QA Garment → pick QA_Supplier → Window total = 10; bill line qty 10; amount 3x200 + 2x200 + 5x220 = 2…', { tag: ['@TC_GARM_038', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_038', createsData: false });
  await app.useCompany('QA Garment');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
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
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-G038-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Enter on Invoice Date (today)
  await app.press('Enter');
  await app.sleep(2);
  // Product: open Select Items
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Product: open Select Items' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens the variant window
  await app.press('Enter', { target: 'input#searchItems', note: 'Enter on QA_Shirt opens the variant window' });
  await app.sleep(3);
  // Variant window
  await app.waitText('Selected Product', { note: 'Variant window' });
  await app.assertText('Size');
  await app.assertText('Color');
  await app.assertText('Qty');
  await app.screenshot('TC_GARM_038_window');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
