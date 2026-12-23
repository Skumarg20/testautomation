// TC_GRBI_003: New Supermarket company has 'Calculation Type in Sale' (CR 2354) = Inclusive
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:grocery, settings, default, gst, unverified, hand-written, not-run-yet
// Preconditions:
//   - Data: new company, Business Type = Supermarket/Grocery
//   - Manual steps: Control Room > Sale > Calculation Type in Sale
//   - KB: registry setting 2354 (live ProfileMaster: business type 5, 17 = ^^^^^^1; others ^^^^^^2); StaticDataDal.cs:324-329 (1 Inclusive, 2 Exclusive, 3 Tax on MRP(inc.))
//   - Open question: ProfileString byBusinessType names only type 5 for value 1; is Inclusive for type 17 intended (live row) or a data drift? Re-check 2026-11-17: careportal:296904 only explains Inclusive / Exclusive and how to change it; no Supermarket default found. Live Billing crawl shows Calculation Type in Sale = Exclusive (select#ddl3022); Super_Market crawl not available yet.
// Expected:
//   - Calculation Type in Sale = Inclusive (1)
// Sources: backend/knowledge/control_room.yaml (Default Billing Rate / Calculation Type in Sale per trade); registry 4113 / 2354
// FIXME: Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default
import { test, expect } from '../../lib/fixtures';

test('New Supermarket company Calculation Type in Sale → create company (Supermarket/Grocery) → Control Room Calculation Type in Sale = Inclusive', { tag: ['@TC_GRBI_003', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default');
  app.meta({ id: 'TC_GRBI_003', createsData: false });
  await app.useCompany('QA GST Grocery');
  // The read step once a fresh company of the trade is allowed:
  await app.assertSetting('Calculation Type in Sale = Inclusive');
});
