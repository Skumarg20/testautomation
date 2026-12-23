// TC_CACC_239: Stop Billing summary shows Opening Cash, Cash Sale, UPI Sale, Cash Expenses, Bank Deposit and Net Cash
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: accounting   Priority: p1   Category: CORE
// Tags: trade:all, accounting, calculation, hand-written, not-run-yet
// Preconditions:
//   - Settings: Daily Cashbook = Yes
//   - Data: day with opening cash 1000, cash sale 500, UPI sale 300, cash expense 100, bank deposit 200
//   - KB: system-kb cashbook.md Stop Billing (summary lines and Cash Transfer block)
// Expected:
//   - Net Cash = 1000 + 500 - 100 - 200 = 1200; UPI sale is shown but not added to net cash
// Sources: backend/knowledge/extra/accounts_more.yaml (stop billing); system-kb cashbook.md
// FIXME: Needs a day whose opening cash, UPI sale and bank deposit are known exactly (shared QA companies get bills from other tests every day) and the Stop Billing screen is not recorded
import { test, expect } from '../../lib/fixtures';

test('Stop Billing summary → day with opening cash 1,000, cash sale 500, UPI sale 300, cash expense 100, bank deposit 200 → Stop Billing → Net Cash 1,200 (1,000 + 500 - 100 - 200), UPI shown but not added', { tag: ['@TC_CACC_239', '@p1', '@accounting'] }, async ({ app }) => {
  test.fixme(true, 'Needs a day whose opening cash, UPI sale and bank deposit are known exactly (shared QA companies get bills from other tests every day) and the Stop Billing screen is not recorded');
  app.meta({ id: 'TC_CACC_239', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.ensureSetting('Daily Cashbook = Yes');
});
