// TC_DASH_003: The period picker offers predefined ranges and a custom range. Exact option list UNVERIFIED in KB.   (P2; dashboard DB-03)
// Source: test-cases/library/dashboard.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: see the local helpers (ai-projects e2e/pages/dashboard/period_filter.py: picker button named by the period,
// option links, two text boxes From / To and "Apply"; seen live 09-Oct-2026).
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General" - any QA trade company works).
// Test data: none. Not destructive: the picker is closed without Apply (the clean-up puts the noted period back in case
// the app applied something anyway).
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

const OFFERED = ['Today', 'This Week', 'This Month', 'Previous Month', 'Yesterday', 'Last 7 Days', 'Last 30 Days', 'Custom'];

test('The period picker offers predefined ranges and a custom range. Exact option list UNVERIFIED in KB.',
  { tag: ['@TC_DASH_003', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_003', createsData: false });
  const page = app.page;
  let label = '';
  const before: Record<string, string> = {};
  const recalcs: string[] = [];
  const watch = (r: Request) => { if (HEADER_CALL.test(r.url()) && /callType"?\s*[:=]\s*1\b/.test(`${r.postData() ?? ''}${r.url()}`)) recalcs.push(r.postData() ?? r.url()); };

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
      await app.note(`Period before: ${label}`);
    });

    await test.step('4. Click the period picker button at the top of the dashboard (it is labelled with the current period, e.g. "Last 30 Days")', async () => {
      page.on('request', watch);
      await picker(app).click();
      await app.sleep(1);
    });

    await test.step('5. Read the options in the drop-down', async () => {
      await app.screenshot('TC_DASH_003_options');
      // Expected 1: Today, This Week, This Month, Previous Month, Yesterday, Last 7 Days, Last 30 Days and Custom
      for (const o of OFFERED.slice(0, 7)) {
        await expect(main(app).getByRole('link', { name: o, exact: true }), `the drop-down lists "${o}"`).toBeVisible();
      }
      await expect(main(app).getByText('Custom', { exact: true }).first(), 'the drop-down lists "Custom"').toBeVisible();
    });

    await test.step('6. Click "Custom"', async () => {
      await main(app).getByText('Custom', { exact: true }).first().click();
      await app.sleep(1);
    });

    await test.step('7. Look at the date boxes and button that appear', async () => {
      // Expected 2: two date boxes (From, To) and an "Apply" button
      await expect(main(app).getByRole('textbox').nth(0), 'the From date box').toBeVisible();
      await expect(main(app).getByRole('textbox').nth(1), 'the To date box').toBeVisible();
      await expect(main(app).getByRole('button', { name: 'Apply', exact: true }), 'the "Apply" button').toBeVisible();
      await app.screenshot('TC_DASH_003_custom');
    });

    await test.step('8. Press Esc / click outside to close the picker without applying', async () => {
      await page.keyboard.press('Escape');
      await app.sleep(1);
      if (await main(app).getByRole('button', { name: 'Apply', exact: true }).isVisible().catch(() => false)) {
        await page.getByText(/Last Sync\s*:/).first().click();      // outside the picker
        await app.sleep(1);
      }
      await expect(main(app).getByRole('button', { name: 'Apply', exact: true }), 'the picker is closed').toBeHidden();
      await app.sleep(3);
      // Expected 3: closing without Apply changes neither the period label nor the figures
      expect(await periodLabel(app), 'the period label is unchanged').toBe(label);
      for (const c of CARDS) expect((await readCard(app, c)).text, `${c}: figures unchanged`).toBe(before[c]);
      expect(recalcs, 'no recalculation was sent (nothing applied)').toEqual([]);
    });
  } finally {
    page.off('request', watch);
    await app.cleanup(async () => {
      await restorePeriod(app, label);
    });
  }
});
