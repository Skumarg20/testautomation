// TC_GRBI_297: Barcode/Parameter wise Discount offers Barcode and Sr. No.; No Scheme offers Item and Barcode
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:grocery, trade:billing, schemes, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: F2 on Sales Promotions -> Scheme Type = Barcode/Parameter wise Discount -> open Selection Criteria; repeat with No Scheme
//   - KB: KBM 6.2 OnSchemeTypeChange (type 7 -> 7,8; type 8 -> 1,7)
// Expected:
//   - Barcode/Parameter wise Discount: Barcode, Sr. No.
//   - No Scheme: Item, Barcode
// Destructive: yes
// spec-hash: 4151348a0b5bfe0d
import { test, expect } from '../../lib/fixtures';

test('Barcode/Parameter wise Discount offers Barcode and Sr. No.; No Scheme offers It… → in QA Grocery → set Sales Promotions = Yes → Barcode/Parameter wise Discount: Barcode, Sr. No.', { tag: ['@TC_GRBI_297', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_297', createsData: false });
  await app.useCompany('QA Grocery');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Master > Sales Promotions needs this (runner restores)
  await app.setSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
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
  await app.select('#ddlSchemeType', 'Barcode/Parameter wise Discount');
  await app.sleep(2);
  // Barcode/Parameter wise: Barcode, Sr. No.
  await app.assertOptions('#ddlSelectionCriteria', 'Barcode | Sr. No.');
  await app.select('#ddlSchemeType', 'No Scheme');
  await app.sleep(2);
  // No Scheme: Item, Barcode
  await app.assertOptions('#ddlSelectionCriteria', 'Item | Barcode');
  await app.screenshot('TC_GRBI_297');
  await app.cleanup(async () => {
    // Close without saving
    await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
