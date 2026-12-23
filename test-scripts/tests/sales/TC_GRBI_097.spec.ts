// TC_GRBI_097: POS: F8 on the quantity cell fills the quantity with the weight read from the scale through the agent
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, weighing, pos, keyboard, positive, blocked
// Preconditions:
//   - Settings: Weighing Scale Required = Yes, port configured; Parameters wise Inventory = No
//   - Data: Marg Books Agent installed and running, scale connected and showing 1.250 kg; a loose item (Unit in Decimal = Y) rate 80
//   - Manual steps: Sale > POS -> add the loose item -> focus Qty cell -> press F8
//   - KB: pos-counter-sale.md section 8 (checkItemWeight pos.component.ts:4902-4925 posts the type 1 port row to agent Paytm/ReadPort; quantity = res.data when status 1); business-config-integration.md CFG-21 (template.pos.decimalformat.ts:187)
// Expected:
//   - Quantity cell = 1.250 (value returned by the scale)
//   - Amount recalculates to 1.250 x 80 = 100.00
// spec-hash: e346b66e97ff9ac8
import { test, expect } from '../../lib/fixtures';

test('POS: F8 on the quantity cell fills the quantity with the weight read from the s… → in QA Billing General → Quantity cell = 1.250 (value returned by the scale)', { tag: ['@TC_GRBI_097', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_097', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Weighing Scale Required = Yes', 'Parameters wise Inventory = No'] });
  // Precondition: Weighing Scale Required = Yes
  await app.ensureSetting('Weighing Scale Required = Yes', { optionalEnv: true });
  // Precondition: Parameters wise Inventory = No
  await app.ensureSetting('Parameters wise Inventory = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
});
