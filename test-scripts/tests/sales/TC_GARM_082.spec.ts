// TC_GARM_082: Fast Scanning (Ctrl+B) is available on the garment sale bill
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:garment, sales, barcode, keyboard, passed
// Preconditions:
//   - Manual steps: Sale > Bill > Create -> look for 'Fast Scanning (Ctrl+B)' -> Ctrl+B -> Esc
//   - KB: spec barcode-generation-scanning.md (live button 'Fast Scanning (Ctrl+B)'); barcode-components-analysis.md (BarcodeScanning: scan existing barcodes into a draft list then convert to a sale bill)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - Fast scanning opens; closing it returns to the bill without changes
// spec-hash: 720e5de09560fe95
import { test, expect } from '../../lib/fixtures';

test('Fast Scanning (Ctrl+B) is available on the garment sale bill → in QA Garment → open Sale Bill → Fast scanning opens; closing it returns to the bill without changes', { tag: ['@TC_GARM_082', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_082', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Garment');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Fast Scanning (Ctrl+B) button on the bill
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Fast Scanning")]');
  // Ctrl+B
  await app.press('Control+b');
  await app.sleep(2);
  // Search BarCode box opens with the cursor in it
  await app.assertVisible('#txtBarcode:focus');
  await app.assertText('Search BarCode');
  // Esc Stop Scanning button
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Stop Scanning")]');
  await app.screenshot('TC_GARM_082');
  // Esc stops scanning
  await app.press('Escape');
  await app.sleep(2);
  // scan box closed
  await app.assertNotVisible('#txtBarcode');
  // back to the bill
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Fast Scanning")]');
  // bill unchanged
  await app.assertText('Total : 0 Product');
  // Invoice Value 0.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"0.00")]');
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
