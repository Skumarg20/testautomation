// TC_DASH_009: An item created today is counted in New Added > Items for Today, and the count drops when it is deleted. Exact count semantics UNVERIFIED.   (P2; dashboard DB-09)
// Source: test-cases/library/dashboard.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: see the local helpers; tiles are links "<Name> <count>" (ai-projects e2e/pages/dashboard/figures.py, seen live:
// Today's Items 1 -> 2 after creating an item). Item create = lib/testData.ensureItem (Unit PCS, first HSN, a GST tax
// category, Company Others, no opening stock; the form's Save button); item delete = the Item List row's Delete button and
// "Are you sure you want to delete the selected Record?" (company/TC_COMP_003, masters/TC_CHEM_125).
// The count is tenant-wide (ai-projects spec N6): an item added by another run in the same seconds would break the +1.
// Company: QA GST Billing General (os.COMPANY; the sheet's "QA Billing General" - any QA trade company works).
// Test data the script makes itself: item QA_DashItem_DASH_009_<time> (the sheet's QA-<date>-DashItem), deleted in step 9.
// Destructive: creates and deletes one item; the noted period is put back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Response } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';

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
const tile = (app: App, name: string) => main(app).getByRole('link', { name: new RegExp(`^${esc(name)}\\s*₹?\\s*-?\\d+(?:\\.\\d+)?$`) }).first();
/** The number of a tile ("Items 2" -> 2). */
async function tileValue(app: App, name: string): Promise<number> {
  await expect(tile(app, name), `tile "${name}" shows a number`).toBeVisible({ timeout: 90000 });
  const t = ((await tile(app, name).innerText()) || '').replace(/\s+/g, ' ').trim();
  const m = /(-?\d+(?:\.\d+)?)$/.exec(t);
  expect(m, `tile "${name}" ends with a number: ${t}`).toBeTruthy();
  return Number(m![1]);
}
/** Every New Added and Stock tile but Items. */
const OTHER_TILES = ['Agency', 'Customer', 'Category', 'Supplier', 'Reorder', 'Dump Stock', 'Minimum Stock'];
async function otherTiles(app: App): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const t of OTHER_TILES) out[t] = await tileValue(app, t);
  await app.note(`other tiles: ${JSON.stringify(out)}`);
  return out;
}

const SEARCH = 'input[placeholder="Search here.."]';
const itemRow = (n: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;
/** Item List (Alt+I): type the name key by key; the number of rows whose Product is the name (TC_COMP_003). */
async function searchItem(app: App, name: string): Promise<number> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory > Item (Item List)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.click(SEARCH, { note: 'Search box above the grid' });
  await app.page.locator(SEARCH).first().pressSequentially(name, { delay: 80 });
  await app.sleep(4);
  return app.page.locator(itemRow(name).slice(6)).count();
}

test('An item created today is counted in New Added > Items for Today, and the count drops when it is deleted. Exact count semantics UNVERIFIED.',
  { tag: ['@TC_DASH_009', '@p2', '@dashboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_DASH_009', createsData: true });
  const item = os.freshName('QA_DashItem_DASH_009');
  let label = '';
  let made = false;
  let deleted = false;
  let items0 = 0;
  let others0: Record<string, number> = {};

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

    await test.step('4. Choose period "Today" in the picker', async () => {
      await choosePeriod(app, 'Today');
    });

    await test.step('5. Scroll to New Added In No. and note the Items count', async () => {
      await tile(app, 'Items').scrollIntoViewIfNeeded().catch(() => undefined);
      items0 = await tileValue(app, 'Items');
      others0 = await otherTiles(app);
      await app.note(`Items (Today) before: ${items0}`);
    });

    await test.step('6-7. Open Master > Inventory > Item and press Alt+N / Add to create a new item; enter Name QA-<date>-DashItem and fill only the mandatory fields (no opening stock); press F10 to save', async () => {
      made = await ensureItem(app, item);
      expect(made, `the item ${item} was created now (fresh name)`).toBe(true);
    });

    await test.step('8. Go back with Alt+H, click "Refresh Dashboard" and read the Items count', async () => {
      await openDashboard(app);
      await refreshDashboard(app);
      await expect(picker(app), 'the period is still Today').toHaveText('Today');
      const items1 = await tileValue(app, 'Items');
      await app.screenshot('TC_DASH_009_after_create');
      // Expected 1: Items for Today = the noted count + 1
      expect(items1, `New Added > Items for Today = ${items0} + 1`).toBe(items0 + 1);
      // Expected 3: other tiles do not change because of this item
      expect(await otherTiles(app), 'the other New Added / Stock tiles did not change').toEqual(others0);
    });

    await test.step('9. Open Master > Inventory > Item, find QA-<date>-DashItem and delete it (confirm Yes)', async () => {
      expect(await searchItem(app, item), `${item} is in the Item List`).toBe(1);
      await app.click(itemRow(item), { note: `Select ${item}` });
      await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${item}` });
      await app.waitText('Are you sure you want to delete the selected Record?');
      await app.click('#btnYes', { insideModal: true, note: 'Confirm: Yes' });
      await app.sleep(3);
      deleted = (await searchItem(app, item)) === 0;
      expect(deleted, 'the item is gone from the Item List').toBe(true);
    });

    await test.step('10. Go back with Alt+H, click Refresh Dashboard and read the Items count again', async () => {
      await openDashboard(app);
      await refreshDashboard(app);
      const items2 = await tileValue(app, 'Items');
      await app.screenshot('TC_DASH_009_after_delete');
      // Expected 2: the Items count goes back to the noted count
      expect(items2, `Items count is back to ${items0}`).toBe(items0);
    });
  } finally {
    await app.cleanup(async () => {
      if (made && !deleted && (await searchItem(app, item)) > 0) {
        await app.click(`${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Clean-up: delete ${item}` });
        await app.click('#btnYes', { insideModal: true });
        await app.sleep(3);
      }
      await restorePeriod(app, label);
    });
  }
});
