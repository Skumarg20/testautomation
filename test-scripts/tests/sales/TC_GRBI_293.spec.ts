// TC_GRBI_293: Item Discount column appears with Sales Promotions = Yes although Ask Item Discount on Billing is off
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, settings, schemes, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Ask Item Discount on Billing (CR 208) = No; Sales Promotions (CR 4161) = Yes
//   - Manual steps: Open Sale > Bill -> Create -> look at the item grid columns
//   - KB: business-config-integration.md CFG-03 (discount1/discount1value visible when Item Discount Applicable in Y,S and Ask Item Discount on Billing, or Promotions T)
// Expected:
//   - Discount % / discount value columns are visible so that scheme discounts can be shown on the line
// Destructive: yes
// spec-hash: 03843eed08743962
import { test, expect } from '../../lib/fixtures';

test('Item Discount column appears with Sales Promotions = Yes although Ask Item Disc… → in QA Grocery → set Sales Promotions = Yes → Discount % / discount value columns are visible so that scheme discou…', { tag: ['@TC_GRBI_293', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_293', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['Ask Item Discount on Billing = No', 'Sales Promotions = Yes'] });
  // Precondition: Ask Item Discount on Billing = No
  await app.ensureSetting('Ask Item Discount on Billing = No', { optionalEnv: true });
  // Precondition: Sales Promotions = Yes
  await app.ensureSetting('Sales Promotions = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // CR 4161 = Yes
  await app.setSetting('Sales Promotions = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Fresh sale bill (uses the new settings)
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Disc % column shown with Sales Promotions = Yes
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and @col-id="discount1"]');
  await app.screenshot('TC_GRBI_293');
  // Close the bill without saving
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  });
});
