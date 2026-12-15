// TC_GRBI_291: Sale Bill Free column appears when Sales Promotions = Yes even if Free Quantity Required in Sale = No
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, settings, schemes, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Free Quantity Required in Sale (CR 188) = No; Sales Promotions (CR 4161) = Yes
//   - Manual steps: Open Sale > Bill -> Create -> look at the item grid columns
//   - KB: business-config-integration.md CFG-01 (Sale 'free' column visible only if freeQtyConditionOnSale and not chemist, or Sales Promotions = T; P:6865-6876, P:6782)
// Expected:
//   - The Free column is visible in the sale item grid
// Destructive: yes
// spec-hash: 45498011dd5873b1
import { test, expect } from '../../lib/fixtures';

test('Sale Bill Free column appears when Sales Promotions = Yes even if Free Quantity… → in QA Billing General → set Free Quantity Required in Sale = No → The Free column is visible in the sale item grid', { tag: ['@TC_GRBI_291', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_291', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Free Quantity Required in Sale = No', 'Sales Promotions = Yes'] });
  // Precondition: Free Quantity Required in Sale = No
  await app.ensureSetting('Free Quantity Required in Sale = No', { optionalEnv: true });
  // Precondition: Sales Promotions = Yes
  await app.ensureSetting('Sales Promotions = Yes', { optionalEnv: true });
  // CR 188 = No
  await app.setSetting('Free Quantity Required in Sale = No');
  // CR 4161 = Yes
  await app.setSetting('Sales Promotions = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Free column shown (Sales Promotions = Yes)
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][@col-id="free"]');
  await app.screenshot('TC_GRBI_291');
  await app.cleanup(async () => {
    // Close any open list
    await app.press('Escape', { optional: true });
    await app.sleep(1, { optional: true });
    // Esc Close the bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    // Exit without saving: Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2, { optional: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2, { optional: true });
  });
});
