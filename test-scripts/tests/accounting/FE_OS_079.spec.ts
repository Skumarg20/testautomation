// FE_OS_079: MR wise collection / outstanding report   (P3, Functional)
// Expected: outstanding grouped by MR (salesman); totals equal the bills of that MR
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Chemist (precondition: bills with an MR already in the company - read only).
// TODO live: the route /MrCollectionReport (code KB report routes), its MR selection and its column ids; the per-MR check sums the
// detail rows under each MR heading.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('MR wise outstanding → MR Collection report → all MRs → OK → rows grouped by MR → each MR total = the sum of its bills',
  { tag: ['@FE_OS_079', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_079', createsData: false });
  await app.useCompany(rs.CHEMIST);
  await rs.home(app);
  await app.goto('/MrCollectionReport');
  await app.sleep(5);
  await app.press('Enter', { note: 'All MRs -> OK' });
  await app.sleep(5);
  const g = await rs.readGrid(app);
  await app.screenshot('FE_OS_079');
  await app.note(`MR wise columns: ${JSON.stringify(g.heads)}; ${g.rows.length} rows`);
  expect(g.rows.length, 'rows shown').toBeGreaterThan(0);
  expect(g.heads.some((h) => /\bmr\b|salesman/i.test(h)) || g.rows.some((r) => /total/i.test(Object.values(r).join(' '))), 'grouped by MR').toBe(true);

  // each MR total = the sum of the rows above it
  const amtKey = g.heads.find((h) => /outstanding|balance|amount/i.test(h));
  expect(amtKey, 'an amount column').toBeTruthy();
  let run = 0;
  for (const r of g.rows) {
    const line = Object.values(r).join(' ');
    if (/total/i.test(line)) {
      expect(os.num(r[amtKey!]), `MR total row "${line.slice(0, 60)}"`).toBeCloseTo(run, 2);
      run = 0;
    } else run += os.num(r[amtKey!]);
  }
  await rs.home(app);
});
