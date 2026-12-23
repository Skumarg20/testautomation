// TC_CMAS_189: Create and sell two different bundles   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run):
//  - combo items QA_Bundle_1_<time>, QA_Bundle_2_<time> and components QA_Comp_1_<time>, QA_Comp_2_<time> (lib/testData.ensureItem);
//  - component stock: 20 of each, bought with one purchase bill each (lib/testData.buyBatch, batch QB<time>, expiry 12/28,
//    supplier QA_SUPPLIER, created when missing);
//  - a NEW debtor QA_Party_CMAS_189_<time> (the sheet's QA_Party_Debtor) and the sale bill of the case.
// Data notes: company QA Chemist (the sheet's). Bundle form ids from backend/knowledge/inventory.yaml 'Combo Pack'; grid
// columns found by their headings. Stock read from the Item List (lib/testData.itemStock). Not seen live yet.
// QUESTION (sheet, UNVERIFIED): how a bundle appears in the sale bill (as one item or as its components); the bill takes
// the bundle by its combo item name. QUESTION: whether the combo item must be of Type of supply 'Combo'; a normal item is used.
// Expected stock fall derived from the sheet's bundles: QA_Comp_1 2 + 1 = 3, QA_Comp_2 1 + 2 = 3.
// Settings: Bundle Master = Yes (the fixture puts the starting value back).
// Destructive: creates items, purchases, a party, two bundles and a sale bill; the sale bill and the bundles are deleted
// at the end (the purchases and items are kept: this run's own).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { buyBatch, ensureItem, itemStock } from '../../lib/testData';
import { getToasts, pageNow } from '../../lib/safety';
const COMPANY = 'QA Chemist';
const YES = 'ngb-modal-window #btnYes >> visible=true';
const FCN = (ctl: string) => `xpath=(//*[@formcontrolname="${ctl}" or @id="${ctl}"][not(self::label)])[1]`;
const COMBO = FCN('comboName');
const LIST_SEARCH = 'xpath=(//input[@id="searchItems" or @id="SearchBox" or contains(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const bundleRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;

/** Master > Bundle by the side-menu search (masters/TC_GRBI_295, passed): the Bundle list (/combopack). */
async function bundleList(app: App, search?: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Bundle', { insideModal: true, note: 'Menu search: Bundle' });
  await app.sleep(2);
  await app.click('xpath=(//p[starts-with(normalize-space(),"Master /")][contains(normalize-space(),"Bundle")])[1]', { insideModal: true, note: 'Master > Bundle' });
  await app.sleep(3);
  if (!app.failed) expect(app.page.url(), 'the Bundle list (/combopack) is open').toMatch(/combopack/i);
  if (search) {
    await app.fill(LIST_SEARCH, search, { note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

/** col-id of the visible grid column whose heading matches `head`. */
async function colOf(app: App, head: RegExp): Promise<string> {
  const heads = await app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell[col-id]')]
    .filter((h) => !h.closest('ngb-modal-window') && (h as HTMLElement).getClientRects().length)
    .map((h) => [h.getAttribute('col-id') || '', ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()])).catch(() => [] as string[][]);
  return (heads.find(([, t]) => head.test(t)) || [''])[0];
}

const cellX = (row: number, col: string) => `(//div[not(ancestor::ngb-modal-window)][@row-index="${row}"]//div[@col-id="${col}"])[1]`;

/** Type `value` in the cell of column `head`, row `row` of the bundle grid, then Enter. */
async function cellSet(app: App, head: RegExp, row: number, value: string): Promise<void> {
  const col = await colOf(app, head);
  if (!app.failed) expect(col, `the bundle grid has a column ${head}`).toBeTruthy();
  await app.click(`xpath=${cellX(row, col)}`, { note: `Cell ${head} of row ${row + 1}` });
  await app.sleep(1);
  const inp = `xpath=(${cellX(row, col)}//input)[1]`;
  if (await app.page.locator(inp).first().isVisible().catch(() => false)) {
    await app.press('Control+a', { target: inp });
    await app.fill(inp, value, { note: `${head} = ${value}` });
  } else {
    for (const ch of value) await app.press(ch, { note: `${head} = ${value}` });
  }
  await app.press('Enter');
  await app.sleep(1);
}

/** In an open 'Select Item' window: search and take `item` (the batch / MRP window is answered with Enter when it opens). */
async function takeItem(app: App, item: string): Promise<void> {
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="searchItems" or @id="SearchBox"]', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2.5);
  await app.press('Enter', { optional: true, ifText: 'Batch', note: 'Take the batch / MRP lot if that window opened' });
}

/** Combo Item of the bundle form: the combo item from the item master. */
async function comboItem(app: App, item: string): Promise<void> {
  await app.click(COMBO, { note: 'Combo Item' });
  await app.fill(COMBO, item, { note: `Combo Item ${item}` });
  await app.sleep(2.5);
  if (await app.page.getByText('Select Item').first().isVisible().catch(() => false)) await takeItem(app, item);
  else await app.click(`xpath=(//*[self::li or self::div or self::span or self::td or self::mat-option][normalize-space()="${item}"][not(self::input)])[last()]`, { note: item });
  await app.sleep(1.5);
}

/** Component row `row`: item, Qty, Rate. */
async function component(app: App, row: number, item: string, qty: string, rate: string): Promise<void> {
  const col = await colOf(app, /^(item|product)/i);
  if (!app.failed) expect(col, 'the bundle grid has an Item column').toBeTruthy();
  await app.click(`xpath=${cellX(row, col)}`, { note: `Item cell of row ${row + 1}` });
  await app.sleep(1);
  await app.press('Space', { optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await takeItem(app, item);
  await cellSet(app, /^(qty|quantity)/i, row, qty);
  await cellSet(app, /^rate/i, row, rate);
}

/** Cells (heading -> text) of grid row `row`. */
async function rowCells(app: App, row: number): Promise<Record<string, string>> {
  return app.page.evaluate((r) => {
    const out: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (h.closest('ngb-modal-window')) return;
      const id = h.getAttribute('col-id');
      const head = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const c = [...document.querySelectorAll(`[row-index="${r}"] [col-id="${id}"]`)].find((x) => !x.closest('ngb-modal-window')) as HTMLElement | undefined;
      if (c && head) out[head] = ((c.querySelector('input') as HTMLInputElement | null)?.value || c.innerText || '').trim();
    });
    return out;
  }, row).catch(() => ({} as Record<string, string>));
}
const cellOf = (cells: Record<string, string>, re: RegExp) => Object.entries(cells).find(([k]) => re.test(k))?.[1] ?? '';

/** The number shown with the caption 'Total Amount'. */
async function totalAmount(app: App): Promise<number> {
  const t = await app.page.evaluate(() => {
    const el = [...document.querySelectorAll('label, span, div, td, b, strong, p')]
      .find((e) => /^\s*Total Amount\b/i.test((e as HTMLElement).innerText || '') && ((e as HTMLElement).innerText || '').length < 80);
    if (!el) return '';
    const own = ((el as HTMLElement).innerText || '').replace(/Total Amount/i, '');
    if (/\d/.test(own)) return own;
    const input = el.parentElement?.querySelector('input') as HTMLInputElement | null;
    return input?.value || ((el.parentElement as HTMLElement | null)?.innerText || '').replace(/Total Amount/i, '');
  }).catch(() => '');
  return os.num(t);
}

const saidSince = async (app: App, t0: number) => (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');

/** F10 on the bundle form; returns the app's message. */
async function saveBundle(app: App): Promise<string> {
  const t0 = await pageNow(app.page);
  await app.press('F10', { note: 'F10 / Save' });
  await app.sleep(3);
  return saidSince(app, t0);
}

/** Bundle list > the bundle > Edit. */
async function openBundle(app: App, name: string): Promise<void> {
  await bundleList(app, name);
  await app.click(`xpath=${bundleRow(name)}`, { note: `Row ${name}` });
  await app.click(`xpath=(${bundleRow(name)}//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit")])[1]`, { note: `Edit ${name}` });
  await app.sleep(3);
}

/** Open the Create form of Master > Bundle. */
async function createBundle(app: App): Promise<void> {
  await bundleList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.assertVisible(COMBO, { note: 'the bundle Create form is open' });
}

let BUNDLES: string[] = [];

/** Sale bill line `row`: the item `item`, qty 1; Enter through the line until the next line's item cell is there. */
async function saleLine(app: App, row: number, item: string): Promise<void> {
  const cell = `#txt-itemLinkID-${row}`;
  if (!(await app.page.locator(`${cell}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { note: `Item cell of line ${row + 1}` });
    await app.sleep(1);
  }
  await app.press('Space', { target: cell, optional: true, unlessText: 'Select Item', note: `Open Select Item on line ${row + 1}` });
  await takeItem(app, item);
  await app.assertVisible(`#txt-quantity-${row}`);
  await app.press('Control+a', { target: `#txt-quantity-${row}` });
  await app.fill(`#txt-quantity-${row}`, '1', { note: `${item} qty 1` });
  await app.press('Enter', { target: `#txt-quantity-${row}` });
  for (let i = 0; i < 6 && !app.failed; i++) {
    if (await app.page.locator(`#txt-itemLinkID-${row + 1}:visible`).count()) break;
    await app.press('Enter', { note: 'Next cell' });
    await app.sleep(1);
  }
}

test('Create and sell two different bundles → QA_Bundle_1 (QA_Comp_1 x2, QA_Comp_2 x1) and QA_Bundle_2 (QA_Comp_1 x1, QA_Comp_2 x2) → both listed → Sale > Bill both bundles qty 1 → End saves → component stock falls by 3 and 3',
  { tag: ['@TC_CMAS_189', '@p2', '@masters', '@bundle'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_189', createsData: true });
  const b1 = os.freshName('QA_Bundle_1');
  const b2 = os.freshName('QA_Bundle_2');
  const c1 = os.freshName('QA_Comp_1');
  const c2 = os.freshName('QA_Comp_2');
  const party = os.freshName('QA_Party_CMAS_189');
  BUNDLES = [b1, b2];
  const before: Record<string, number> = {};
  let bill = '';

  try {
    await test.step('Precondition: Bundle Master = Yes; combo items QA_Bundle_1, QA_Bundle_2 and components QA_Comp_1, QA_Comp_2 with stock; party QA_Party_Debtor', async () => {
      await app.useCompany(COMPANY);
      await app.setSetting('Bundle Master = Yes');
      for (const i of [b1, b2, c1, c2]) await ensureItem(app, i);
      for (const c of [c1, c2]) {
        await buyBatch(app, { item: c, batch: `QB${c.slice(-8)}`, mmyy: '1228', qty: 20, supplier: 'QA_SUPPLIER' });
        await os.home(app);
        const s = await itemStock(app, c);
        if (!app.failed) expect(s, `${c} has stock (precondition)`).toBeGreaterThan(0);
        before[c] = s ?? 0;
      }
    });

    await test.step('1. Create bundle QA_Bundle_1 (QA_Comp_1 x2, QA_Comp_2 x1) and save', async () => {
      await createBundle(app);
      await comboItem(app, b1);
      await component(app, 0, c1, '2', '10');
      await component(app, 1, c2, '1', '20');
      const said = await saveBundle(app);
      if (!app.failed) expect(said, `${b1} is saved`).toMatch(/sav|success/i);
    });

    await test.step('2. Create bundle QA_Bundle_2 (QA_Comp_1 x1, QA_Comp_2 x2) and save', async () => {
      await createBundle(app);
      await comboItem(app, b2);
      await component(app, 0, c1, '1', '10');
      await component(app, 1, c2, '2', '20');
      const said = await saveBundle(app);
      if (!app.failed) expect(said, `${b2} is saved (a second bundle can be created, MBC-14444)`).toMatch(/sav|success/i);
    });

    await test.step('3. Check both are in the Bundle list', async () => {
      for (const b of [b1, b2]) {
        await bundleList(app, b);
        if (!app.failed) expect(await app.page.locator(`xpath=${bundleRow(b)}`).count(), `${b} exists in the Bundle list`).toBe(1);
      }
    });

    await test.step('4. Open Sale > Bill and pick QA_Party_Debtor', async () => {
      await os.newSaleBill(app);
      await os.createParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('5. Add QA_Bundle_1 qty 1, then QA_Bundle_2 qty 1', async () => {
      await saleLine(app, 0, b1);
      await saleLine(app, 1, b2);
      for (const [row, b] of [[0, b1], [1, b2]] as [number, string][]) {
        const n = await app.page.locator(`xpath=//div[@row-index="${row}"]//div[@col-id="itemLinkID"][contains(.,"${b}")]`).count();
        if (!app.failed) expect(n, `${b} is on line ${row + 1} of the bill`).toBeGreaterThan(0);
      }
      bill = await app.readValue('[formcontrolname="entryNo"]', 'bill', { note: 'Bill No.' });
    });

    await test.step('6. Press End to save', async () => {
      const t0 = await pageNow(app.page);
      await app.press('End', { note: 'End: save' });
      await app.sleep(2);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, optional: true, note: 'Mode Of Payment: SAVE (credit bill), when asked' });
      await app.sleep(3);
      const said = await saidSince(app, t0);
      await app.note(`The app said: ${said || '(nothing)'}`);
      if (!app.failed) expect(said, 'the bill with both bundles saves').toMatch(/Sale Bill Saved Successfully/i);
      await os.home(app);
      for (const [c, fall] of [[c1, 3], [c2, 3]] as [string, number][]) {
        const now = await itemStock(app, c);
        if (!app.failed) expect(now, `${c} stock falls by ${fall} (the bundle quantities)`).toBe(before[c] - fall);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (bill) await os.deleteBill(app, bill);
      for (const b of BUNDLES) {
        await bundleList(app, b);
        await app.click(`xpath=(${bundleRow(b)}//button[contains(@class,"del") or starts-with(@id,"Griddelete")])[1]`, { optional: true, note: `Delete bundle ${b}` });
        await app.click(YES, { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await os.home(app);
    });
  }
});
