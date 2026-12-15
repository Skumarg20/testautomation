// FE_OS_050: Total receivable = Sundry Debtors and total payable = Sundry Creditors in Trial Balance   (P1, Integration; was TC_CACC_201, absorbs TC_CACC_202)
// Expected: receivable total = Sundry Debtors net balance; payable total = Sundry Creditors net balance
// CONFLICT (sheet): balances are whole units in the report (scale 0) while the Trial Balance has paise; small differences are
// possible if any bill has paise. TODO live: CONFLICT whole-unit report vs paise in Trial Balance - lead to accept or not.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General (precondition: all its debtors / creditors are Bill By Bill - not checked by the test).
// Reads only; no data made. As on today. TODO live: F9 summary footer col-id 'Outstanding' and Trial Balance col-ids Debit/Credit.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const net = (tb: { debit: string; credit: string }) => os.num(tb.debit) - os.num(tb.credit);

test('Outstanding totals reconcile with the Trial Balance → Outstanding Receivable all parties → F9 summary total → Outstanding Payable all suppliers total → Trial Balance as on today → receivable = Sundry Debtors net, payable = Sundry Creditors net',
  { tag: ['@FE_OS_050', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_050', createsData: false });
  await app.useCompany(os.COMPANY);

  // 1. Receivable, all parties, F9 summary
  await rs.openReport(app, 'receivable');
  await rs.reportKey(app, 'F9', 'F9 Summary');
  const rec = await rs.footer(app);
  await app.screenshot('FE_OS_050_receivable');
  // 2. Payable, all suppliers
  await rs.openReport(app, 'payable');
  const pay = await rs.footer(app);
  await app.screenshot('FE_OS_050_payable');
  // 3. Trial Balance
  const deb = await rs.trialBalanceGroup(app, 'Sundry Debtors');
  const cre = await rs.trialBalanceGroup(app, 'Sundry Creditors');
  await app.screenshot('FE_OS_050_tb');
  await app.note(`Receivable ${rec} vs Sundry Debtors ${JSON.stringify(deb)}; payable ${pay} vs Sundry Creditors ${JSON.stringify(cre)}`);
  expect(rec, 'receivable total read').not.toBe('');
  expect(pay, 'payable total read').not.toBe('');
  expect(os.num(rec), 'receivable = Sundry Debtors net').toBeCloseTo(Math.abs(net(deb)), 2);
  expect(os.num(pay), 'payable = Sundry Creditors net').toBeCloseTo(Math.abs(net(cre)), 2);
  await rs.home(app);
});
