// TC_DASH_013: A custom date typed in the app's dd-mm-yyyy format keeps that date (MB-024396 "date filter is not working").   (P2; dashboard DB-13)
// Source: test-cases/library/dashboard.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: see the local helpers (ai-projects e2e/pages/dashboard/period_filter.py: the open menu holds the only two text
// boxes of the dashboard, From then To; typed with fill + Tab as a user; seen live 09-Oct-2026).
// "The figures are for October 2026" is proven by the recalculation Apply sends: its body must carry fromDate 2026-10-01
// and toDate 2026-10-31.
// Known defect D1 (sheet): the box reads typed text as mm-dd-yyyy (shows 10-01-2026, sends 2026-01-10). This case then
// FAILS on purpose; log it against MB-024396.
// The dates are the sheet's fixed dates (inside the books year 01-04-2026..31-03-2027); they are typed as they are.
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General" - any QA trade company works).
// Test data: none. Not destructive: the noted period is put back (a custom one as Last 30 Days, ai-projects spec N5).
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

const FROM = '01-10-2026';
const TO = '31-10-2026';

test('A custom date typed in the app\'s dd-mm-yyyy format keeps that date (MB-024396 "date filter is not working").',
  { tag: ['@TC_DASH_013', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_013', createsData: false });
  const fromBox = () => main(app).getByRole('textbox').nth(0);
  const toBox = () => main(app).getByRole('textbox').nth(1);
  let label = '';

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
    });

    await test.step('4. Click the period picker and choose "Custom"', async () => {
      await picker(app).click();
      await main(app).getByText('Custom', { exact: true }).first().click();
      await expect(fromBox(), 'the From box is shown').toBeVisible();
    });

    await test.step('5. In the From box type 01-10-2026 (dd-mm-yyyy, the format used everywhere on screen) and press Tab', async () => {
      await fromBox().fill(FROM);
      await fromBox().press('Tab');
      await app.sleep(1);
    });

    await test.step('6. Read the From box', async () => {
      await app.note(`From box: ${await fromBox().inputValue()}`);
      // Expected 1: From still shows 01-10-2026 after Tab (not 10-01-2026; defect D1)
      await expect(fromBox(), 'From still shows 01-10-2026 after Tab (not 10-01-2026)').toHaveValue(FROM);
    });

    await test.step('7. In the To box type 31-10-2026 and press Tab; read the To box', async () => {
      await toBox().fill(TO);
      await toBox().press('Tab');
      await app.sleep(1);
      await app.note(`To box: ${await toBox().inputValue()}`);
      await expect(toBox(), 'To shows 31-10-2026 after Tab').toHaveValue(TO);
    });

    await test.step('8. Click "Apply" and read the picker label', async () => {
      const got = await recalculated(app, () => main(app).getByRole('button', { name: 'Apply', exact: true }).click());
      await app.note(`Apply sent: ${got.sent}`);
      await app.screenshot('TC_DASH_013');
      // Expected 2: label "01-10-2026 To 31-10-2026" and the figures are for October 2026
      await expect(picker(app), `the picker reads "${FROM} To ${TO}"`).toHaveText(`${FROM} To ${TO}`, { timeout: 60000 });
      expect(got.sent, 'the figures are asked for from 2026-10-01').toMatch(/fromDate"?\s*[:=]\s*"?2026-10-01/);
      expect(got.sent, 'the figures are asked for up to 2026-10-31').toMatch(/toDate"?\s*[:=]\s*"?2026-10-31/);
    });
  } finally {
    await app.cleanup(async () => {
      await app.page.keyboard.press('Escape').catch(() => undefined);
      await restorePeriod(app, label);
    });
  }
});
