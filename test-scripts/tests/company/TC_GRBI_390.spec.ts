// TC_GRBI_390: New Supermarket/Grocery company is seeded with the Supermarket Control Room profile
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:grocery, settings, positive, hand-written, not-run-yet
// Preconditions:
//   - Settings: none (fresh company)
//   - Data: a new test company QA_Grocery with Business Type 'Supermarket/Grocery' (only where company creation is allowed)
//   - Manual steps: Create the company -> open Control Room -> read the values listed in expected
//   - KB: margerpdal/MargDBManager.cs:1765-1811 CreateCompanyPawerDataTradewise; registry settings 2370, 208, 207, 4031, 4032, 5, 4113 (migrationXml businesstype 17)
// Expected:
//   - Ask Party in Retail Billing = Don't Ask (raw ^^^^^^0)
//   - Ask Item Discount on Billing (sale) = No (F), Sale bill discount (207) = Yes (T)
//   - Purchase: Ask Item Discount on Billing-Purchase (4031) = Yes, Ask Bill Discount in Amount-Purchase (4032) = Yes
//   - Salt Master (5) = No; Default Billing Rate (4113) = value 3
// Sources: MargDBManager.cs:1765-1811 CreateCompanyPawerDataTradewise; backend/knowledge/control_room.yaml
// FIXME: Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default
import { test, expect } from '../../lib/fixtures';

test('New Supermarket/Grocery company profile → create QA_Grocery (Supermarket/Grocery) → Control Room: Ask Party in Retail Billing = Don\'t Ask, Salt Master = No, Default Billing Rate = M.R.P., purchase discounts Yes', { tag: ['@TC_GRBI_390', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default');
  app.meta({ id: 'TC_GRBI_390', createsData: false });
  await app.useCompany('QA GST Grocery');
  await app.assertSetting('Ask Party in Retail Billing #1 = Don\'t Ask');
  await app.assertSetting('Salt Master = No');
  await app.assertSetting('Default Billing Rate = M.R.P.');
});
