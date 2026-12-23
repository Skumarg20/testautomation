// TC_DASH_004: Choosing a period relabels the picker and reloads the figures for that period.   (P2; dashboard DB-04)
// Source: test-cases/library/dashboard.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: see the local helpers (ai-projects e2e/pages/dashboard/period_filter.py + figures.py, seen live 09-Oct-2026).
// "Recalculated for the chosen period" is proven by the app's own call: each choice must send DashBoard/
// MainDashboardHeaderData with callType 1 (recalculate) and the cards must then show exactly the Total / Previous Sale
// and Purchase that call returned (as ai-projects figures.py does). The tile sections reload with the same choice; no
// error toast may appear.
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General" - any QA trade company works).
// Test data: none. Not destructive: the noted period is put back at the end (the period is kept for the login).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Response } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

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

const fmt3 = (n: number) => n.toFixed(3);

/** The Net Sale / Net Purchase cards show what the recalculated header call returned. */
async function cardsShow(app: App, header: Record<string, number>, period: string): Promise<void> {
  for (const [c, cur, prev] of [['Net Sale', 'Total Sale', 'Previous Sale'], ['Net Purchase', 'Total Purchase', 'Previous Purchase']] as const) {
    expect(header[cur], `${period}: the recalculated call returned ${cur}`).not.toBeUndefined();
    await expect(cardH4(app, c), `${period}: ${c} is recalculated for the period (₹${fmt3(header[cur])} from ₹${fmt3(header[prev])})`)
      .toHaveText(`₹${fmt3(header[cur])} from ₹${fmt3(header[prev])}`, { timeout: 90000 });
  }
}

async function noErrors(app: App, since: number): Promise<void> {
  const errs = (await getToasts(app.page)).filter((t) => Number(t.at ?? 0) >= since).map((t) => String(t.t ?? ''))
    .filter((t) => /error|fail|unable|went wrong/i.test(t));
  expect(errs, 'no error message is shown').toEqual([]);
}

test('Choosing a period relabels the picker and reloads the figures for that period.',
  { tag: ['@TC_DASH_004', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_004', createsData: false });
  let label = '';
  let since = 0;

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(os.COMPANY);
    });

    await test.step('2. Click Dashboard in the left menu (or press Alt+H) so the /dashboard screen opens', async () => {
      await openDashboard(app);
    });

    await test.step('3. Wait until the summary cards stop loading', async () => {
      await cardsLoaded(app);
    });

    await test.step('4. Note the current period label and the three card figures', async () => {
      label = await periodLabel(app);
      await app.note(`Period before: ${label}`);
      for (const c of CARDS) await readCard(app, c);
    });

    await test.step('5-6. Click the period picker and choose "Today"; wait for the cards to reload', async () => {
      since = await pageNow(app.page);
      const got = await choosePeriod(app, 'Today');
      // Expected 1: the picker button reads "Today"
      await expect(picker(app), 'the picker reads "Today"').toHaveText('Today');
      // Expected 2: the figures are recalculated for Today
      expect(got.sent, 'the reload asks for the period Today').not.toBe('');
      await cardsShow(app, got.header, 'Today');
      for (const c of CARDS) await readCard(app, c);
      // Expected 3: the tile sections reload too; no error message
      await expect(main(app).getByText(/^New Added/i).first(), 'the tile sections are shown after the reload').toBeVisible({ timeout: 60000 });
      await noErrors(app, since);
    });

    await test.step('7. Open the picker again and choose "Previous Month"', async () => {
      since = await pageNow(app.page);
      const got = await choosePeriod(app, 'Previous Month');
      await expect(picker(app), 'the picker reads "Previous Month"').toHaveText('Previous Month');
      await cardsShow(app, got.header, 'Previous Month');
      for (const c of CARDS) await readCard(app, c);
      await expect(main(app).getByText(/^New Added/i).first(), 'the tile sections are shown after the reload').toBeVisible({ timeout: 60000 });
      await noErrors(app, since);
      await app.screenshot('TC_DASH_004_previous_month');
    });
  } finally {
    await app.cleanup(async () => {
      await restorePeriod(app, label);
    });
  }
});
