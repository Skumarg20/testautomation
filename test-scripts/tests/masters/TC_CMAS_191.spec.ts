// TC_CMAS_191: Item List shows bundle details on hover of the Bundle icon   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run): combo item QA_Bundle_1_<time>, components QA_Comp_1_<time>
// (qty 2, rate 10) and QA_Comp_2_<time> (qty 1, rate 20), and the bundle saved on them (the precondition 'Bundle QA_Bundle_1 saved').
// Data notes: company QA Chemist (the sheet's). Items are made with lib/testData.ensureItem (Unit PCS, first HSN, a GST tax
// category, Company Others). Bundle form ids from backend/knowledge/inventory.yaml 'Combo Pack' (comboName, barCode,
// itemCode, grid quantity / rate); grid columns are found by their headings. Not seen live yet.
// QUESTION: the sheet does not say whether the combo item must be an item of Type of supply 'Combo'; a normal item is used.
// Settings: Bundle Master = Yes (the fixture puts the starting value back).
// TODO live: the Bundle icon of the Item List row and its tooltip have no known selectors (sheet: UNVERIFIED, tooltip content
// not seen in code); found by title/class/src words 'bundle' / 'combo' and by tooltip / popover classes.
// Destructive: creates three items and a bundle; the bundle is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';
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
const itemRow = (item: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;
const ICON = (item: string) => `xpath=(${itemRow(item)}//*[contains(translate(@title,"BUNDLECOMBO","bundlecombo"),"bundle") or contains(translate(@title,"BUNDLECOMBO","bundlecombo"),"combo")`
  + ' or contains(@class,"bundle") or contains(@class,"combo") or contains(@src,"combo") or contains(@src,"bundle")])[1]';

/** Text of the visible tooltip / popover. */
async function tipText(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('[role=tooltip], .tooltip, .popover, ngb-tooltip-window, ngb-popover-window, .mat-tooltip, .mdc-tooltip, [class*="tooltip"], [class*="popover"]')]
    .filter((e) => (e as HTMLElement).getClientRects().length)
    .map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).join(' | ')).catch(() => '');
}

test('Item List shows bundle details on hover of the Bundle icon → Item List, search QA_Bundle_1 → hover / keyboard focus on the Bundle icon → the tooltip lists QA_Comp_1 and QA_Comp_2 with quantities',
  { tag: ['@TC_CMAS_191', '@p3', '@masters', '@bundle'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_191', createsData: true });
  const bundle = os.freshName('QA_Bundle_1');
  const c1 = os.freshName('QA_Comp_1');
  const c2 = os.freshName('QA_Comp_2');
  BUNDLES = [bundle];
  const listsComponents = (t: string) => t.includes(c1) && t.includes(c2) && /\b2(\.0+)?\b/.test(t) && /\b1(\.0+)?\b/.test(t);

  try {
    await test.step('Precondition: Bundle Master = Yes; items QA_Bundle_1, QA_Comp_1, QA_Comp_2; bundle QA_Bundle_1 saved', async () => {
      await app.useCompany(COMPANY);
      await app.setSetting('Bundle Master = Yes');
      for (const i of [bundle, c1, c2]) await ensureItem(app, i);
      await createBundle(app);
      await comboItem(app, bundle);
      await component(app, 0, c1, '2', '10');
      await component(app, 1, c2, '1', '20');
      const said = await saveBundle(app);
      if (!app.failed) expect(said, 'the bundle is saved (precondition)').toMatch(/sav|success/i);
    });

    await test.step('1-2. Open Master > Inventory Master > Item (Item List); search QA_Bundle_1', async () => {
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List' });
      await app.waitText('Item List');
      await app.sleep(2);
      await app.fill('input[placeholder="Search here.."]', bundle, { note: `Search ${bundle}` });
      await app.sleep(3);
      await app.assertVisible(`xpath=${itemRow(bundle)}`, { note: `${bundle} in the Item List` });
    });

    await test.step('3. Hover the mouse on the Bundle icon in its row', async () => {
      await app.hover(ICON(bundle), { note: 'Hover the Bundle icon' });
      await app.sleep(1.5);
      const t = await tipText(app);
      await app.note(`Tooltip on hover: '${t}'`);
      if (!app.failed) expect(listsComponents(t), `the tooltip lists ${c1} (2) and ${c2} (1)`).toBe(true);
      await app.page.mouse.move(5, 5);
      await app.sleep(1);
    });

    await test.step('4. Move focus to the icon with the keyboard', async () => {
      const icon = app.page.locator(ICON(bundle)).first();
      let focused = false;
      await app.click('input[placeholder="Search here.."]', { note: 'Start from the search box' });
      for (let i = 0; i < 30 && !focused && !app.failed; i++) {
        await app.press('Tab');
        focused = await icon.evaluate((e) => e === document.activeElement || e.contains(document.activeElement)).catch(() => false);
      }
      await app.sleep(1.5);
      const t = await tipText(app);
      await app.note(`Icon focused by Tab: ${focused}; tooltip: '${t}'`);
      if (!app.failed) {
        expect(focused, 'the Bundle icon takes the keyboard focus').toBe(true);
        expect(listsComponents(t), `on focus the tooltip lists ${c1} (2) and ${c2} (1)`).toBe(true);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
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
