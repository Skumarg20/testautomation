// TC_GRBI_002: New Billing [General] company has 'Default Billing Rate' (CR 4113) = A-Rate
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:billing, settings, default, hand-written, not-run-yet
// Preconditions:
//   - Data: create a new company with Business Type = Billing [General]
//   - Manual steps: Open Control Room > Sale > Default Billing Rate
//   - KB: registry setting 4113 (live ProfileMaster: business type 1, 2, 3, 8, 9, 12, 13, 19 = ^^^^^^5); lookup 1085/5 A-Rate
//   - Note: the ProfileString base is ^^^^^^F and names only 2/8/12/19; the value for type 3 comes from the migration / live row
// Expected:
//   - Default Billing Rate shows A-Rate (value 5)
// Sources: backend/knowledge/control_room.yaml (Default Billing Rate / Calculation Type in Sale per trade); registry 4113 / 2354
// FIXME: Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default
import { test, expect } from '../../lib/fixtures';

test('New Billing [General] company Default Billing Rate → create company (Billing [General]) → Control Room Default Billing Rate = A-Rate', { tag: ['@TC_GRBI_002', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default');
  app.meta({ id: 'TC_GRBI_002', createsData: false });
  await app.useCompany('QA GST Billing General');
  // The read step once a fresh company of the trade is allowed:
  await app.assertSetting('Default Billing Rate = A-Rate');
});
