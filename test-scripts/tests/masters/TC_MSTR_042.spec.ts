// TC_MSTR_042: Item created in a previous financial year / opening stock in a new FY   (P2)
// Source: D:\Merged_Test_Cases.xlsx (Tester Priyanka, remark "Working fine") + test-cases/library/masters.yaml.
// Steps (sheet): in the previous FY create item QA-<ddmm>-FY with opening stock 5 (Yes to the opening prompt); switch to
// the current FY; Master > Inventory Master > Item, search it and read Stock; Master > Opening Balance > Stock, look for it.
// Expected (sheet): the item exists in the current FY too (item master is company-wide); opening in the new FY equals the
// previous FY closing (5 with no transactions); delete is refused because stock remains.
// Preconditions (sheet): the company has a previous and a current financial year; disposable QA company (opening stock
// makes the item undeletable).
// Financial years (live probe 25-Dec-2026, anuj, QA GST Billing General): Utilities & Tools > 'Other Tools / New Financial
// Year' opens 'Financial Year List' (/other) with ONE year 01-04-2026 - 31-03-2027, Create/F2 and a Delete per row. No QA
// company is known to have two years (company/TC_CMAS_217). careportal:302661 / 302794 / 302700: Create > 'Create
// Financial Year' window (current year + the new one) > Save; the dashboard then has a 'Financial Year' drop-down
// (pick the year > Yes); a year is deleted from the same list (Delete > Yes) - code-kb FinancialYear/Save refuses it only
// when the year holds transactions (sp_IsTransExistsInFinYear), and this case makes none in the new year.
// A new financial year changes the company, so the script creates the next year ONLY when QA_ALLOW_NEW_FY=1 is set (the
// owner's OK) and deletes it again in the clean-up; without it, a company with a single year stops the test as BLOCKED.
// "Previous FY" = the year open today (2026-27), "current FY" = the year after it.
// UNVERIFIED (never run): the Create Financial Year window, the dashboard drop-down and the Opening Balance > Stock grid
// (found by caption / visible text); delete refusal text (any message that is not a success, and the item stays).
// Test data the script makes itself: item QA-<ddmm>-FY-<HHmmss> (the time keeps reruns apart). It keeps its stock.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { EnvironmentNotReady } from '../../lib/errors';

const COMPANY = 'QA GST Billing General';
const SEARCH = 'input[placeholder="Search here.."]';
const M = 'ngb-modal-window';
const YES = `${M} #btnYes >> visible=true`;
const QTY = 5;
const itemRow = (item: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
const p2 = (n: number) => String(n).padStart(2, '0');

/** Indian financial year that holds `d`: [start year, 'dd-mm-yyyy' from, to]. */
function fyOf(d: Date): { start: number; from: string; to: string } {
  const start = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return { start, from: `01-04-${start}`, to: `31-03-${start + 1}` };
}

async function menu(app: App, search: string, path: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: path });
  await app.sleep(3);
}

/** Utilities & Tools > Other Tools > New Financial Year: the 'from' dates of the listed years. */
async function yearList(app: App): Promise<string[]> {
  await menu(app, 'Financial', 'Other Tools / New Financial Year');
  await app.waitText('Financial Year List');
  await app.sleep(2);
  const froms = await app.page.locator('xpath=//div[@role="row"][@row-index]').allInnerTexts().catch(() => [] as string[]);
  const out = froms.map((t) => (/(\d{2}-\d{2}-\d{4})/.exec(t) || [])[1]).filter(Boolean) as string[];
  await app.note(`Financial Year List: ${JSON.stringify(out)}`);
  return out;
}

/** The dashboard 'Financial Year' drop-down: pick the year starting `from` and answer Yes; the header shows it. */
async function switchYear(app: App, from: string, to: string): Promise<void> {
  await os.home(app);
  const sel = app.page.locator(`xpath=//select[option[contains(normalize-space(),"${from}")]]`).first();
  await sel.waitFor({ state: 'visible', timeout: 20000 });
  const opt = (await sel.locator('option').allInnerTexts()).find((t) => t.includes(from)) ?? from;
  await sel.selectOption({ label: opt.trim() });
  await app.note(`Financial Year drop-down: ${opt.trim()}`);
  await app.click(YES, { insideModal: true, note: 'Switch year: Yes' });
  await app.sleep(8);
  await os.home(app);
  await app.assertText(`${from} to ${to}`, { note: `header: Books From ${from} to ${to}` });
}

async function itemList(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(3);
  await app.fill(SEARCH, item, { note: `Search ${item}` });
  await app.sleep(3);
}

/** Stock column of the item's row in the open Item List ('' when not read). */
async function stockCell(app: App, item: string): Promise<string> {
  return app.page.evaluate((name) => {
    const col = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /^stock$/i.test(((h as HTMLElement).innerText || '').trim()));
    const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => ((r.querySelector('[col-id="Product"]') as HTMLElement | null)?.innerText || '').trim() === name);
    if (!col || !row) return '';
    const cell = row.querySelector(`[col-id="${col.getAttribute('col-id')}"]`) as HTMLElement | null;
    return (cell?.innerText || '').trim();
  }, item).catch(() => '');
}

test('Item Of Previous FY Carries Into New FY → QA GST Billing General → Previous FY: Create Item QA-<ddmm>-FY → Opening Yes → Qty 5 → Switch To Current FY → Item Listed With Stock 5 → Opening Balance > Stock Shows 5 → Delete Refused, Stock Remains',
  { tag: ['@TC_MSTR_042', '@p2', '@masters', '@item', '@financial-year'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_042', createsData: true });
  const now = new Date();
  const prev = fyOf(now);
  const cur = { from: `01-04-${prev.start + 1}`, to: `31-03-${prev.start + 2}` };
  const item = `QA-${p2(now.getDate())}${p2(now.getMonth() + 1)}-FY-${p2(now.getHours())}${p2(now.getMinutes())}${p2(now.getSeconds())}`;
  let madeYear = false;
  let switched = false;
  try {
    await test.step(`0. The company has the previous FY (${prev.from}) and a current FY (${cur.from})`, async () => {
      await app.useCompany(COMPANY);
      const years = await yearList(app);
      if (!years.includes(prev.from)) throw new EnvironmentNotReady(`the open books year ${prev.from} is not in the Financial Year List`);
      if (!years.includes(cur.from)) {
        if (process.env.QA_ALLOW_NEW_FY !== '1') {
          throw new EnvironmentNotReady(`${COMPANY} has one financial year only (${years.join(', ')}); set QA_ALLOW_NEW_FY=1 to let the `
            + `script create ${cur.from} - ${cur.to} and delete it again after the test`);
        }
        await app.press('F2', { note: 'Create/F2: Create Financial Year' });
        await app.waitText('Create Financial Year');
        await app.sleep(2);
        await app.assertText(cur.from, { note: `the new year ${cur.from} - ${cur.to} is offered` });
        await app.click(`xpath=(//${M})[last()]//button[contains(normalize-space(.),"Save")]`, { insideModal: true, note: 'Save the new year' });
        await app.sleep(10);
        madeYear = true;
        expect(await yearList(app), `the year ${cur.from} is created`).toContain(cur.from);
      }
    });

    await test.step(`1. In the previous FY create item ${item} with opening stock ${QTY} (Yes to the opening prompt)`, async () => {
      await os.home(app);
      await app.assertText(`${prev.from} to ${prev.to}`, { note: `the previous FY ${prev.from} is open` });
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(3);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
      await app.fill('#txtProduct', item, { note: `Product ${item}` });
      await app.click('#unit', { note: 'Unit 1st' });
      await app.sleep(1);
      for (const k of 'PCS') await app.press(k);
      await app.sleep(2);
      await app.press('Enter', { note: 'Take PCS' });
      await app.sleep(1);
      await app.assertValue('#unit', 'PCS');
      await app.click('#hsn', { note: 'HSN/SAC' });
      await app.press('Space', { note: 'HSN list' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Take the first HSN' });
      await app.sleep(1.5);
      await app.press('Space', { note: 'Tax Category list' });
      await app.sleep(2);
      await app.press('Enter', { note: 'Take a tax category' });
      await app.sleep(1.5);
      await app.click('#txtcompName', { note: 'Company' });
      await app.press('Space');
      await app.waitText('Select Agency');
      await app.sleep(1.5);
      await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
      await app.press('Enter');
      await app.sleep(1.5);
      await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save' });
      await app.waitText('Do you want to add item Opening', { note: 'Saved: the opening stock question' });
      await app.click('#btnYes', { insideModal: true, note: 'Yes: add opening' });
      await app.sleep(2.5);
      const toasts = os.watchToasts(app);
      const box = app.page.locator('#itemOpening:visible, #opening:visible').first();
      await box.fill(String(QTY));
      await app.note(`Opening Qty ${QTY}`);
      await app.click(`xpath=(//${M})[last()]//button[contains(normalize-space(.),"Save")]`, { insideModal: true, note: 'Save the opening' });
      await app.sleep(3);
      const said = await toasts();
      await app.note(`Opening save: ${said}`);
      if (app.failed) return;
      expect(said, `opening ${QTY} saved`).toMatch(/Stock Updated Successfully|saved/i);
      await itemList(app, item);
      expect(Number((await stockCell(app, item)) || 'NaN'), `previous FY: ${item} has stock ${QTY}`).toBe(QTY);
    });

    await test.step(`2. Switch to the current FY (${cur.from} - ${cur.to})`, async () => {
      await switchYear(app, cur.from, cur.to);
      switched = true;
    });

    await test.step(`3. Master > Inventory Master > Item: search ${item} and read Stock`, async () => {
      await itemList(app, item);
      if (app.failed) return;
      await app.screenshot('TC_MSTR_042_item_list');
      expect(await app.page.locator(`xpath=${itemRow(item)}`).count(), 'the item exists in the current FY too').toBe(1);
      expect(Number((await stockCell(app, item)) || 'NaN'), `current FY: stock = previous FY closing ${QTY}`).toBe(QTY);
    });

    await test.step('4. Master > Opening Balance > Stock: look for the item', async () => {
      await menu(app, 'Opening', 'Master / Opening Balance / Stock');
      await app.sleep(2);
      await app.press('Enter', { note: 'Main Store (the first store)' });
      await app.sleep(3);
      const search = app.page.locator('input[placeholder="Search here.."]:visible, input#searchItems:visible, input#SearchBox:visible').first();
      await search.fill(item).catch(() => undefined);
      await app.sleep(3);
      const rowText = (await app.page.locator(`xpath=//div[@role="row"][.//*[normalize-space()="${item}"]]`).first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      await app.note(`Opening Balance > Stock row: ${rowText || '(not found)'}`);
      await app.screenshot('TC_MSTR_042_opening');
      expect(rowText, `the item is in Opening Balance > Stock of the current FY`).toContain(item);
      expect(rowText, `its opening in the new FY is ${QTY}`).toMatch(new RegExp(`(^|\\s)${QTY}(\\.0+)?(\\s|$)`));
    });

    await test.step('5. Delete the item: refused because stock remains', async () => {
      await itemList(app, item);
      const toasts = os.watchToasts(app);
      await app.click(`xpath=${itemRow(item)}`, { note: `Row ${item}` });
      await app.click(`xpath=${itemRow(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${item}` });
      await app.click(YES, { insideModal: true, optional: true, note: 'Yes' });
      await app.sleep(3);
      const said = `${await toasts()} ${(await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [] as string[])).join(' ')}`.replace(/\s+/g, ' ');
      await app.note(`Delete answer: ${said}`);
      await app.screenshot('TC_MSTR_042');
      await os.home(app);
      await itemList(app, item);
      if (app.failed) return;
      expect(said, 'the delete is not reported as done').not.toMatch(/deleted successfully/i);
      expect(await app.page.locator(`xpath=${itemRow(item)}`).count(), 'delete is refused: the item stays').toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      if (switched) await switchYear(app, prev.from, prev.to);
      if (madeYear) {
        await yearList(app);
        const row = `xpath=//div[@role="row"][.//*[normalize-space()="${cur.from}"]]`;
        await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete the year ${cur.from}` });
        await app.click(YES, { insideModal: true, note: 'Yes' });
        await app.sleep(5);
        const left = await yearList(app);
        if (left.includes(cur.from)) throw new Error(`the year ${cur.from} made by the test could not be deleted`);
      }
      await os.home(app);
    });
  }
});
