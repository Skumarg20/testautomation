// TC_CMAS_217: Switch financial year from the dashboard Financial Year drop-down
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:all, positive, hand-written, not-run-yet
// Preconditions:
//   - Data: company with two financial years
//   - Manual steps: Dashboard -> Financial Year drop-down -> pick the other year -> Yes
//   - KB: careportal:302794
// Expected:
//   - Header books period shows the chosen year; reports and lists use its dates
// Sources: careportal:302794
// FIXME: No QA company is known to have two financial years (creating a new year changes the company); the drop-down selector is not recorded
import { test, expect } from '../../lib/fixtures';

test('Switch financial year → Dashboard Financial Year drop-down → other year → Yes → header books period shows that year', { tag: ['@TC_CMAS_217', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'No QA company is known to have two financial years (creating a new year changes the company); the drop-down selector is not recorded');
  app.meta({ id: 'TC_CMAS_217', createsData: false });
  await app.useCompany('QA GST Billing General');
});
