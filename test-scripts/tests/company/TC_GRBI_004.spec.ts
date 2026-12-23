// TC_GRBI_004: New Billing [General] company has 'Calculation Type in Sale' (CR 2354) = Exclusive
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:billing, settings, default, gst, hand-written, not-run-yet
// Preconditions:
//   - Data: new company, Business Type = Billing [General]
//   - Manual steps: Control Room > Sale > Calculation Type in Sale
//   - KB: registry setting 2354 (base ^^^^^^2; live business type 3 = ^^^^^^2)
// Expected:
//   - Calculation Type in Sale = Exclusive (2)
// Sources: backend/knowledge/control_room.yaml (Default Billing Rate / Calculation Type in Sale per trade); registry 4113 / 2354
// FIXME: Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default
import { test, expect } from '../../lib/fixtures';

test('New Billing [General] company Calculation Type in Sale → create company (Billing [General]) → Control Room Calculation Type in Sale = Exclusive', { tag: ['@TC_GRBI_004', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default');
  app.meta({ id: 'TC_GRBI_004', createsData: false });
  await app.useCompany('QA GST Billing General');
  // The read step once a fresh company of the trade is allowed:
  await app.assertSetting('Calculation Type in Sale = Exclusive');
});
