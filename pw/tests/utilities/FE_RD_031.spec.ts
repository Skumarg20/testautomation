// FE_RD_031: Designer sale report shows bill data including create / modify date and time   (P1, Integration)
// Expected: Report is generated and lists the bill with its create and modify date/time filled
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Billing General (the sale-bill steps of lib/outstandingSteps.ts, live-verified 11-Dec-2026): one credit
// sale bill to a new party is created and then modified today. QA_RD_SaleTimes (Bill No, Create Date, Create Time,
// Modify Date, Modify Time) is made in that company when missing. Regression jira:MBC-3013 / MBC-2756.
// TODO live: Data tree names of the create/modify date-time fields; time format in the PDF.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';
import * as os from '../../lib/outstandingSteps';

const REPORT = 'QA_RD_SaleTimes';
const FIELDS = ['Bill No', 'Create Date', 'Create Time', 'Modify Date', 'Modify Time'];

test('Designer sale report with create / modify date-time → sale bill created and modified today → QA_RD_SaleTimes (Bill No, Create Date/Time, Modify Date/Time) → Report > Report Designer → today → Preview → the bill with create and modify date and time filled',
  { tag: ['@FE_RD_031', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_031', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_RD_031');
  const bill = await os.saleBill(app, party, 1000, { create: true });
  await os.modifyBill(app, bill, 1500);

  await rd.enterCompany(app, os.COMPANY);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', REPORT, FIELDS);

  await rd.runFromMenu(app, REPORT);
  const p = rd.thisMonth();
  await rd.setPeriod(app, p.to, p.to);
  const text = await rd.runPreview(app);
  await app.note(`Preview text (start): ${text.slice(0, 600)}`);
  expect(text, 'the report is generated and lists the bill').toContain(bill);
  const line = text.split('\n').find((l) => l.includes(bill)) ?? '';
  const today = rd.todayForms();
  const dates = (line.match(/\d{2}[-/]\d{2}[-/]\d{4}/g) ?? []).filter((d) => today.includes(d));
  const times = line.match(/\b\d{1,2}:\d{2}(:\d{2})?\s*(AM|PM)?\b/gi) ?? [];
  await app.note(`Bill line: "${line}" -> dates ${dates.join(',')} times ${times.join(',')}`);
  expect(dates.length, 'create and modify date filled (today)').toBeGreaterThanOrEqual(2);
  expect(times.length, 'create and modify time filled').toBeGreaterThanOrEqual(2);
});
