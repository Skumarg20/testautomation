// TC_DASH_002: The tile sections Fund Summary, Outstanding, Business, New Added, Stock, Pending are shown with their tiles   (P2; dashboard DB-02)
// Source: test-cases/library/dashboard.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: see the local helpers; a tile is a link named "<Name> ₹<figure>" or "<Name> <count>" (ai-projects
// e2e/pages/dashboard/figures.py _tile, seen live 09-Oct-2026). Live the section titles were read as "Fund Summary",
// "Outstanding", "Business", "New Added", "Stock", "Pending" (test_dashboard_layout.py); the sheet writes "Outstanding In
// Value", "New Added In No." etc., so a title matches with or without its "In Value" / "In No." part.
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General" - any QA trade company works).
// Test data: none (only the tile names and that each shows a number are asserted). Not destructive (read only).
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
const tile = (app: App, name: string) => main(app).getByRole('link', { name: new RegExp(`^${esc(name)}\\s*₹?\\s*-?\\d+(?:\\.\\d+)?$`) });

const SECTIONS: [string, string, string[]][] = [
  ['Fund Summary', '', ['Bank Balance', 'Cash Balance', 'Cash Deposited', 'Withdrawal', 'Cheque For Deposit']],
  ['Outstanding', 'In Value', ['Current Receivable', 'Overdue Receivable', 'Current Payable', 'Overdue Payable']],
  ['Business', 'In Value', ['CGST Payable', 'SGST Payable', 'IGST Payable']],
  ['New Added', 'In No.', ['Items', 'Agency', 'Customer', 'Category', 'Supplier']],
  ['Stock', 'In No.', ['Reorder', 'Dump Stock', 'Minimum Stock']],
  ['Pending', 'In No.', ['Sales Challan', 'Sales Order', 'Purchase Order', 'Purchase Challan']],
];

test('The tile sections Fund Summary, Outstanding, Business, New Added, Stock, Pending are shown with their tiles',
  { tag: ['@TC_DASH_002', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_002', createsData: false });

  await test.step('1. Log in and open the company', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step('2. Click Dashboard in the left menu (or press Alt+H) so the /dashboard screen opens', async () => {
    await openDashboard(app);
  });

  await test.step('3. Wait until the summary cards stop loading', async () => {
    await cardsLoaded(app);
  });

  await test.step('4. Scroll down (or press Page Down) below the summary cards and charts', async () => {
    await app.page.keyboard.press('PageDown');
    await app.sleep(2);
  });

  await test.step('5. Read the title of each tile section and the tiles inside it', async () => {
    for (const [title, sub, tiles] of SECTIONS) {
      const re = new RegExp(`^${esc(title)}${sub ? `(\\s*${esc(sub)})?` : ''}$`, 'i');
      const head = main(app).getByText(re).first();
      await head.scrollIntoViewIfNeeded().catch(() => undefined);
      await expect(head, `section "${title}${sub ? ' ' + sub : ''}" is shown`).toBeVisible({ timeout: 90000 });
      for (const t of tiles) {
        // Expected: the tile is in its section and shows a number (0 is fine), never a blank or an error
        await expect(tile(app, t).first(), `section ${title}: tile "${t}" shows a number`).toBeVisible({ timeout: 90000 });
        const text = ((await tile(app, t).first().innerText()) || '').replace(/\s+/g, ' ').trim();
        expect(text, `tile ${t}: no error / NaN`).not.toMatch(/NaN|undefined|error/i);
        await app.note(`${title}: ${text}`);
      }
    }
    await app.screenshot('TC_DASH_002_tiles');
  });
});
