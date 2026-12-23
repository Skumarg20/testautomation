// FE_OS_062: Pending bills carry into the new financial year and can be adjusted there   (P1, Integration; was TC_CMAS_220)
// Expected: the year-1 bill is listed in year 2 with its balance; a receipt in year 2 reduces it
// CONFLICT (sheet): what year 1 shows after a year-2 receipt is not stated in any source - recorded only.
// TODO live: CONFLICT year-1 view after a year-2 receipt; the Financial Year switch control and the 'Update Outstanding' button.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Precondition: a QA company that ALREADY has two financial years (never create a new FY on a shared QA company for this) and a
// party with an unpaid bill in year 1. No such company is known today: give it with QA_TWO_FY_COMPANY, QA_TWO_FY_PARTY and
// QA_TWO_FY_BILL (env); without them the test is skipped. The receipt is made in year 2 (createsData).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const CO = process.env.QA_TWO_FY_COMPANY ?? '';
const PARTY = process.env.QA_TWO_FY_PARTY ?? '';
const BILL = process.env.QA_TWO_FY_BILL ?? '';

/** Header 'Financial Year' drop-down: the first or the last year. TODO live: the control. */
async function switchYear(app: App, which: 'first' | 'last'): Promise<void> {
  await app.click('xpath=(//*[contains(normalize-space(.),"Books From") or contains(@class,"financial")])[1]', { note: 'Financial Year drop-down' });
  await app.sleep(2);
  await app.click(`xpath=(//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a)[${which === 'first' ? '1' : 'last()'}]`, { note: `Financial year: ${which}` });
  await app.sleep(6);
}

test('Year-1 bill carries into year 2 → switch to year 2 → Outstanding Receivable: year-1 bill with its balance (Update Outstanding if missing) → Receipt in year 2 Agst it → balance reduced → switch to year 1 → record its outstanding',
  { tag: ['@FE_OS_062', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  test.skip(!CO || !PARTY || !BILL, 'No QA company with two financial years is known: set QA_TWO_FY_COMPANY, QA_TWO_FY_PARTY, QA_TWO_FY_BILL');
  app.meta({ id: 'FE_OS_062', createsData: true });
  await app.useCompany(CO);

  // 1. Year 2
  await switchYear(app, 'last');
  // 2. Outstanding: the year-1 bill
  let r = await os.outstanding(app, PARTY, 'FE_OS_062_y2');
  if (!r.rows.some((x) => x.BillNo === BILL)) {
    // 3. Financial Year screen -> Update Outstanding (TODO live: route and button)
    await app.clickText('Update Outstanding', { exact: false, note: 'Financial Year > Update Outstanding' });
    await app.sleep(8);
    r = await os.outstanding(app, PARTY, 'FE_OS_062_y2_updated');
  }
  const before = r.rows.find((x) => x.BillNo === BILL);
  expect(before, 'the year-1 bill is listed in year 2').toBeTruthy();
  expect(before!.Outstanding, 'with a balance').toBeGreaterThan(0);

  // 4. Receipt in year 2 adjusted against the year-1 bill
  const amount = Math.min(400, before!.Outstanding);
  await os.receipt(app, PARTY, amount, [BILL]);
  r = await os.outstanding(app, PARTY, 'FE_OS_062_after');
  expect(r.rows.find((x) => x.BillNo === BILL)?.Outstanding ?? 0, 'the receipt reduces it').toBe(before!.Outstanding - amount);

  // 5. Year 1 (CONFLICT: recorded)
  await switchYear(app, 'first');
  const y1 = await os.outstanding(app, PARTY, 'FE_OS_062_y1');
  await app.note(`CONFLICT record: year 1 shows bill ${BILL}: ${JSON.stringify(y1.rows.find((x) => x.BillNo === BILL) ?? 'not listed')}`);
  await switchYear(app, 'last');
  await rs.home(app);
});
