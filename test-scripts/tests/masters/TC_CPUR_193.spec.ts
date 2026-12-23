// TC_CPUR_193: Branch Master > Min/Max Qty saves minimum, maximum, re-order qty and days per item   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json; reviewed in
// MargBooks_E2E_TestCases_Item_Ledger_Sale_Purchase_Calc_Accounting (1).xlsx, sheet Item.
// Reviewer (Remark): '1-Before selecting branch system should fill formate name, it's mandatory field. 2-After save check created
// formate should be visible and when click on edit icon then filled data should be visible' - step 6 fills the Format Name before
// the branch is tagged; steps 11-12 check the saved format is listed and its Edit shows the filled data.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: QA Billing General). Multi branch management = Yes is set in
//   Control Room (QA baseline No; put back by the fixture). QA_Item_GST12 is made by lib/testData.ensureItem when missing. The
//   format gets a fresh name per run (QA_MM_<ddHHmmss>) and is deleted at the end.
// Code: ReorderMinMax.component.ts saveBranchReorder ("Format name can't be blank" when !isBranch).
// Written 17-Dec-2026 from the reviewed sheet; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';
import { ensureItem } from '../../lib/testData';

// ------------------------------------------------------------------ local steps (no lib file is changed)
const MODAL = 'ngb-modal-window';
/** XPath string literal of a text. */
const xq = (s: string): string => (!s.includes('"') ? `"${s}"` : `'${s}'`);

/** The checks of a step read the page: they must not run on a screen the test never reached. */
function guard(app: App): void {
  if (app.failed) throw new Error('An earlier step failed (see the step log): the checks after it are not run');
}

async function vis(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 4);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

/** Text of the open windows, last first. */
async function windowsText(app: App): Promise<string> {
  const ms = app.page.locator(`${MODAL}:visible`);
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n');
}

/** Page clock now: the browser context stamps every toast / alert of the app with it (lib/js.ts __mbToasts). */
const clock = (app: App): Promise<number> => pageNow(app.page);

/** Every message the app showed since `t0` (toasts / alerts) plus the text of the open windows and the visible inline
 *  error texts, as one line (logged). */
async function shown(app: App, t0: number): Promise<string> {
  await app.sleep(1.5);
  const toasts = (await getToasts(app.page)).filter((t) => Number(t.at ?? 0) >= t0).map((t) => String(t.t ?? ''));
  // windows: only the short ones (alerts / confirmations), not a whole form or list window
  const boxes = await app.page.evaluate(() => [...document.querySelectorAll(
    'ngb-modal-window, .modal.show, .swal2-popup, .notifier__notification, .toast, .invalid-feedback, .text-danger, .error-msg, mat-error')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => (e as HTMLElement).innerText || '')
    .filter((t) => t.trim().length > 0 && t.length < 300)).catch(() => [] as string[]);
  const all = toasts.concat(boxes).join(' | ').replace(/\s+/g, ' ').trim();
  await app.note(`App messages: ${all.slice(0, 400) || '(none)'}`);
  return all;
}

/** Words of an error the app would show when something broke. */
const BROKE = /\berror\b|exception|something went wrong|failed/i;

/** Side-menu search (as masters/TC_GRBI_295, passed 19-Nov-2026): hover the menu, type `search`, click the entry whose
 *  menu path holds every part of `path` (e.g. ['Branch Master', 'Price List']). */
async function menu(app: App, search: string, path: string[]): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  const cond = path.map((p) => `contains(normalize-space(),${xq(p)})`).join(' and ');
  await app.click(`xpath=(//p[${cond}])[1]`, { insideModal: true, note: `Open Master / ${path.join(' / ')}` });
  await app.sleep(3);
}

/** [col-id, heading] of every grid column (of the top window when `inWindow`); the grid is scrolled right so the
 *  columns drawn only when scrolled to are read too. */
async function columns(app: App, inWindow = false): Promise<string[][]> {
  if (app.failed) return [];
  return app.page.evaluate(async (w) => {
    const root: ParentNode | undefined = w ? [...document.querySelectorAll('ngb-modal-window')].filter((m) => m.getClientRects().length).pop() : document;
    if (!root) return [];
    const seen = new Map<string, string>();
    const grab = () => root.querySelectorAll('.ag-header-cell, .ag-header-group-cell').forEach((h) => {
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const id = h.getAttribute('col-id') || `group:${t}`;
      if (t && (h as HTMLElement).getClientRects().length && !seen.has(id)) seen.set(id, t);
    });
    grab();
    const vps = [...root.querySelectorAll('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport, .ag-header-viewport')] as HTMLElement[];
    const width = Math.max(0, ...vps.map((v) => v.scrollWidth));
    for (let x = 400; x <= width + 400; x += 400) {
      vps.forEach((v) => { v.scrollLeft = x; v.dispatchEvent(new Event('scroll')); });
      await new Promise((r) => setTimeout(r, 250));
      grab();
    }
    vps.forEach((v) => { v.scrollLeft = 0; v.dispatchEvent(new Event('scroll')); });
    return [...seen.entries()];
  }, inWindow).catch(() => [] as string[][]);
}

/** The column headings only. */
async function headings(app: App, inWindow = false): Promise<string[]> {
  const c = await columns(app, inWindow);
  await app.note(`Grid headings: ${c.map((x) => x[1]).join(' | ') || '(none)'}`);
  return c.map((x) => x[1]);
}

/** col-id of the grid column whose heading matches `re`, else `fallback` (TODO live: the fallbacks come from the code). */
async function colOf(app: App, re: RegExp, fallback: string, inWindow = false): Promise<string> {
  const hit = (await columns(app, inWindow)).find((h) => !h[0].startsWith('group:') && re.test(h[1]));
  return hit ? hit[0] : fallback;
}

/** Text of a grid cell (its editor's value while it is edited). */
async function cellText(app: App, cell: string): Promise<string> {
  if (app.failed) return '';
  const loc = app.page.locator(cell).first();
  const v = await loc.evaluate((c) => {
    const inp = c.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  }).catch(() => '');
  await app.note(`Cell ${cell.slice(0, 120)}: ${JSON.stringify(v)}`);
  return v;
}

/** Edit a grid cell: click it (double click when no editor opened), Ctrl+A, the value key by key, Enter. */
async function editCell(app: App, cell: string, value: string | number, note: string): Promise<void> {
  const insideModal = cell.includes('ngb-modal-window');
  await app.click(cell, { note, insideModal });
  await app.sleep(0.8);
  if (!(await vis(app, `${cell}//input`))) {
    await app.dblclick(cell, { note: `${note}: edit`, insideModal });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: `${cell}//input` });
  for (const ch of String(value)) await app.press(ch, { target: `${cell}//input`, note: `${note}: ${value}` });
  await app.press('Enter', { target: `${cell}//input` });
  await app.sleep(1.5);
}

/** Choose the option of select `sel` whose text matches `re` (the screen's option texts differ from the sheet's words). */
async function selectLike(app: App, sel: string, re: RegExp, note: string): Promise<string> {
  const opts = app.failed ? [] : await app.page.locator(sel).first()
    .evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
  const hit = opts.find((o) => re.test(o)) ?? '';
  if (!app.failed) expect(hit, `${note}: an option matching ${re} (offered: ${opts.join(' | ') || 'none'})`).not.toBe('');
  await app.select(sel, hit, { note: `${note}: ${hit}` });
  return hit;
}

/** Text shown by a select (its chosen option). */
async function selected(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  return app.page.locator(sel).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
  }).catch(() => '');
}

/** Esc out of the open window / form; 'Are you sure you want to close?' answered Yes. */
async function escClose(app: App, note = 'Esc: close without saving'): Promise<void> {
  await app.press('Escape', { note });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1.5);
}

// ---- Master > Branch Master > Price List (route /companymaster/price). From the KB only (price-list.md#4;
// backend/knowledge/inventory.yaml 'Price List (Branch price master)'): Create/F2 opens the add window with the name box
// (form field pricename) above the item grid with the rate columns; F10 saves (POST item/pricelistupdate).
// TODO live: none of these locators was seen on the screen yet.
const PL_NAME = 'xpath=(//ngb-modal-window//input[@formcontrolname="pricename" or @id="pricename" or @id="txtpricename"])[1]';
const PL_SEARCH = 'xpath=(//input[not(@id="controlRoomSearchField")][@id="SearchBox" or @id="searchItems" or starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const PL_ROW = (name: string) => `xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(name)}]]`;

async function openPriceList(app: App): Promise<void> {
  await menu(app, 'Price List', ['Branch Master', 'Price List']);
  await app.waitText('Price');
  await app.sleep(2);
}

/** Names in the Price List list (the column headed '...Name', else the first column). */
async function priceListNames(app: App): Promise<string[]> {
  const got = await app.page.evaluate(() => {
    const heads = [...document.querySelectorAll('.ag-header-cell[col-id]')].filter((h) => !h.closest('ngb-modal-window'));
    const h = heads.find((x) => /name/i.test((x as HTMLElement).innerText || '')) || heads[0];
    if (!h) return [];
    const id = h.getAttribute('col-id');
    return [...document.querySelectorAll(`[role=row][row-index] [col-id="${id}"]`)].filter((c) => !c.closest('ngb-modal-window'))
      .map((c) => ((c as HTMLElement).innerText || '').trim());
  }).catch(() => [] as string[]);
  await app.note(`Price lists shown: ${got.join(' | ') || '(none)'}`);
  return got;
}

/** Test data: a NEW price list `name` (Create/F2, name, F10), then it is in the list. */
async function createPriceList(app: App, name: string): Promise<void> {
  await openPriceList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(2);
  await app.fill(PL_NAME, name, { insideModal: true, note: `Price List Name ${name}` });
  await app.press('F10', { note: 'F10 Save' });
  await app.sleep(3);
  if (await vis(app, PL_NAME)) await escClose(app, 'Close the add window (saved)');
  await openPriceList(app);
  await app.fill(PL_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  await app.assertVisible(PL_ROW(name), { note: `TEST DATA: price list ${name} is saved` });
  await os.home(app);
}

/** Clean-up: delete the price list of this run (nothing when it is not there). */
async function deletePriceList(app: App, name: string): Promise<void> {
  await openPriceList(app);
  await app.fill(PL_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  if (!(await app.page.locator(PL_ROW(name)).count().catch(() => 0))) {
    await app.note(`Price list ${name} is not in the list: nothing to delete`);
    await os.home(app);
    return;
  }
  await app.click(PL_ROW(name), { note: `Row ${name}` });
  // TODO live: the row's delete button (Griddeletetbtn* on the other master lists)
  await app.click(`${PL_ROW(name)}//button[starts-with(@id,"Griddeletetbtn") or contains(@class,"del")]`, { note: `Delete ${name}` });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Delete? Yes' });
  await app.sleep(2);
  await os.home(app);
}

// ---------------------------------------------------------------- end of the local steps

// ---- Master > Branch Master > Min/Max Qty (route /companymaster/reorderqty; ReorderMinMax.component.ts from the code KB):
// Create opens the add window: Format Name (ngModel formatName - "Format name can't be blank" when empty), the branch selector
// (selectedBranchModel, branches from company/list), an item grid with Product, Packing, Minimum Qty. (minQty), Maximum Qty.
// (maxQty), Reorder Qty. and Reorder Days; Save posts reorder/branchreorderqtysave. TODO live: none of these locators was seen yet.
// live 17-Dec-2026 (r3 screenshot): Create opens a full PAGE 'Create Min/Max Qty' (not a modal): Search here.. |
// Format Name * [box] | Tag Branch [dropdown]; grid Name | Packing | Minimum Qty. | Maximum Qty. | Reorder Qty. | Reorder Days; F10 Save
const MM_FORMAT = 'xpath=(//*[normalize-space(text())="Format Name"]/following::input[1][not(ancestor::ngb-modal-window)])[1]';
const MM_ROW = (name: string) => `xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(name)}]]`;
const MM_ITEM_ROW = (item: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(item)}]]`;

async function openMinMax(app: App): Promise<void> {
  await menu(app, 'Min/Max', ['Branch Master', 'Min/Max']);
  await app.sleep(2);
  if (!app.failed) expect(app.page.url(), 'the Min/Max Qty page is open (/reorderqty)').toMatch(/reorderqty/i);
}

/** The branch selector of the open add window: the first branch is tagged. Returns the branch shown afterwards. */
async function tagBranch(app: App): Promise<string> {
  const page = app.page;
  const LBL = 'xpath=(//*[self::label or self::span or self::div][normalize-space()="Tag Branch"][not(ancestor::ngb-modal-window)])[1]';
  const sel = page.locator(`${LBL}/following::select[1]`).first();
  if (await sel.isVisible().catch(() => false)) {
    const opts = await sel.evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
    await app.note(`Branch options: ${opts.join(' | ')}`);
    const want = opts.find((o) => o && !/^(select|--)/i.test(o)) ?? '';
    if (want) await sel.selectOption({ label: want });
    await app.sleep(1.5);
    return want;
  }
  const box = page.locator(`${LBL}/following::*[self::ng-multiselect-dropdown or self::ng-select or self::input][1]`).first();
  // live 17-Dec-2026 (r7/r25): the Tag Branch control is none of the tags above and a click mid-box did not open it.
  // Record the markup around the label, then try the usual dropdown buttons, then the arrow at the right of the box.
  const around = await page.locator(LBL).evaluate((e) => (e.parentElement?.parentElement?.outerHTML || '').replace(/\s+/g, ' ').slice(0, 1500)).catch(() => '');
  await app.note(`Tag Branch markup: ${around}`);
  const btn = page.locator('.multiselect-dropdown .dropdown-btn, .dropdown-btn, .ng-select-container, mat-select, .p-multiselect')
    .filter({ visible: true }).first();
  if (await box.isVisible().catch(() => false)) await box.click({ timeout: 15000 });
  else if (await btn.count()) await btn.click({ timeout: 15000 });
  else {
    const lb = await page.locator(LBL).boundingBox();
    if (!lb) throw new Error("no 'Tag Branch' label on the page");
    await page.mouse.click(lb.x + lb.width + 175, lb.y + lb.height / 2);   // the arrow of the box
  }
  await app.sleep(1.5);
  await app.screenshot('tag_branch_open');
  const opt = page.locator('.dropdown-list li.multiselect-item-checkbox:not(:has-text("Select All")), .ng-dropdown-panel .ng-option, [role="option"], mat-option, .p-multiselect-item, .dropdown-menu.show .dropdown-item, .dropdown-menu.show li')
    .filter({ visible: true }).filter({ hasNotText: /select all/i }).first();
  const text = (await opt.innerText().catch(() => '')).trim();
  await app.note(`Branch: tag '${text}'`);
  await opt.click({ timeout: 10000 });
  await app.sleep(1.5);
  await page.keyboard.press('Escape').catch(() => undefined);
  await app.sleep(0.5);
  return text;
}

/** In the open add / edit window: find `item` in the grid (search box of the window when there) and return its row xpath. */
async function findGridItem(app: App, item: string): Promise<string> {
  await app.fill('xpath=(//input[starts-with(@placeholder,"Search")][not(@id="controlRoomSearchField")][not(ancestor::ngb-modal-window)])[1]', item, { optional: true, note: `Find ${item}` });
  await app.sleep(2.5);
  await app.click(`xpath=(${MM_ITEM_ROW(item)}//div[@role="gridcell"])[1]`, { note: `Row ${item}` });
  return MM_ITEM_ROW(item);
}

/** Cell xpath of `row` in the column whose heading matches `re` (fallback col-id `fb`). */
async function mmCell(app: App, row: string, re: RegExp, fb: string): Promise<string> {
  const col = await colOf(app, re, fb, false);
  return `xpath=(${row}//div[@col-id="${col}"])[last()]`;
}

const MM_COLS: [string, RegExp, string][] = [
  ['Minimum Qty.', /^Min(imum)?\.?\s*Qty/i, 'minQty'],
  ['Maximum Qty.', /^Max(imum)?\.?\s*Qty/i, 'maxQty'],
  ['Reorder Qty.', /^Re-?order\s*Qty/i, 'reorderQty'],
  ['Reorder Days', /^Re-?order\s*Days/i, 'reorderDays'],
];

/** Clean-up: delete the Min/Max format `name` when it is listed. */
async function deleteFormat(app: App, name: string): Promise<void> {
  await openMinMax(app);
  await app.fill(PL_SEARCH, name, { optional: true, note: `Search ${name}` });
  await app.sleep(2.5);
  if (!(await app.page.locator(MM_ROW(name)).count().catch(() => 0))) {
    await app.note(`Min/Max format ${name} is not in the list: nothing to delete`);
    await os.home(app);
    return;
  }
  await app.click(MM_ROW(name), { note: `Row ${name}` });
  await app.click(`${MM_ROW(name)}//button[starts-with(@id,"Griddeletetbtn") or contains(@class,"del") or @title="Delete"]`, { note: `Delete ${name}` });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Delete? Yes' });
  await app.sleep(2);
  await os.home(app);
}

const ITEM = 'QA_Item_GST12';
const VALUES = [5, 20, 10, 7];

test('Min/Max Qty saves min, max, reorder qty and days → Multi branch management = Yes → Min/Max Qty → Create → Format Name → tag branch → QA_Item_GST12 5 / 20 / 10 / 7 → Save → format listed → Edit shows the data',
  { tag: ['@TC_CPUR_193', '@p2', '@masters', '@branch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_193', createsData: true });
  const fmt = os.freshName('QA_MM');
  let row = '';
  let t0 = 0;

  try {
    await test.step("1-4. Dashboard > Settings > Control Room > Configure; search 'Multi branch management'; set Yes; Esc, Save, Ok", async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Multi branch management = Yes');
      await app.assertSetting('Multi branch management = Yes');
      await app.reload();
      await app.sleep(6);
      await ensureItem(app, ITEM);
    });

    await test.step('5. Open Master > Branch Master > Min/Max Qty and click Create', async () => {
      await openMinMax(app);
      await app.click('xpath=//button[contains(normalize-space(),"Create")][not(ancestor::ngb-modal-window)]', { optional: true, note: 'Create' });
      if (!(await vis(app, MM_FORMAT))) await app.press('F2', { note: 'Create (F2)' });
      await app.sleep(2.5);
      await app.assertVisible(MM_FORMAT, { note: 'the add window with Format Name is open' });
    });

    await test.step('6. Fill the Format Name (mandatory) QA_MM_<run> before the branch', async () => {
      await app.fill(MM_FORMAT, fmt, { note: `Format Name ${fmt}` });
      await app.assertValue(MM_FORMAT, fmt);
    });

    await test.step('7. Tag the branch in the branch selector', async () => {
      const b = await tagBranch(app);
      await app.screenshot('TC_CPUR_193_branch');
      guard(app);
      expect(b, 'a branch is tagged').not.toBe('');
    });

    await test.step('8. Pick item QA_Item_GST12', async () => {
      row = await findGridItem(app, ITEM);
    });

    await test.step('9. Enter Minimum Qty. 5, Maximum Qty. 20, Reorder Qty. 10, Reorder Days 7', async () => {
      for (let i = 0; i < MM_COLS.length; i++) {
        const [what, re, fb] = MM_COLS[i];
        await editCell(app, await mmCell(app, row, re, fb), VALUES[i], `${what} of ${ITEM}`);
      }
      await app.screenshot('TC_CPUR_193_filled');
    });

    await test.step('10. Click Save', async () => {
      t0 = await clock(app);
      await app.click('xpath=(//button[contains(normalize-space(),"Save")][not(ancestor::ngb-modal-window)])[last()]', { note: 'F10 Save' });
      const said = await shown(app, t0);
      guard(app);
      expect(said, 'save success message').toMatch(/success/i);
      if (await vis(app, MM_FORMAT)) await escClose(app, 'Close the add window (saved)');
    });

    await test.step('11. Back in the Min/Max Qty list: the created format is visible', async () => {
      await openMinMax(app);
      await app.fill(PL_SEARCH, fmt, { optional: true, note: `Search ${fmt}` });
      await app.sleep(2.5);
      await app.screenshot('TC_CPUR_193_list');
      await app.assertVisible(MM_ROW(fmt), { note: `format ${fmt} is listed` });
    });

    await test.step('12. Click its Edit icon: the filled data is visible (QA_Item_GST12: 5 / 20 / 10 / 7)', async () => {
      await app.click(MM_ROW(fmt), { note: `Row ${fmt}` });
      await app.click(`${MM_ROW(fmt)}//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit") or @title="Edit"]`, { note: `Edit ${fmt}` });
      await app.sleep(3);
      guard(app);
      expect((await app.page.locator(MM_FORMAT).first().inputValue().catch(() => '')).trim(), 'Format Name shown').toBe(fmt);
      row = await findGridItem(app, ITEM);
      const got: number[] = [];
      for (const [, re, fb] of MM_COLS) got.push(Number((await cellText(app, await mmCell(app, row, re, fb))).replace(/,/g, '')));
      await app.screenshot('TC_CPUR_193_edit');
      guard(app);
      expect(got, 'Minimum Qty. 5, Maximum Qty. 20, Reorder Qty. 10, Reorder Days 7').toEqual(VALUES);
      await escClose(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteFormat(app, fmt);
    });
  }
});
