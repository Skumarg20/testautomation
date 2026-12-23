// TC_DASH_006: Refresh Dashboard recalculates and moves "Last Sync" to now. UNVERIFIED (seen live: the first paint shows the figures of the last sync).   (P2; dashboard DB-06)
// Source: test-cases/library/dashboard.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: see the local helpers (ai-projects e2e/pages/dashboard/figures.py; "Last Sync : dd-mm-yyyy | hh:mm AM", seen
// live 09-Oct-2026); Last Sync parsing as utilities/TC_UTIL_027.
// Expected 2 needs "a sale saved just before Refresh": the script saves its own credit sale bill of ₹1,000 (20 x ₹50 of
// QA_Item_Exempt, 0% GST, so taxable = ₹1,000) for a NEW party, with the period "Today" (a period that covers today). Net
// Sale must then move by exactly ₹1,000 at Refresh, and NOT before it (expected 3: the first paint shows the last sync).
// Sale bill steps: lib/outstandingSteps.ts (live-verified by FE_OS_004 in this company).
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General" - any QA trade company works).
// Test data the script makes itself: party QA_Party_DASH_006_<time> and its sale bill (deleted at the end).
// Destructive: creates and deletes one sale bill in the QA company; the noted period is put back.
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

const AMOUNT = 1000;
const pad = (n: number) => String(n).padStart(2, '0');

/** 'Last Sync : 16-12-2026 | 10:42 AM' -> { date: '16-12-2026', minutes: 642 } (null when not read). */
function parseSync(line: string): { date: string; minutes: number } | null {
  const d = line.match(/(\d{2})[-/](\d{2})[-/](\d{4})/);
  const t = line.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i);
  if (!d || !t) return null;
  let h = Number(t[1]) % (t[3] ? 12 : 24);
  if (t[3] && /pm/i.test(t[3])) h += 12;
  return { date: `${d[1]}-${d[2]}-${d[3]}`, minutes: h * 60 + Number(t[2]) };
}

test('Refresh Dashboard recalculates and moves "Last Sync" to now. UNVERIFIED (seen live: the first paint shows the figures of the last sync).',
  { tag: ['@TC_DASH_006', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_006', createsData: true });
  const party = os.freshName('QA_Party_DASH_006');
  const lastSync = app.page.getByText(/Last Sync\s*:/).first();
  const readSync = async () => ((await lastSync.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  let label = '';
  let bill = '';
  let saleBefore = 0;
  let syncBefore = '';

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

    await test.step('Expected 2 data: period "Today"; note Net Sale; save one sale of ₹1,000 just before Refresh', async () => {
      await choosePeriod(app, 'Today');
      saleBefore = (await readCard(app, 'Net Sale')).current;
      bill = await os.saleBill(app, party, AMOUNT, { create: true });
      expect(bill, 'the test sale bill is saved (it has a number)').toBeTruthy();
      await openDashboard(app);
      await cardsLoaded(app);
      // Expected 3: before Refresh the first paint shows the figures of the previous sync (the new sale is not in yet)
      expect((await readCard(app, 'Net Sale')).current, 'before Refresh: Net Sale is still the figure of the previous sync').toBeCloseTo(saleBefore, 3);
    });

    await test.step('4. Read the "Last Sync : dd-mm-yyyy | hh:mm AM" line under the dashboard title', async () => {
      syncBefore = await readSync();
      await app.note(`Last Sync before: ${syncBefore}`);
      expect(syncBefore, 'the Last Sync line has the form "Last Sync : dd-mm-yyyy | hh:mm AM"').toMatch(/^Last Sync : \d{2}-\d{2}-\d{4} \| \d{2}:\d{2} [AP]M$/);
    });

    await test.step('5-6. Click the "Refresh Dashboard" button; wait for the cards and tiles to reload', async () => {
      await refreshDashboard(app);
      await app.sleep(2);
    });

    await test.step('7. Read the Last Sync line again', async () => {
      const after = await readSync();
      await app.note(`Last Sync after: ${after}`);
      await app.screenshot('TC_DASH_006');
      const a = parseSync(after);
      expect(a, `the Last Sync line has a date and a time: ${after}`).not.toBeNull();
      // Expected 1: today's date and the current time (within a minute)
      const now = new Date();
      expect(a!.date, "Last Sync shows today's date").toBe(`${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()}`);
      expect(Math.abs(a!.minutes - (now.getHours() * 60 + now.getMinutes())), 'Last Sync shows the current time (within a minute)').toBeLessThanOrEqual(1);
      // Expected 2: recalculated - the sale saved just before Refresh is now in Net Sale (taxable ₹1,000, 0% GST)
      const ns = (await readCard(app, 'Net Sale')).current;
      expect(same3(ns, saleBefore + AMOUNT), `Net Sale = ${saleBefore.toFixed(3)} + ${AMOUNT} after Refresh (read ${ns.toFixed(3)})`).toBe(true);
    });
  } finally {
    await app.cleanup(async () => {
      if (bill) await os.deleteBill(app, bill);
      await os.home(app);
      await restorePeriod(app, label);
    });
  }
});
