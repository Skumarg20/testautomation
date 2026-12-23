// TC_DASH_014: A custom range whose From is after To is refused. UNVERIFIED expected behaviour.   (P2; dashboard DB-14)
// Source: test-cases/library/dashboard.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: see the local helpers (ai-projects e2e/pages/dashboard/period_filter.py, seen live 09-Oct-2026).
// Expected 1 allows two ways to refuse: a message (From date cannot be after To date) or Apply staying disabled; in both
// the picker label and the figures must not change, and no recalculation with the reversed range may be sent.
// Known defect D2 (sheet): today the reversed range is applied silently (cards ₹0.000) - this case then FAILS; log it.
// QUESTION: the refusal (message vs disabled Apply vs swapping the dates) and the message text are not decided (ai-projects
// spec N2); the message is matched by the sheet's words.
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General" - any QA trade company works).
// Test data: none. Not destructive: step 8 (and the clean-up) puts the noted period back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Request, Response } from '@playwright/test';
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

const REFUSED = /from\s*date.{0,40}(cannot|can't|can not|must not|should not|not be).{0,20}(after|greater)|to\s*date.{0,40}(before|less|smaller)|invalid\s*(date\s*)?range/i;

test('A custom range whose From is after To is refused. UNVERIFIED expected behaviour.',
  { tag: ['@TC_DASH_014', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_014', createsData: false });
  const page = app.page;
  const fromBox = () => main(app).getByRole('textbox').nth(0);
  const toBox = () => main(app).getByRole('textbox').nth(1);
  const apply = () => main(app).getByRole('button', { name: 'Apply', exact: true });
  const sent: string[] = [];
  const watch = (r: Request) => { if (HEADER_CALL.test(r.url()) && /callType"?\s*[:=]\s*1\b/.test(`${r.postData() ?? ''}${r.url()}`)) sent.push(r.postData() ?? r.url()); };
  let label = '';
  const before: Record<string, string> = {};

  try {
    await test.step('1-3. Log in and open the company; click Dashboard in the left menu (or press Alt+H); wait until the summary cards stop loading', async () => {
      await app.useCompany(os.COMPANY);
      await openDashboard(app);
      await cardsLoaded(app);
      // precondition: note the current period to set it back at the end
      label = await periodLabel(app);
      for (const c of CARDS) before[c] = (await readCard(app, c)).text;
      await app.note(`Period before: ${label}`);
    });

    await test.step('4. Click the period picker and choose "Custom"', async () => {
      page.on('request', watch);
      await picker(app).click();
      await main(app).getByText('Custom', { exact: true }).first().click();
      await expect(fromBox(), 'the From box is shown').toBeVisible();
    });

    await test.step('5. Type From 31-10-2026 and press Tab', async () => {
      await fromBox().fill('31-10-2026');
      await fromBox().press('Tab');
      await app.sleep(1);
    });

    await test.step('6. Type To 01-10-2026 and press Tab', async () => {
      await toBox().fill('01-10-2026');
      await toBox().press('Tab');
      await app.sleep(1);
      await app.note(`From ${await fromBox().inputValue()} / To ${await toBox().inputValue()}`);
    });

    await test.step('7. Click "Apply"', async () => {
      const t0 = await pageNow(page);
      const disabled = await apply().isDisabled().catch(() => false);
      if (!disabled) {
        await apply().click();
        await app.sleep(5);
      }
      await app.screenshot('TC_DASH_014');
      const said = (await getToasts(page)).filter((t) => Number(t.at ?? 0) >= t0).map((t) => String(t.t ?? '')).join(' | ');
      const shown = ((await page.locator('ngb-modal-window:visible, .alert:visible, .invalid-feedback:visible, .text-danger:visible').allInnerTexts().catch(() => [])) || []).join(' | ');
      await app.note(`Apply disabled: ${disabled}; messages: ${said || '-'} / ${shown || '-'}`);
      // Expected 1: refused with a message (From date cannot be after To date) or Apply stays disabled ...
      expect(disabled || REFUSED.test(`${said} ${shown}`), 'the reversed range is refused: a message "From date cannot be after To date" or Apply disabled').toBe(true);
      // ... and the picker label and the figures do not change (no recalculation with the reversed range)
      expect(sent, 'no recalculation was sent for the reversed range').toEqual([]);
      await page.keyboard.press('Escape');
      await app.sleep(1);
      expect(await periodLabel(app), 'the picker label did not change').toBe(label);
      for (const c of CARDS) expect((await readCard(app, c)).text, `${c}: figures did not change`).toBe(before[c]);
    });

    await test.step('8. Set the period back to the noted one', async () => {
      page.off('request', watch);
      await restorePeriod(app, label);
      label = '';
    });
  } finally {
    page.off('request', watch);
    await app.cleanup(async () => {
      await page.keyboard.press('Escape').catch(() => undefined);
      await restorePeriod(app, label);
    });
  }
});
