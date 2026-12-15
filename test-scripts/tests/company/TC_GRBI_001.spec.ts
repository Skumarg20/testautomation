// TC_GRBI_001: New Supermarket/Grocery company has 'Default Billing Rate' (CR 4113) = M.R.P.
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:grocery, settings, default, hand-written, not-run-yet
// Preconditions:
//   - Data: create a new company with Business Type = Supermarket/Grocery (Kirana)
//   - Manual steps: Open Control Room > Sale > Default Billing Rate
//   - KB: registry setting 4113 (live ProfileMaster: business type 5, 17 = ^^^^^^3); lookup type 1085 DefaultBillingRate (3 = M.R.P., 5 = A-Rate)
// Expected:
//   - Default Billing Rate shows M.R.P. (value 3)
// Sources: backend/knowledge/control_room.yaml (Default Billing Rate / Calculation Type in Sale per trade); registry 4113 / 2354
// FIXME: Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default
import { test, expect } from '../../lib/fixtures';

test('New Supermarket/Grocery company Default Billing Rate → create company (Supermarket/Grocery) → Control Room Default Billing Rate = M.R.P.', { tag: ['@TC_GRBI_001', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default');
  app.meta({ id: 'TC_GRBI_001', createsData: false });
  await app.useCompany('QA GST Grocery');
  // The read step once a fresh company of the trade is allowed:
  await app.assertSetting('Default Billing Rate = M.R.P.');
});
