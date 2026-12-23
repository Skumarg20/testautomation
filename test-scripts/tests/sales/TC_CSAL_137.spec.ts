// TC_CSAL_137: Custom date filter then scrolling still shows records (regression MBC-12380)   (P2)
// Source: test-cases/trades/common_sale.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens reused from the live-verified TC_CSAL_136 (20-Nov-2026, Sale Bill list): date filter drop-down
// (button[@id="listFilter"] group, dropdown-toggle), custom From/To boxes #txtfromDate / #txttoDate, Apply.
// Test data: none made. The range is the financial year start (01-04) to yesterday in QA GST Billing General, where the
// automated runs have saved many sale bills; the script checks first that the range has more than one page.
// QUESTION: the sheet asks for '60+ bills in a past date range'; making 60 bills per run is not practical, so the bills
// already in the QA company are listed (read only). If the range holds one page or less the precondition step fails.
// Destructive: no (list only).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const pad = (n: number) => String(n).padStart(2, '0');
const dmy = (d: Date) => `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
const parse = (s: string): Date | null => {
  const m = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (!m) return null;
  const y = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]);
  return new Date(y, Number(m[2]) - 1, Number(m[1]));
};

/** Bill No. and Bill Date of every list row drawn now. */
async function rowsNow(app: App): Promise<{ no: string; date: string }[]> {
  return app.page.evaluate(() => {
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /date/i.test((h as HTMLElement).innerText || '') || /date/i.test(h.getAttribute('col-id') || ''));
    const dateId = head?.getAttribute('col-id') || 'entryDate';
    return [...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window'))
      .map((r) => ({
        no: (((r.querySelector('[col-id="entryNo"]') as HTMLElement | null)?.innerText) || '').trim(),
        date: (((r.querySelector(`[col-id="${dateId}"]`) as HTMLElement | null)?.innerText) || '').trim(),
      })).filter((r) => r.no);
  });
}

test('Custom date filter then scrolling still shows records (regression MBC-12380)',
  { tag: ['@TC_CSAL_137', '@p2', '@sales', '@list'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_137', createsData: false });
  const now = new Date();
  const from = new Date(now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1, 3, 1);   // 01-04 of this FY
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);                        // yesterday
  const seen = new Map<string, string>();
  let firstPage = 0;

  await test.step('1. Open Sale > Bill (list)', async () => {
    await app.useCompany(os.COMPANY);
    await os.saleBillList(app);
  });

  await test.step('2. Open the date filter, choose Custom and enter the from/to dates of the range', async () => {
    await app.click('xpath=//div[contains(@class,"dropdown")][.//button[@id="listFilter"]]/button[contains(@class,"dropdown-toggle")]', { note: 'Date filter drop-down' });
    await app.sleep(1);
    await app.clickText('Custom', { optional: true, note: 'Custom' });
    await app.fill('xpath=//input[@id="txtfromDate"]', dmy(from), { fixedDate: true, note: `From ${dmy(from)}` });
    await app.fill('xpath=//input[@id="txttoDate"]', dmy(to), { fixedDate: true, note: `To ${dmy(to)}` });
  });

  await test.step('3. Submit and see the first page', async () => {
    await app.click('xpath=//button[normalize-space()="Apply"]', { note: 'Apply' });
    await app.sleep(5);
    for (const r of await rowsNow(app)) seen.set(r.no, r.date);
    firstPage = seen.size;
    await app.note(`First page: ${firstPage} bills`);
    expect(firstPage, 'bills are listed for the range').toBeGreaterThan(0);
    await app.screenshot('TC_CSAL_137_first');
  });

  await test.step('4. Scroll down to the end of the list and keep scrolling', async () => {
    let still = 0;
    for (let i = 0; i < 30 && still < 3; i++) {
      const before = seen.size;
      await app.page.evaluate(() => {
        const v = document.querySelector('.ag-body-viewport') as HTMLElement | null;
        if (v) v.scrollTop = v.scrollHeight;
      });
      await app.sleep(2.5);
      for (const r of await rowsNow(app)) seen.set(r.no, r.date);
      still = seen.size === before ? still + 1 : 0;
      expect(await os.seen(app, 'No record found'), "'No record found' does not appear while bills exist in the range").toBe(false);
    }
    await app.screenshot('TC_CSAL_137_scrolled');
    await app.note(`Bills seen after scrolling: ${seen.size} (first page ${firstPage})`);
    expect(seen.size, 'further pages of bills load while scrolling').toBeGreaterThan(firstPage);
    const outside = [...seen.entries()].filter(([, d]) => {
      const t = parse(d);
      return !t || t < from || t > to;
    });
    expect(outside, `all bills shown are within ${dmy(from)} .. ${dmy(to)}`).toEqual([]);
    await os.home(app);
  });
});
