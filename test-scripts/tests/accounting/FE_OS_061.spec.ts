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

const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A dashboard tile: a link "Name ₹figure" (as tests/dashboard/TC_DASH_016, live-run). */
const dashTile = (app: App, name: string) => app.page.getByRole('main')
  .getByRole('link', { name: new RegExp(`^${esc(name)}\\s*₹?\\s*-?[\\d,]+(?:\\.\\d+)?$`) }).first();

/** Alt+H, then the 'Dashboard' tab (Alt+H may land on 'Getting Started'). */
async function openDashboard(app: App): Promise<void> {
  await rs.home(app);
  await app.click('xpath=//*[@role="tab" or contains(@class,"nav-link")][normalize-space()="Dashboard"]', { optional: true, note: 'Dashboard tab' });
  await app.sleep(3);
  await expect(app.page, 'the /dashboard screen is open').toHaveURL(/\/dashboard/);
  // Live 18-Dec-2026 (rerun): the dashboard showed 'Last Sync : 05-12-2026' and the 'Outstanding In Value' section had no
  // tiles at all (page snapshot). The figures are a synced copy: press 'Refresh Dashboard' so the tiles are built from
  // today's data before they are compared with the live reports.
  await app.click('role=button[name="Refresh Dashboard"]', { optional: true, note: 'Refresh Dashboard' });
  await app.sleep(5);
  await rs.untilLoaded(app);
  await app.note(`Dashboard: ${((await app.page.getByText(/Last Sync/).first().innerText().catch(() => '')) || '').trim()}`);
}

/** The figure of tile `name` (waits up to 90 s for it to load). */
async function tileValue(app: App, name: string): Promise<number> {
  const t = dashTile(app, name);
  await expect(t, `tile "${name}" is shown`).toBeVisible({ timeout: 90000 });
  await t.scrollIntoViewIfNeeded().catch(() => undefined);
  const text = ((await t.innerText()) || '').replace(/\s+/g, ' ').trim();
  await app.note(`tile: ${text}`);
  return Math.abs(os.num((text.match(/-?[\d,]+(\.\d+)?/g) || []).pop()));
}

test('Dashboard outstanding tiles match the reports → dashboard: note Receivable and Payable tiles → click the Receivable tile → it opens the report → tile values = Outstanding Receivable / Payable all-party totals',
  { tag: ['@FE_OS_061', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_061', createsData: false });
  await app.useCompany(os.COMPANY);

  // 1. Dashboard tiles. Live 18-Dec-2026: Alt+H lands on the 'Getting Started' tab, so the 'Dashboard' tab is opened
  // (as the live-run TC_DASH_016). The 'Outstanding In Value' section has the tiles 'Current Receivable', 'Overdue
  // Receivable', 'Current Payable', 'Overdue Payable' (each a link "Name ₹figure"); the receivable / payable outstanding
  // of the dashboard is Current + Overdue.
  await openDashboard(app);
  const cr = await tileValue(app, 'Current Receivable');
  const or = await tileValue(app, 'Overdue Receivable');
  const cp = await tileValue(app, 'Current Payable');
  const op = await tileValue(app, 'Overdue Payable');
  await app.screenshot('FE_OS_061_dashboard');
  const recTile = cr + or;
  const payTile = cp + op;
  await app.note(`Tiles: receivable ${cr} + ${or} = ${recTile}; payable ${cp} + ${op} = ${payTile}`);

  // 2. Click the tile: it opens the report
  await dashTile(app, 'Current Receivable').click();
  await app.sleep(5);
  await rs.untilLoaded(app);
  await app.screenshot('FE_OS_061_drill');
  await app.note(`After the click: ${app.page.url()}`);
  // soft: a tile that does not open the report is recorded, and the values are still compared below
  expect.soft(await os.seen(app, 'Outstanding Receivable'), 'the tile opens the receivable report').toBe(true);

  // 3. Report totals
  // live 18-Dec-2026 (FE_OS_050): the all-party total is read by ticking all parties in the list, Enter, F9 (rs.allPartiesTotal)
  const rec = await rs.allPartiesTotal(app, 'receivable', 'FE_OS_061_receivable');
  const pay = await rs.allPartiesTotal(app, 'payable', 'FE_OS_061_payable');
  await app.note(`Report totals: receivable ${rec}, payable ${pay}`);
  // Live 22-Dec-2026 (login 2): Current Payable 1,000 and Overdue Payable 1,000 with ONE unpaid purchase bill of 1,000 -
  // 'Overdue' is the overdue part OF the outstanding, not an addition. The tile compared with the report total is the
  // 'Current' one (the whole outstanding); current + overdue is only logged.
  void recTile; void payTile;
  expect(cr, "receivable tile ('Current Receivable') = report total").toBeCloseTo(os.num(rec), 2);
  expect(cp, "payable tile ('Current Payable') = report total").toBeCloseTo(os.num(pay), 2);
  await rs.home(app);
});
