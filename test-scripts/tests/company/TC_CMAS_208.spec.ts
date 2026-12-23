// TC_CMAS_208: Create a company with name, address, state, pin and business type
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: CORE
// Tags: trade:all, positive, hand-written, not-run-yet
// Preconditions:
//   - Data: allowed only for the planned 'QA Automobile' company (PLAN.md); plan company limit permitting
//   - Manual steps: Organization List -> Create -> Company Name, Address, Country India (default), State (Spacebar list), Pin Code, Branch Code (auto), Business Type, Calendar Type English -> Save
//   - KB: careportal:296598, careportal:309133, careportal:307712 ('Company Created Successfully')
// Expected:
//   - 'Company Created Successfully'; the company is in the Organization List
// Sources: careportal:296598, 309133, 307712
// FIXME: Creates a new company; not allowed in these tests (QA companies only)
import { test, expect } from '../../lib/fixtures';

test('Create a company → Organization List → Create → name, address, state, pin, business type → Save → "Company Created Successfully"', { tag: ['@TC_CMAS_208', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Creates a new company; not allowed in these tests (QA companies only)');
  app.meta({ id: 'TC_CMAS_208', createsData: true });
  await app.useCompany('QA GST Billing General');
});
