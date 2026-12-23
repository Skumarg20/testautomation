// TC_CMAS_243: New Added tile counts a ledger created today   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: dashboard tiles are links "<Name> <count>" in the New Added section (Items, Agency, Customer, Category,
// Supplier; ai-projects e2e/pages/dashboard/figures.py + specs/dashboard.md, seen live 09-Oct-2026); period picker and the
// recalculation call as the TC_DASH_* specs. Ledger create = Alt+L 'Ledger Master' > F2 'Create Party' (accounting/
// TC_ACC_002, seen live 11-Dec-2026); ledger delete = the Ledger Master row's Delete button (Griddeletetbtn<id>, as the
// Item List and TC_AUTH_031 rows; TODO live: not recorded on the Ledger Master list) and its confirmation.
// QUESTION: the sheet says "the 'New Added' count"; New Added has five tiles and a Sundry Debtors ledger is a customer, so
// the "Customer" tile is the one asserted (+1, then back); UNVERIFIED in the KB that ledgers are counted at all.
// The period "Today" is chosen first (a period that covers today; the count is per period) and the noted one is put back.
// Company: QA Billing General (the sheet's).
// Test data the script makes itself: ledger QA_Ledger_NewAdded_CMAS_243_<time> (the sheet's QA_Ledger_NewAdded, made
// unique per run), Sundry Debtors, deleted in step 5.
// Destructive: creates and deletes one ledger.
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

const COMPANY = 'QA Billing General';
const TILE = 'Customer';
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tile = (app: App, name: string) => main(app).getByRole('link', { name: new RegExp(`^${esc(name)}\\s*₹?\\s*-?\\d+(?:\\.\\d+)?$`) }).first();
async function tileValue(app: App, name: string): Promise<number> {
  await expect(tile(app, name), `tile "${name}" shows a number`).toBeVisible({ timeout: 90000 });
  const t = ((await tile(app, name).innerText()) || '').replace(/\s+/g, ' ').trim();
  const m = /(-?\d+(?:\.\d+)?)$/.exec(t);
  expect(m, `tile "${name}" ends with a number: ${t}`).toBeTruthy();
  await app.note(`New Added > ${t}`);
  return Number(m![1]);
}

const LEDGER_ROW = (n: string) => `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
/** Master > Ledger (Alt+L 'Ledger Master'), search `name`: the number of rows with that name. */
async function findLedger(app: App, name: string): Promise<number> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Ledger (Ledger Master)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  await app.sleep(3);
  return app.page.locator(LEDGER_ROW(name).slice(6)).count();
}

test('New Added tile counts a ledger created today',
  { tag: ['@TC_CMAS_243', '@p3', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_243', createsData: true });
  const page = app.page;
  const ledger = os.freshName('QA_Ledger_NewAdded_CMAS_243');
  let label = '';
  let made = false;
  let deleted = false;
  let n0 = 0;

  try {
    await test.step("1. On the dashboard note the 'New Added' count", async () => {
      await app.useCompany(COMPANY);
      await openDashboard(app);
      await cardsLoaded(app);
      label = await periodLabel(app);
      await choosePeriod(app, 'Today');
      await tile(app, TILE).scrollIntoViewIfNeeded().catch(() => undefined);
      n0 = await tileValue(app, TILE);
    });

    await test.step('2. Open Master > Ledger > Create; Name = QA_Ledger_NewAdded, Group = Sundry Debtors; save with F10', async () => {
      await os.home(app);
      await app.press('Alt+l', { note: 'Master > Ledger (Ledger Master)' });
      await app.waitText('Ledger Master');
      await app.sleep(2);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(2);
      await app.fill('#txtlegername', ledger, { note: `Name ${ledger}` });
      await app.click('#drpAccountGroup');
      await app.press('Control+a', { target: '#drpAccountGroup' });
      await app.fill('#drpAccountGroup', 'Sundry D');
      await app.sleep(2);
      await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Sundry Debtors"]', { note: 'Group Sundry Debtors' });
      await app.sleep(1.5);
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
      if (await page.locator('#ddlstation').isVisible().catch(() => false)) {
        await app.click('#ddlstation');
        await app.press('O');
        await app.press('t');
        await app.sleep(1.5);
        await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
      }
      if (await page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile (mandatory; a test number)' });
      await app.press('F10', { note: 'F10 Save' });
      await app.waitText('Record Saved Successfully');
      made = true;
      await app.sleep(2);
    });

    await test.step('3. Back on the dashboard click Refresh Dashboard', async () => {
      await openDashboard(app);
      await refreshDashboard(app);
    });

    await test.step("4. Read the 'New Added' count", async () => {
      await app.screenshot('TC_CMAS_243_after_create');
      // Expected 1: the count rises by 1 after creating the ledger
      expect(await tileValue(app, TILE), `New Added > ${TILE} = ${n0} + 1`).toBe(n0 + 1);
    });

    await test.step('5. Delete QA_Ledger_NewAdded from Master > Ledger', async () => {
      expect(await findLedger(app, ledger), `${ledger} is in the Ledger Master list`).toBe(1);
      await app.click(LEDGER_ROW(ledger), { note: `Select ${ledger}` });
      await app.click(`${LEDGER_ROW(ledger)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${ledger}` });
      await app.waitText('Are you sure');
      await app.click('#btnYes', { insideModal: true, note: 'Confirm: Yes' });
      await app.sleep(3);
      deleted = (await findLedger(app, ledger)) === 0;
      expect(deleted, 'the ledger is gone from the list').toBe(true);
    });

    await test.step('6. Refresh the dashboard and read the count', async () => {
      await openDashboard(app);
      await refreshDashboard(app);
      await app.screenshot('TC_CMAS_243_after_delete');
      // Expected 2: the count falls back to the first value after the delete
      expect(await tileValue(app, TILE), `New Added > ${TILE} is back to ${n0}`).toBe(n0);
    });
  } finally {
    await app.cleanup(async () => {
      if (made && !deleted && (await findLedger(app, ledger)) > 0) {
        await app.click(`${LEDGER_ROW(ledger)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Clean-up: delete ${ledger}` });
        await app.click('#btnYes', { insideModal: true });
        await app.sleep(3);
      }
      await restorePeriod(app, label);
    });
  }
});
