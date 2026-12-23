// FE_OS_050: Total receivable = Sundry Debtors and total payable = Sundry Creditors in Trial Balance   (P1, Integration; was TC_CACC_201, absorbs TC_CACC_202)
// Expected: receivable total = Sundry Debtors net balance; payable total = Sundry Creditors net balance
// CONFLICT (sheet): balances are whole units in the report (scale 0) while the Trial Balance has paise; small differences are
// possible if any bill has paise. TODO live: CONFLICT whole-unit report vs paise in Trial Balance - lead to accept or not.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General (precondition: all its debtors / creditors are Bill By Bill - not checked by the test).
// Reads only; one unpaid purchase bill is made when the company has no payable at all. As on today. TODO live: F9 summary footer col-id 'Outstanding' and Trial Balance col-ids Debit/Credit.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';
import * as om from '../../lib/outstandingMoreSteps';

const net = (tb: { debit: string; credit: string }) => os.num(tb.debit) - os.num(tb.credit);

test('Outstanding totals reconcile with the Trial Balance → Outstanding Receivable all parties → F9 summary total → Outstanding Payable all suppliers total → Trial Balance as on today → receivable = Sundry Debtors net, payable = Sundry Creditors net',
  { tag: ['@FE_OS_050', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_050', createsData: true });   // only when the company has no payable (precondition data)
  await app.useCompany(os.COMPANY);

  // 1. Receivable, all parties, F9 summary  (live 18-Dec-2026: tick all parties in the list, Enter, then F9 - rs.allPartiesTotal)
  const rec = await rs.allPartiesTotal(app, 'receivable', 'FE_OS_050_receivable');
  // 2. Payable, all suppliers
  let pay = await rs.allPartiesTotal(app, 'payable', 'FE_OS_050_payable');
  if (!pay) {
    // Live 21-Dec-2026 (login 2, run 1): the new company had no supplier with a balance, so there was no payable total
    // to compare. Missing data is made: one unpaid purchase bill of 1,000 to QA_Supplier_Reg (created when missing),
    // then the payable total is read again.
    await app.note('No payable outstanding in the company: an unpaid purchase bill is made (precondition data)');
    await rs.purchaseBill(app, om.SUPPLIER, 1000);
    pay = await rs.allPartiesTotal(app, 'payable', 'FE_OS_050_payable2');
  }
  // 3. Trial Balance (the grid draws only the rows on screen: scrolled until the group row is found)
  const deb = await rs.trialBalanceGroupScrolled(app, 'Sundry Debtors');
  const cre = await rs.trialBalanceGroupScrolled(app, 'Sundry Creditors');
  await app.screenshot('FE_OS_050_tb');
  await app.note(`Receivable ${rec} vs Sundry Debtors ${JSON.stringify(deb)}; payable ${pay} vs Sundry Creditors ${JSON.stringify(cre)}`);
  expect(rec, 'receivable total read').not.toBe('');
  expect(pay, 'payable total read').not.toBe('');
  expect(os.num(rec), 'receivable = Sundry Debtors net').toBeCloseTo(Math.abs(net(deb)), 2);
  expect(os.num(pay), 'payable = Sundry Creditors net').toBeCloseTo(Math.abs(net(cre)), 2);
  await rs.home(app);
});
