// TC_GRBI_391: New Billing [General] company is seeded with the Billing Control Room profile
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:billing, settings, positive, hand-written, not-run-yet
// Preconditions:
//   - Data: a new test company QA_Billing with Business Type 'Billing [General]' (only where company creation is allowed)
//   - Manual steps: Create the company -> open Control Room -> read the values listed in expected
//   - KB: registry settings 2370 (byBusinessType 3 = ^^^^^^0), 4113 (migration businesstype 3 raw ^^^^^^5), 2303 (business types 3,6,8,10,12,13,19 default F; sales-purchase/09 section 2.7)
// Expected:
//   - Ask Party in Retail Billing = Don't Ask
//   - Default Billing Rate (4113) = value 5
//   - Multi Unit Required In Sale (2303) = No
// Sources: backend/knowledge/control_room.yaml; registry 2370, 4113, 2303
// FIXME: Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default
import { test, expect } from '../../lib/fixtures';

test('New Billing [General] company profile → create QA_Billing (Billing [General]) → Control Room: Ask Party in Retail Billing = Don\'t Ask, Default Billing Rate = A-Rate, Multi Unit Required In Sale = No', { tag: ['@TC_GRBI_391', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Needs a NEW company (a fresh company of that business type); creating companies is not allowed in these tests (QA companies only). The QA company of the same trade is not a substitute: its values are the QA baseline, not the seed default');
  app.meta({ id: 'TC_GRBI_391', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.assertSetting('Ask Party in Retail Billing #1 = Don\'t Ask');
  await app.assertSetting('Default Billing Rate = A-Rate');
  await app.assertSetting('Multi Unit Required In Sale = No');
});
