// TC_CMAS_218: Dates outside the switched financial year are refused in a voucher   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: new Sale Bill Alt+N ('Party Name'), bill date box input[id^="txtbillDate"] typed with a fixed date (no date
// rebasing) as sales/TC_CHEM_025 and lib/outstandingReportSteps.setBillDate; toasts read with lib/outstandingSteps.watchToasts.
// Year X: no QA company has two financial years (company/TC_CMAS_217) and creating one is not allowed here, so year X is
// the books year open in QA Billing General, i.e. the Indian financial year (Apr-Mar) of today's date; step 1 has
// nothing to switch (the header is logged). "No bill can be saved" is proven by the refusal / reset of the date itself.
// The date typed is 15-04 of year X+1's start (e.g. 15-04-2027 for 2026-27), the sheet's example shifted to the open year.
// Expected (sheet, UNVERIFIED message text): the date is refused with a message, or reset to a date inside year X.
// Test data: none (the bill is left with Esc, never saved). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Billing General';
const DATE_BOX = 'input[id^="txtbillDate"]';
const pad = (n: number) => String(n).padStart(2, '0');

/** dd-mm-yyyy or dd/mm/yyyy -> Date (null when not a date). */
function parseDmy(s: string): Date | null {
  const m = /(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/.exec(s);
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}

test('Dates outside the switched financial year are refused in a voucher',
  { tag: ['@TC_CMAS_218', '@p2', '@company', '@financial-year'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_218', createsData: false });
  const page = app.page;
  const now = new Date();
  const fyStart = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;   // year X = fyStart-(fyStart+1)
  const yearX = `${fyStart}-${String(fyStart + 1).slice(2)}`;
  const from = new Date(fyStart, 3, 1);
  const to = new Date(fyStart + 1, 2, 31);
  const outside = `15-04-${fyStart + 1}`;                                             // in year X+1
  let typed = '';
  let toasts: () => Promise<string> = async () => '';

  await test.step(`1. Switch to year X from the dashboard 'Financial Year' drop-down > Yes (year X = ${yearX})`, async () => {
    await app.useCompany(CO);
    await os.home(app);
    const header = ((await page.locator('#dropdownMenuLink, #txtheadercompname').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
    await app.note(`Header: ${header}`);
    // one books year only (see the header): year X is the open year, there is nothing to switch
    await app.note(`Year X = the open books year ${yearX} (${from.toDateString()} - ${to.toDateString()})`);
  });

  await test.step('2. Open Sale > Bill', async () => {
    await app.press('Alt+N', { note: 'New Sale Bill (Alt+N)' });
    await app.waitText('Party Name');
    await app.sleep(3);
    await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'close the party list, if it opened' });
  });

  await test.step(`3. In the bill Date field type a date in year X+1 (${outside})`, async () => {
    toasts = os.watchToasts(app);
    await app.click(DATE_BOX, { note: 'Bill Date' });
    await app.press('Control+a', { target: DATE_BOX });
    await app.fill(DATE_BOX, outside, { fixedDate: true, note: `Bill Date ${outside}` });
  });

  await test.step('4. Press Tab / Enter', async () => {
    await app.press('Tab', { target: DATE_BOX });
    await app.sleep(2);
  });

  await test.step('5. Read any message and look at the date value', async () => {
    typed = (await page.locator(DATE_BOX).first().inputValue().catch(() => '')).trim();
    const modal = ((await page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    const said = `${await toasts()} ${modal}`.trim();
    await app.note(`Date box now: '${typed}'; message: '${said}'`);
    await app.screenshot('TC_CMAS_218_date');
    const d = parseDmy(typed);
    const insideX = !!d && d >= from && d <= to;
    const refused = /financial|books?|year|range|between|invalid|not allowed|outside|greater|less/i.test(said);
    expect(insideX || refused,
      `the date ${outside} is refused (message) or reset to a date inside ${yearX}; box shows '${typed}', message '${said}'`).toBe(true);
  });

  await test.step('6. Press Esc and do not save the bill', async () => {
    await os.home(app);   // Esc, 'exit without saving' Yes
  });
});
