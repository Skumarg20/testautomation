// FE_OS_061: Dashboard Outstanding tiles equal the receivable / payable report totals   (P2, Integration; was TC_DASH_016)
// Expected: tile values equal the report totals; the tile opens the report
// CONFLICT (sheet): the drill target of the tile was not found in the KB. TODO live: CONFLICT tile drill target; the tile markup
// (the smallest dashboard block whose text has 'Receivable' / 'Payable' and an amount is assumed).
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General (precondition: it has outstanding). Reads only.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

/** The text of the dashboard tile whose text names `word` (smallest visible block holding the word and a number). */
async function tile(app: App, word: string): Promise<string> {
  return app.page.evaluate((w) => {
    const re = new RegExp(w, 'i');
    const els = [...document.querySelectorAll('div, a, section')].filter((e) => (e as HTMLElement).offsetParent
      && re.test((e as HTMLElement).innerText || '') && /\d/.test((e as HTMLElement).innerText || '') && ((e as HTMLElement).innerText || '').length < 120);
    els.sort((a, b) => ((a as HTMLElement).innerText || '').length - ((b as HTMLElement).innerText || '').length);
    return els[0] ? ((els[0] as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim() : '';
  }, word);
}

const amt = (s: string) => os.num((s.match(/[\d,]+(\.\d+)?/g) || []).pop());

test('Dashboard outstanding tiles match the reports → dashboard: note Receivable and Payable tiles → click the Receivable tile → it opens the report → tile values = Outstanding Receivable / Payable all-party totals',
  { tag: ['@FE_OS_061', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_061', createsData: false });
  await app.useCompany(os.COMPANY);

  // 1. Dashboard tiles
  await rs.home(app);
  const recTile = await tile(app, 'Receivable');
  const payTile = await tile(app, 'Payable');
  await app.screenshot('FE_OS_061_dashboard');
  await app.note(`Tiles: receivable "${recTile}", payable "${payTile}"`);
  expect(recTile, 'receivable tile found').not.toBe('');
  expect(payTile, 'payable tile found').not.toBe('');

  // 2. Click the tile: it opens the report
  await app.click('xpath=(//*[contains(normalize-space(.),"Receivable") and string-length(normalize-space(.)) < 120][not(*[contains(normalize-space(.),"Receivable")])])[1]', { note: 'Receivable tile' });
  await app.sleep(5);
  await app.screenshot('FE_OS_061_drill');
  expect(await os.seen(app, 'Outstanding Receivable'), 'the tile opens the receivable report').toBe(true);

  // 3. Report totals
  await rs.openReport(app, 'receivable');
  const rec = await rs.footer(app);
  await rs.openReport(app, 'payable');
  const pay = await rs.footer(app);
  await app.note(`Report totals: receivable ${rec}, payable ${pay}`);
  expect(amt(recTile), 'receivable tile = report total').toBeCloseTo(os.num(rec), 2);
  expect(amt(payTile), 'payable tile = report total').toBeCloseTo(os.num(pay), 2);
  await rs.home(app);
});
