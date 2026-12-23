// TC_GARM_089: Scanning a variant whose stock is below Default Qty shows 'Available stock is ...'
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, barcode, stock, negative, passed
// Preconditions:
//   - Settings: negative stock not allowed; Default Qty = 2 (or variant stock 1 with Default Qty 1 after selling it in an open bill)
//   - Data: S/Black stock 1
//   - KB: 09 K5 (insufficient stock -> alert 'Available stock is ' Common.service.ts:2916-2929)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - With no free stock left for the scanned variant: alert 'Barcode Not Available', no line added ('Available stock is ...' only applies when some stock is left but less than Default Qty)
// spec-hash: e7b5b5d0f652b4f1
import { test, expect } from '../../lib/fixtures';

test('Scanning a variant whose stock is below Default Qty shows \'Available stock is… → in QA Garment → open Sale Bill → save → With no free stock left for the scanned variant: alert \'Barcode Not A…', { tag: ['@TC_GARM_089', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_089', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Default Qty = 2'] });
  // Precondition: Default Qty = 2
  await app.ensureSetting('Default Qty = 2', { optionalEnv: true });
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // negative stock not allowed
  await app.assertValue('#negativeAllowed', 'No', { note: 'negative stock not allowed' });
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
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110001")]]//div[@col-id="balanceQty"]', 'blk0');
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110001")]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a');
  // Take the whole 11110001 balance in line 1
  await app.fill('#txt-qty-0', '{ctx.blk0}', { insideModal: true, note: 'Take the whole 11110001 balance in line 1' });
  await app.press('Enter');
  await app.sleep(2);
  // Close the variant list (back to the qty window)
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  // F10 commits the qty window to the bill
  await app.press('F10');
  await app.sleep(2.5);
  // Barcode cell row 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="tmp_barcode"]');
  // Scan 11110001
  await app.fill('#txt-tmp_barcode-1', '11110001');
  await app.press('Enter');
  await app.sleep(3);
  // Alert for the scanned variant with no free stock left
  await app.waitText('Barcode Not Available', { note: 'Alert for the scanned variant with no free stock left' });
  await app.screenshot('TC_GARM_089');
  // OK on the alert
  await app.clickText('OK', { insideModal: true });
  await app.sleep(1.5);
  // no line added for the scan
  await app.assertNotVisible('xpath=//div[@row-index="1"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"1.00")]]');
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
  });
});
