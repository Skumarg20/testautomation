// TC_DASH_017: Previous period equals 0: percentage shows 0.000%, not a division error (seen live).   (P2; dashboard DB-17)
// Source: test-cases/library/dashboard.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: see the local helpers (ai-projects e2e/pages/dashboard/figures.py, seen live 09-Oct-2026).
// Step 4 "choose a period whose previous period has no business": the script tries the predefined periods in turn until a
// card reads "₹x from ₹0.000" (the company's data decides which one). None found -> the precondition is missing and the
// case FAILS with that reason (the sheet's fallback "use a new QA company" is not scripted).
// QUESTION: the title says the percentage shows 0.000%, the expected says "a number such as 0.000%", and ai-projects spec
// N4 asks whether previous 0 with a non-zero current should show 0 or 100%. The title's 0.000% is asserted.
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General" - any QA trade company works).
// Test data: none. Not destructive: the noted period is put back.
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

test('Previous period equals 0: percentage shows 0.000%, not a division error (seen live).',
  { tag: ['@TC_DASH_017', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_017', createsData: false });
  let label = '';
  let since = 0;
  let found: { period: string; card: Card; f: Figures }[] = [];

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
      since = await pageNow(app.page);
    });

    await test.step('4. Choose a period whose previous period has no business (e.g. This Month when last month had no purchase)', async () => {
      for (const p of ['This Month', 'This Week', 'Today', 'Yesterday', 'Last 7 Days', 'Previous Month', 'Last 30 Days']) {
        await choosePeriod(app, p);
        for (const c of CARDS) {
          const f = await readCard(app, c);
          if (f.previous === 0) found.push({ period: p, card: c, f });
        }
        if (found.length) break;
      }
      await app.note(`cards with a previous figure of 0: ${JSON.stringify(found.map((x) => `${x.period} / ${x.card}: ${x.f.text} ${x.f.percentText}`))}`);
      expect(found.length, 'precondition: a period exists where a card reads "₹x from ₹0.000"').toBeGreaterThan(0);
    });

    await test.step('5. Look at the card whose line reads "₹x from ₹0.000"', async () => {
      await app.screenshot('TC_DASH_017');
      for (const { period, card, f } of found) {
        expect(f.text, `${period} / ${card}: the line reads "₹x from ₹0.000"`).toMatch(/ from ₹0\.000$/);
        // Expected 1: a number such as 0.000% - never NaN, Infinity, -Infinity or an error
        expect(f.percentText, `${period} / ${card}: the percentage is a number`).toMatch(/^-?\d+\.\d{3}%$/);
        const all = ((await cardBox(app, card).innerText()) || '').replace(/\s+/g, ' ');
        expect(all, `${period} / ${card}: no NaN / Infinity on the card`).not.toMatch(/NaN|Infinity|error/i);
        // title: the percentage shows 0.000% (QUESTION above)
        expect(f.percentText, `${period} / ${card}: previous 0 shows 0.000%`).toBe('0.000%');
      }
      // Expected 2: the page does not throw an error message
      const errs = (await getToasts(app.page)).filter((t) => Number(t.at ?? 0) >= since).map((t) => String(t.t ?? ''))
        .filter((t) => /error|fail|unable|went wrong/i.test(t));
      expect(errs, 'no error message on the page').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      await restorePeriod(app, label);
    });
  }
});
