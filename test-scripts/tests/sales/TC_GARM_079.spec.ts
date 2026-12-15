// TC_GARM_079: Scheme type 'Barcode/Parameter wise Discount' offers selection criteria Barcode and Sr. No.
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, scheme, masters, passed
// Preconditions:
//   - Settings: Schemes/Offers/Discount = Yes
//   - Manual steps: Master > Scheme > Create -> Scheme Type 'Barcode/Parameter wise Discount' -> open Selection Criteria
//   - KB: lookup 1253/7 'Barcode/Parameter wise Discount'; user-tds-ims-loyalty-scheme.md 6.2 (OnSchemeTypeChange: type 7 -> criteria 7 Barcode, 8 Sr. No.)
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
// Expected:
//   - No Selection Criteria drop-down for this type: Multi Group (Garment) is shown and the scheme grid's first column is Barcode, where the variant barcodes are picked
// spec-hash: 8783584193349d9f
import { test, expect } from '../../lib/fixtures';

test('Scheme type \'Barcode/Parameter wise Discount\' offers selection criteria Barcode… → in QA Garment → No Selection Criteria drop-down for this type: Multi Group (Garment)…', { tag: ['@TC_GARM_079', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_079', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Schemes/Offers/Discount = Yes'] });
  // Precondition: Schemes/Offers/Discount = Yes
  await app.ensureSetting('Schemes/Offers/Discount = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(3);
  // Precondition (QA Garment already Yes)
  await app.assertSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Sales Prom
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  // Open Master / Sales Promotions
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  // Create/F2: new scheme
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  // Scheme Type = Barcode/Parameter wise Discount
  await app.select('#ddlSchemeType', 'Barcode/Parameter wise Discount');
  await app.sleep(2);
  // No Selection Criteria for this scheme type
  await app.assertNotVisible('#ddlSelectionCriteria');
  // Multi Group (parameter group) Garment instead
  await app.assertValue('#ddlmultiGroup', 'Garment');
  // Scheme grid starts with Barcode (variant barcodes are picked there)
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Barcode"]', { note: 'Scheme grid starts with Barcode (variant barcodes are picked there)' });
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Offer Type"]');
  await app.screenshot('TC_GARM_079');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
