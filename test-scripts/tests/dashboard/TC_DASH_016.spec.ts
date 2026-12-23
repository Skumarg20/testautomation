// TC_DASH_016: Clicking a Fund Summary / Outstanding tile drills into the report. UNVERIFIED (KB silent).   (P2; dashboard DB-16)
// Source: test-cases/library/dashboard.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: see the local helpers; tiles are links "<Name> ₹<figure>" (ai-projects e2e/pages/dashboard/figures.py).
// QUESTION: the sheet's expected is "to be decided" (ai-projects spec N3): "each tile opens the matching report, e.g. Cash
// Balance -> cash book / ledger, Receivable -> outstanding report, with the same figure", while live (09-Oct-2026) a click
// stayed on the dashboard. The sheet's EXPECTED is asserted: the click leaves /dashboard for a report whose name matches
// the tile, and the opened screen shows the tile's figure (as a number with 2 decimals, commas ignored). Today this
// FAILS on the first tile, as seen live - record the result.
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General" - any QA trade company works).
// Test data: none (the tile figures are read, not fixed). Not destructive (read only).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Response } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ---------------------------------------------------------------- local dashboard helpers
// Locators: ai-projects margbooks-test-automation e2e/pages/dashboard/figures.py + period_filter.py and e2e/specs/dashboard.md
// 'Screen (verified live)' (QA tenant, V 4.3.598.b, 09-Oct-2026): main region, card = innermost div with its title link and
// its h4 "₹current from ₹previous", picker = button named by the period, options = links, Custom = two text boxes +
// Apply; the first paint is the last sync (callType 0), a period choice / Refresh recalculates (callType 1).
// The Dashboard tab as dashboard/TC_DASH_012 (passed 20-Nov-2026).
const PERIODS = ['Today', 'This Week', 'This Month', 'Previous Month', 'Yesterday', 'Last 7 Days', 'Last 30 Days'];
const PICKER_LABEL = new RegExp(`^(${PERIODS.join('|')}|\\d{2}-\\d{2}-\\d{4} To \\d{2}-\\d{2}-\\d{4})$`);
const FIGURES = /^₹(-?\d+(?:\.\d+)?) from ₹(-?\d+(?:\.\d+)?)$/;
const PERCENT = /^-?\d+(?:\.\d+)?%$/;
const CARDS = ['Net Sale', 'Net Purchase', 'Gross Profit'] as const;
type Card = (typeof CARDS)[number];
type Figures = { text: string; current: number; previous: number; percentText: string };
const HEADER_CALL = /DashBoard\/MainDashboardHeaderData/i;

const main = (app: App) => app.page.getByRole('main');
const picker = (app: App) => main(app).getByRole('button', { name: PICKER_LABEL });
const cardBox = (app: App, c: Card) => main(app).locator('div')
  .filter({ has: app.page.getByRole('link', { name: c, exact: true }) })
  .filter({ has: app.page.getByRole('heading', { level: 4 }) }).last();
const cardH4 = (app: App, c: Card) => cardBox(app, c).getByRole('heading', { level: 4 });
const same3 = (a: number, b: number) => Math.round(a * 1000) === Math.round(b * 1000);

/** Alt+H, the 'Dashboard' tab, the /dashboard screen. */
async function openDashboard(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//*[@role="tab" or contains(@class,"nav-link")][normalize-space()="Dashboard"]', { optional: true, note: 'Dashboard tab' });
  await expect(app.page, 'the /dashboard screen is open').toHaveURL(/\/dashboard/);
}

/** The three cards show "₹current from ₹previous" (no spinner left). */
async function cardsLoaded(app: App): Promise<void> {
  for (const c of CARDS) await expect(cardH4(app, c), `card ${c} has stopped loading`).toHaveText(FIGURES, { timeout: 90000 });
}

async function readCard(app: App, c: Card): Promise<Figures> {
  const text = ((await cardH4(app, c).innerText()) || '').replace(/\s+/g, ' ').trim();
  const m = FIGURES.exec(text);
  expect(m, `card ${c} shows "₹current from ₹previous" (read: ${text})`).toBeTruthy();
  const percentText = ((await cardBox(app, c).getByText(PERCENT).first().innerText()) || '').trim();
  await app.note(`${c}: ${text}  ${percentText}`);
  return { text, current: Number(m![1]), previous: Number(m![2]), percentText };
}

const isRecalc = (r: Response) => HEADER_CALL.test(r.url()) && /callType"?\s*[:=]\s*1\b/.test(`${r.request().postData() ?? ''}${r.url()}`);

/** Runs `action` (a period choice / Refresh Dashboard) and waits for the recalculated header data (callType 1). */
async function recalculated(app: App, action: () => Promise<void>): Promise<{ sent: string; header: Record<string, number> }> {
  const wait = app.page.waitForResponse(isRecalc, { timeout: 90000 });
  wait.catch(() => undefined);
  await action();
  const r = await wait;
  const body = (await r.json().catch(() => null)) as { Data?: { DashBoardHeader?: { Keys: string; Value: number }[] } } | null;
  const header: Record<string, number> = {};
  for (const row of body?.Data?.DashBoardHeader ?? []) header[row.Keys] = Number(row.Value);
  await app.sleep(2);
  await cardsLoaded(app);
  return { sent: r.request().postData() ?? '', header };
}

/** Period picker > `label`; waits for the recalculation and the new label. When `label` is already chosen the app may
 *  send nothing for the same choice, so Refresh Dashboard recalculates it instead. */
async function choosePeriod(app: App, label: string): Promise<{ sent: string; header: Record<string, number> }> {
  if ((await periodLabel(app)) === label) {
    await app.note(`"${label}" is already chosen: Refresh Dashboard recalculates it`);
    return refreshDashboard(app);
  }
  await picker(app).click();
  const opt = main(app).getByRole('link', { name: label, exact: true });
  await expect(opt, `the picker offers "${label}"`).toBeVisible();
  const got = await recalculated(app, () => opt.click());
  await expect(picker(app), `the picker reads "${label}"`).toHaveText(label, { timeout: 60000 });
  return got;
}

async function refreshDashboard(app: App): Promise<{ sent: string; header: Record<string, number> }> {
  return recalculated(app, () => main(app).getByRole('button', { name: 'Refresh Dashboard' }).click());
}

async function periodLabel(app: App): Promise<string> {
  await expect(picker(app), 'the period picker is shown').toBeVisible({ timeout: 60000 });
  return ((await picker(app).innerText()) || '').trim();
}

/** The period is kept for the login: put the noted one back (a custom range cannot be typed back exactly: Last 30 Days,
 *  the app's first choice; ai-projects spec N5). */
async function restorePeriod(app: App, label: string): Promise<void> {
  if (!label) return;
  const want = PERIODS.includes(label) ? label : 'Last 30 Days';
  try {
    await openDashboard(app);
    if ((await periodLabel(app)) !== want) await choosePeriod(app, want);
  } catch (e) {
    console.log(`  [clean-up] period not put back to ${want}: ${String(e).split('\n')[0]}`);
  }
}
// ---------------------------------------------------------------- end of the local helpers

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tile = (app: App, name: string) => main(app).getByRole('link', { name: new RegExp(`^${esc(name)}\\s*₹?\\s*-?\\d+(?:\\.\\d+)?$`) }).first();

/** Click tile `name` and check the screen that opens: a report matching `report`, showing the tile's figure. */
async function drill(app: App, name: string, report: RegExp): Promise<void> {
  await expect(tile(app, name), `tile "${name}" is shown`).toBeVisible({ timeout: 90000 });
  await tile(app, name).scrollIntoViewIfNeeded().catch(() => undefined);
  const text = ((await tile(app, name).innerText()) || '').replace(/\s+/g, ' ').trim();
  const fig = Math.abs(Number(/(-?\d+(?:\.\d+)?)$/.exec(text)?.[1] ?? 'NaN'));
  await app.note(`tile: ${text}`);
  await tile(app, name).click();
  await app.sleep(5);
  await app.screenshot(`TC_DASH_016_${name.replace(/\s+/g, '_')}`);
  const url = app.page.url();
  await app.note(`after the click: ${url}`);
  // Expected: the tile opens the matching report ...
  expect(new URL(url).pathname, `${name}: the click opens a report (leaves the dashboard)`).not.toMatch(/^\/(dashboard)?$/);
  // the report's route and its headings (not the side menu, which names every report)
  const heads = (await app.page.locator('main h1:visible, main h2:visible, main h3:visible').allInnerTexts().catch(() => [] as string[])).join(' | ');
  expect(`${new URL(url).pathname} ${heads}`, `${name}: the report opened matches ${report}`).toMatch(report);
  const body = ((await main(app).innerText().catch(() => '')) || '').replace(/,/g, '');
  // ... with the same figure
  expect(body, `${name}: the report shows the tile's figure ${fig.toFixed(2)}`).toContain(fig.toFixed(2));
}

async function back(app: App): Promise<void> {
  await app.press('Alt+H', { note: 'Alt+H' });
  await openDashboard(app);
  await cardsLoaded(app);
}

test('Clicking a Fund Summary / Outstanding tile drills into the report. UNVERIFIED (KB silent).',
  { tag: ['@TC_DASH_016', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_016', createsData: false });

  await test.step('1. Log in and open the company', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step('2. Click Dashboard in the left menu (or press Alt+H) so the /dashboard screen opens', async () => {
    await openDashboard(app);
  });

  await test.step('3. Wait until the summary cards stop loading', async () => {
    await cardsLoaded(app);
  });

  await test.step('4. Scroll to Fund Summary and click the "Cash Balance" tile', async () => {
    await drill(app, 'Cash Balance', /cash|ledger/i);
  });

  await test.step('5. Note which screen (if any) opens; press Alt+H to return', async () => {
    await back(app);
  });

  await test.step('6. Click "Bank Balance", then in Outstanding In Value click "Current Receivable" and "Overdue Payable", returning with Alt+H each time', async () => {
    await drill(app, 'Bank Balance', /bank|ledger/i);
    await back(app);
    await drill(app, 'Current Receivable', /outstanding|receivable/i);
    await back(app);
    await drill(app, 'Overdue Payable', /outstanding|payable/i);
    await back(app);
  });
});
