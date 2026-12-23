// TC_COTH_182: Daily flow 11: dashboard Net Sale and Net Purchase include today's bills after refresh   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Dashboard locators: see the local helpers (ai-projects e2e/pages/dashboard/figures.py, seen live 09-Oct-2026).
// "Flows 1-3" (purchase taxable 1,000, sale taxable 600) are made by the script itself, so the dashboard must move by
// exactly these amounts: a purchase of 20 x ₹50 of QA_Item_Exempt (0% GST: taxable = bill = ₹1,000) from a NEW supplier
// (lib/purchaseSteps + lib/testData.pickOrCreateSupplier, live 15-Dec-2026) and a credit sale of 12 x ₹50 of the same item
// (taxable = bill = ₹600) to a NEW party (lib/outstandingSteps.saleBill, live-verified by FE_OS_004). With a 0% item the
// open question "is Net Purchase net of GST too?" does not change the expected figures.
// Other runs saving bills in this company in the same minutes would move the figures too (the delta is exact).
// Company: QA GST Billing General (os.COMPANY, the sheet's).
// Test data the script makes itself: supplier QA_Supp_COTH_182_<time>, party QA_Party_COTH_182_<time>, purchase bill
// QA182_<time> and one sale bill; both bills are deleted at the end.
// Destructive: saves and deletes one purchase and one sale bill (QA company only); the noted period is put back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Response } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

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

const ITEM = 'QA_Item_Exempt';
const PURCHASE = 1000;            // 20 x 50, 0% GST
const SALE = 600;                 // 12 x 50, 0% GST

test("Daily flow 11: dashboard Net Sale and Net Purchase include today's bills after refresh",
  { tag: ['@TC_COTH_182', '@p2', '@dashboard', '@e2e'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_182', createsData: true });
  const supplier = os.freshName('QA_Supp_COTH_182');
  const party = os.freshName('QA_Party_COTH_182');
  const inv = os.freshName('QA182');
  const lastSync = app.page.getByText(/Last Sync\s*:/).first();
  const readSync = async () => ((await lastSync.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  let label = '';
  let purchased = false;
  let bill = '';
  let sale0 = 0;
  let purchase0 = 0;
  let sync0 = '';

  try {
    await test.step("1. Before the bills: open the Dashboard (Alt+H), select the period 'Today' (or This Month), click 'Refresh Dashboard'", async () => {
      await app.useCompany(os.COMPANY);
      await openDashboard(app);
      await cardsLoaded(app);
      label = await periodLabel(app);
      await choosePeriod(app, 'Today');
      await refreshDashboard(app);
    });

    await test.step('2. Write down the Net Sale and Net Purchase figures', async () => {
      sale0 = (await readCard(app, 'Net Sale')).current;
      purchase0 = (await readCard(app, 'Net Purchase')).current;
      sync0 = await readSync();
      await app.note(`before: Net Sale ${sale0}, Net Purchase ${purchase0}, ${sync0}`);
    });

    await test.step('3. Do flows 1-3 (purchase and sale bills)', async () => {
      // flow: purchase taxable 1,000 from a new supplier
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, supplier);
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, ITEM, PURCHASE / 50, 0, 50);
      await app.assertVisible(pur.invoiceValue('1,000.00'), { note: 'Purchase bill value 1,000.00 (0% GST)' });
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      expect(await toasts(), `purchase bill ${inv} is saved`).toMatch(/Purchase Bill saved successfully/i);
      purchased = true;
      await pur.leaveBill(app);
      // flow: sale taxable 600 to a new party (credit)
      bill = await os.saleBill(app, party, SALE, { create: true });
      expect(bill, 'the sale bill is saved (it has a number)').toBeTruthy();
    });

    await test.step("4. Back on the Dashboard click 'Refresh Dashboard'", async () => {
      await openDashboard(app);
      await cardsLoaded(app);
      // the Last Sync line shows minutes: when it still shows the current minute, wait for the next one first
      const now = new Date();
      const m = /(\d{1,2}):(\d{2})\s*([AP]M)/i.exec(sync0);
      if (m && ((Number(m[1]) % 12) + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + Number(m[2]) === now.getHours() * 60 + now.getMinutes()) {
        await app.page.waitForTimeout((61 - now.getSeconds()) * 1000);
      }
      await refreshDashboard(app);
    });

    await test.step('5. Read Net Sale and Net Purchase again', async () => {
      await app.screenshot('TC_COTH_182');
      const sale1 = (await readCard(app, 'Net Sale')).current;
      const purchase1 = (await readCard(app, 'Net Purchase')).current;
      // Expected 1: Net Sale rises by today's taxable sale (600.00, without GST)
      expect(same3(sale1, sale0 + SALE), `Net Sale ${sale0.toFixed(3)} + ${SALE} (read ${sale1.toFixed(3)})`).toBe(true);
      // Expected 2: Net Purchase rises by today's taxable purchase (1,000.00, without GST)
      expect(same3(purchase1, purchase0 + PURCHASE), `Net Purchase ${purchase0.toFixed(3)} + ${PURCHASE} (read ${purchase1.toFixed(3)})`).toBe(true);
      // Expected 3: the 'Last Sync' time changes after Refresh Dashboard
      const sync1 = await readSync();
      await app.note(`Last Sync ${sync0} -> ${sync1}`);
      expect(sync1, "the 'Last Sync' time changed after Refresh Dashboard").not.toBe(sync0);
    });
  } finally {
    await app.cleanup(async () => {
      if (bill) await os.deleteBill(app, bill);
      if (purchased) await pur.deleteBill(app, inv);
      await os.home(app);
      await restorePeriod(app, label);
    });
  }
});
