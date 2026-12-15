// TC_CMAS_220: Closing stock and party balances carry into the new financial year opening
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: CORE
// Tags: trade:all, calculation, hand-written, not-run-yet
// Preconditions:
//   - Data: QA company with stock and a party balance at year end
//   - KB: careportal:302661 (effect after new financial year creation); library inventory case covers stock only; careportal:302661#2
//   - Answered from KB: careportal:302661 - after New Financial Year creation all previous year Ledger Balances, Outstanding, Stock Balances, Breakage/Expiry stock, Challans and Pending Orders are carried forward.
// Expected:
//   - Party ledger opening and outstanding in the new year equal the closing of the old year; item opening stock equals the old year's closing stock
// Sources: careportal:302661
// FIXME: Needs New Financial Year creation in a company (changes the QA company permanently; not allowed here)
import { test, expect } from '../../lib/fixtures';

test('Closing carries into the new year → New Financial Year → party ledger opening / outstanding and item opening stock equal the old year closing', { tag: ['@TC_CMAS_220', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Needs New Financial Year creation in a company (changes the QA company permanently; not allowed here)');
  app.meta({ id: 'TC_CMAS_220', createsData: true });
  await app.useCompany('QA GST Billing General');
});
