// FE_OS_045: Ageing slab To Day not greater than From Day is refused   (P3, Negative; was TC_CACC_235)
// Expected: alert 'Row 2: To Day must be greater than From Day'; then 'Row 3: From Day must be greater than previous To Day (60)';
//           the report is not opened until fixed (the browser alert(), ageing.modal.ts validateBeforeNavigation)
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; "any party with bills": a NEW Bill-By-Bill debtor with one bill of 1,000 is made per run.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Ageing slab validation → new debtor, bill 1,000 → Outstanding Receivable (Alt+O) → party → Enter → F4 → row 2 To Day 20 → OK → alert "Row 2: To Day must be greater than From Day" → row 2 31-60, row 3 From 55 → OK → alert "Row 3: From Day must be greater than previous To Day (60)" → report not opened until fixed',
  { tag: ['@FE_OS_045', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_045', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_045');
  await os.saleBill(app, party, 1000, { create: true });

  // 1. Bill-wise view; 2. F4 -> row 2 To Day = 20 -> OK
  await rs.billWise(app, party);
  await rs.openAgeing(app);
  await rs.ageingCell(app, 1, 'ToValue', 20);
  const first = await rs.ageingOk(app);
  await app.screenshot('FE_OS_045_row2');
  expect(first.alerts.join(' | '), 'row 2 alert').toContain('Row 2: To Day must be greater than From Day');
  expect(first.stillOpen, 'the report is not opened').toBe(true);

  // 3. Row 2 back to 31-60, row 3 From = 55 -> OK
  await rs.ageingCell(app, 1, 'FromValue', 31);
  await rs.ageingCell(app, 1, 'ToValue', 60);
  await rs.ageingCell(app, 2, 'FromValue', 55);
  const second = await rs.ageingOk(app);
  await app.screenshot('FE_OS_045_row3');
  expect(second.alerts.join(' | '), 'row 3 alert').toContain('Row 3: From Day must be greater than previous To Day (60)');
  expect(second.stillOpen, 'still not opened').toBe(true);

  // fixed (row 3 From 61): OK opens the report
  await rs.ageingCell(app, 2, 'FromValue', 61);
  const third = await rs.ageingOk(app);
  expect(third.alerts, 'no alert once fixed').toEqual([]);
  expect(third.stillOpen, 'the report opens once fixed').toBe(false);
  await rs.home(app);
});
