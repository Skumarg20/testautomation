// TC_DASH_015: A custom range outside the books year is refused (min/max attributes 2026-04-01..2027-03-31 seen live). UNVERIFIED.   (P2; dashboard DB-15)
// Source: test-cases/library/dashboard.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: see the local helpers (ai-projects e2e/pages/dashboard/period_filter.py; the From / To boxes carry min
// 2026-04-01 and max 2027-03-31, seen live 09-Oct-2026).
// "Not applied" is proven on the wire: while the out-of-year ranges are typed and applied, no recalculation (callType 1)
// may ask for a fromDate / toDate outside 2026-04-01..2027-03-31, and the label and figures keep the previous period.
// Defect D1 (TC_DASH_013) may turn a typed date into another day (01-04-2026 became 2026-01-04 and was accepted).
// QUESTION: refuse with a message or with the calendar only is not decided (ai-projects spec N2); either passes here.
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General"; books year 01-04-2026 to 31-03-2027).
// Test data: none. Not destructive: step 8 sets the period back to Last 30 Days (the clean-up puts the noted one back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Request, Response } from '@playwright/test';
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

const BOOKS_FROM = '2026-04-01';
const BOOKS_TO = '2027-03-31';

test('A custom range outside the books year is refused (min/max attributes 2026-04-01..2027-03-31 seen live). UNVERIFIED.',
  { tag: ['@TC_DASH_015', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_015', createsData: false });
  const page = app.page;
  const fromBox = () => main(app).getByRole('textbox').nth(0);
  const toBox = () => main(app).getByRole('textbox').nth(1);
  const apply = () => main(app).getByRole('button', { name: 'Apply', exact: true });
  const sent: string[] = [];
  const watch = (r: Request) => { if (HEADER_CALL.test(r.url()) && /callType"?\s*[:=]\s*1\b/.test(`${r.postData() ?? ''}${r.url()}`)) sent.push(r.postData() ?? r.url()); };
  let label = '';
  const before: Record<string, string> = {};

  /** Custom From / To typed (Tab after each), Apply when it can be clicked; then the checks of the expected. */
  async function tryRange(from: string, to: string, shot: string): Promise<void> {
    if (!(await fromBox().isVisible().catch(() => false))) {
      await picker(app).click();
      await main(app).getByText('Custom', { exact: true }).first().click();
    }
    await expect(fromBox(), 'the From box is shown').toBeVisible();
    // Expected 1: the date box limits are the books year
    await expect(fromBox(), 'From box min = start of the books year').toHaveAttribute('min', BOOKS_FROM);
    await expect(fromBox(), 'From box max = end of the books year').toHaveAttribute('max', BOOKS_TO);
    await fromBox().fill(from);
    await fromBox().press('Tab');
    await toBox().fill(to);
    await toBox().press('Tab');
    await app.note(`typed ${from} - ${to}; boxes show ${await fromBox().inputValue()} - ${await toBox().inputValue()}`);
    if (!(await apply().isDisabled().catch(() => false))) {
      await apply().click();
      await app.sleep(5);
    }
    await app.screenshot(shot);
    await page.keyboard.press('Escape');
    await app.sleep(1);
    // Expected 1: the range is not applied - no recalculation outside the books year
    const outside = sent.filter((b) => {
      const f = /fromDate"?\s*[:=]\s*"?(\d{4}-\d{2}-\d{2})/.exec(b)?.[1] ?? '';
      const t = /toDate"?\s*[:=]\s*"?(\d{4}-\d{2}-\d{2})/.exec(b)?.[1] ?? '';
      return (f && (f < BOOKS_FROM || f > BOOKS_TO)) || (t && (t < BOOKS_FROM || t > BOOKS_TO));
    });
    expect(outside, `${from} - ${to}: no range outside ${BOOKS_FROM}..${BOOKS_TO} was applied`).toEqual([]);
    // Expected 2: the figures and the label keep the previous period
    expect(await periodLabel(app), `${from} - ${to}: the label keeps the previous period`).toBe(label);
    for (const c of CARDS) expect((await readCard(app, c)).text, `${from} - ${to}: ${c} keeps the previous figures`).toBe(before[c]);
  }

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(os.COMPANY);
    });

    await test.step('2. Click Dashboard in the left menu (or press Alt+H) so the /dashboard screen opens', async () => {
      await openDashboard(app);
    });

    await test.step('3. Wait until the summary cards stop loading', async () => {
      await cardsLoaded(app);
      label = await periodLabel(app);
      for (const c of CARDS) before[c] = (await readCard(app, c)).text;
    });

    await test.step('4. Click the period picker and choose "Custom"', async () => {
      page.on('request', watch);
      await picker(app).click();
      await main(app).getByText('Custom', { exact: true }).first().click();
      await expect(fromBox(), 'the From box is shown').toBeVisible();
    });

    await test.step('5-6. Type From 01-03-2026 (before the books year) and press Tab; type To 15-04-2026 and click "Apply"', async () => {
      await tryRange('01-03-2026', '15-04-2026', 'TC_DASH_015_before_year');
    });

    await test.step('7. Repeat with From 01-03-2027 and To 15-04-2027 (after the books year)', async () => {
      await tryRange('01-03-2027', '15-04-2027', 'TC_DASH_015_after_year');
    });

    await test.step('8. Set the period back to Last 30 Days', async () => {
      page.off('request', watch);
      await choosePeriod(app, 'Last 30 Days');
    });
  } finally {
    page.off('request', watch);
    await app.cleanup(async () => {
      await page.keyboard.press('Escape').catch(() => undefined);
      await restorePeriod(app, label);
    });
  }
});
