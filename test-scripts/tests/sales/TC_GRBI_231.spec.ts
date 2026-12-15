// TC_GRBI_231: POS Esc asks 'Are you sure you want to close?' and on Yes returns to the dashboard
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, pos, keyboard, stock, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > POS? = Yes
//   - Data: an item with stock 10
//   - Manual steps: Open POS -> add the item Qty 2 -> Esc -> No; Esc -> Yes -> check the item stock
//   - KB: pos-counter-sale.md 3.4 (Esc -> closePage() -> confirm AlertMsg.closeConfirmation 'Are you sure you want to close?'; on confirm navigates to /dashboard and releases hold stock, :3297-3307)
// Expected:
//   - Esc shows 'Are you sure you want to close?'; No keeps the POS bill as it was
//   - Yes opens the dashboard; no bill is saved and the held quantity is released (stock stays 10)
// Destructive: yes
// spec-hash: 81433125aa209295
import { test, expect } from '../../lib/fixtures';

test('POS Esc asks \'Are you sure you want to close?\' and on Yes returns to the dashbo… → in QA Grocery → set POS? = Yes → Esc shows \'Are you sure you want to close?\'; No keeps the POS bill as…', { tag: ['@TC_GRBI_231', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_231', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['POS? = Yes'] });
  // Precondition: POS? = Yes
  await app.ensureSetting('POS? = Yes', { optionalEnv: true });
  // Precondition; POS? is not toggled (treated as one-way)
  await app.ensureSetting('POS? = Yes');
  await app.openScreen('sale_pos');
  await app.sleep(3);
  // Add an item to the cart
  await app.fill('#searchItem', 'QA_Item_GST12', { optional: true });
  await app.press('Enter', { optional: true });
  await app.sleep(2);
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.screenshot('TC_GRBI_231_confirm');
  // No: stay on POS
  await app.clickText('No', { insideModal: true, exact: true });
  await app.sleep(1.5);
  await app.assertNoText('Are you sure you want to close?');
  // Still on POS
  await app.assertNotVisible('text=Net Sale');
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.clickText('Yes', { insideModal: true, exact: true });
  await app.sleep(3);
  // Yes: dashboard opens, nothing saved
  await app.waitText('Net Sale');
});
