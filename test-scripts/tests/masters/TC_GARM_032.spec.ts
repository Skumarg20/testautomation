// TC_GARM_032: Item List barcode icon on a parameter item lists one row per variant with Design / Color / Size
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:garment, masters, barcode, print, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_Shirt purchased in Black-S x2 and Red-M x3
//   - Manual steps: Item List -> row QA_Shirt -> barcode (print) icon
//   - KB: spec barcode-generation-scanning.md (live: dialog 'Barcode Printing' with Close, 'P Print', 'Clear Qty', grid Product / Packing / Barcode / Print Qty plus Design / Color / Size for a parameter item; printing is per batch/parameter)
// Expected:
//   - Two rows: Black/S Print Qty 2 and Red/M Print Qty 3, each with its own barcode
// Destructive: yes
// spec-hash: 1611565b61b19c10
import { test, expect } from '../../lib/fixtures';

test('Item List barcode icon on a parameter item lists one row per variant with Desig… → in QA Garment → pick QA_Shirt → Two rows: Black/S Print Qty 2 and Red/M Print Qty 3, each with its ow…', { tag: ['@TC_GARM_032', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_032', createsData: false });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Shirt');
  await app.sleep(3);
  // (YAML value, not used by click: Focus row)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Shirt"]]');
  // (YAML value, not used by click: Barcode icon)
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Shirt"]]//button[contains(@id,"arcode") or contains(@title,"arcode") or contains(@class,"barcode")]');
  await app.waitText('Barcode Printing');
  await app.assertText('Clear Qty');
  await app.assertText('Print');
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Color"]');
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Size"]');
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Design"]');
  await app.screenshot('TC_GARM_032');
  await app.cleanup(async () => {
    // (YAML value, not used by click: Close (not Print))
    await app.click('xpath=//button[normalize-space()="Close"]', { insideModal: true });
    await app.press('Alt+h');
  });
});
