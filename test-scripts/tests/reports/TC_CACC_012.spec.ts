// TC_CACC_012: Cash book closing balance equals the Cash ledger balance in the Trial Balance for the same date
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, reconcile
// Preconditions:
//   - Data: cash sales, a cash payment and a contra deposit in the period
//   - Manual steps: Cash/Bank Books -> Cash Account for the period; Trial Balance for the same To date
//   - KB: careportal:296754, careportal:296751
// Expected:
//   - The closing balance of the Cash book equals the Cash Account row in Trial Balance (same Dr/Cr side)
// Sources:
//   - test-scripts/tests/reports/TC_RPT_035.spec.ts, TC_CACC_205.spec.ts (ledger list balance col-id 0, passed)
//   - e2e_scripts/pages/reports/accounting_reports.py + specs/accounting-reports.md (routes, h1, Expand All, Grand Total row, P&L col-ids, seen live 2026-10-08)
//   - code KB: trial.balance.component.ts:257-389, 584-625 (columns ActColumnName Debit / Credit), shared footer grid id trialBalFoot
//   - backend/knowledge/gst_reports.yaml Trial Balance
// Notes:
//   - The Cash/Bank Book screen (/partymaster/cashbankbook-report) has no recording or known grid ids, so the book's closing is read from
//   - the Cash Account ledger (the ledger list shows the same closing balance, with its Dr/Cr side). Both are read at run time.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Cash book closing equals the Cash Account row in the Trial Balance → in QA GST Chemist → read the Cash Account closing balance (Dr/Cr) in the ledger list → open Trial Balance, Expand All → Cash Account row on the same side shows the same amount, the other side empty', { tag: ['@TC_CACC_012', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_012', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Ledger list (Alt+L): balance of Cash Account (col-id "0", "<amount> Dr/Cr")
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'Cash Account');
  await app.sleep(3);
  const cash = await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Cash Account"]]//div[@col-id="0"]', 'cash', { note: 'Cash Account balance in the ledger list' });
  const side = /cr/i.test(cash) ? 'Credit' : 'Debit';
  const other = side === 'Debit' ? 'Credit' : 'Debit';
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Trial Balance (group wise) by its route; h1 "Trial Balance" (e2e_scripts specs/accounting-reports.md, seen live 2026-10-08)
  await app.goto('/report/trialbalance/tb-group');
  await app.waitText('Trial Balance');
  await app.sleep(4);
  // "+ Expand All" shows the ledgers under the groups (the report remembers the last state: it may be expanded already)
  await app.click('xpath=//button[contains(normalize-space(),"Expand All")]', { optional: true });
  await app.sleep(3);
  // Cash Account row on the side of the ledger balance
  const tbCash = await app.readValue(`xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="Cash Account"]])[1]//div[@col-id="${side}"]`, 'tb_cash');
  const tbOther = await app.readValue(`xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="Cash Account"]])[1]//div[@col-id="${other}"]`, 'tb_cash_other');
  // Cash closing (ledger) = Trial Balance Cash Account, same Dr/Cr side
  await app.assertSame(String(num(cash)), String(num(tbCash)), { note: 'Cash Account closing = Trial Balance Cash Account (same side)' });
  await app.assertSame(String(num(tbOther)), '0', { note: 'Nothing on the other side of the Cash Account row' });
  await app.screenshot('TC_CACC_012');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
