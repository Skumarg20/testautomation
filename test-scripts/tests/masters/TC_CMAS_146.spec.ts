// TC_CMAS_146: Agency General Discount outside its From-To period is not applied   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW agency QA_Agency_146_<time> (the sheet's QA_Agency_1), a NEW item of it
//   QA_Item_146_<time> (M.R.P 150, Sale Rate 100) and its stock: one purchase bill of batch B146<time> x 5 from QA_SUPPLIER
//   (lib/testData.buyBatch; the supplier is created when missing). Party: QA_Party_Debtor (the sheet's party, present in
//   QA Pharma Distribution as the other Pharma specs use it). The sale bills are left unsaved.
// Data notes: company QA Pharma Distribution (the sheet's company). The period is typed as MM/YYYY (careportal 307449:
//   "From / To month and year"). QUESTION: the From/To editors and which Disc column a bill party falls under were never
//   recorded; the sheet's 'Disc' column is used. The control of the sheet ('To' = this month gives 10 %) is step 6a.
// Destructive: creates an agency, an item and a purchase bill in the QA company (they stay: the sheet has no delete step).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';
import { buyBatch } from '../../lib/testData';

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

// ---- Item master. Selectors of the item specs that passed live (masters/TC_MSTR_002 + TC_MSTR_005 as gathered in
// masters/TC_MSTR_001: Unit / HSN/SAC / Tax Category typed and picked from the suggestion list, Company through 'Select
// Agency', F10, opening question; TC_MSTR_012: row + F3 = 'Modify Item'; TC_CMAS_063: row Delete button + Yes).
const ITEM_ROW = (name: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()=${xq(name)}]]`;
interface NewItem { name: string; mrp: number; rate: number; prate?: number; agency?: string; more?: (app: App) => Promise<void> }

/** Type `typed` in a lookup box and take the suggestion `option` (never Esc: Esc closes the whole form). */
async function pick(app: App, box: string, typed: string, option: string): Promise<void> {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()=${xq(option)}]`, { note: `Pick ${option}` });
  await app.sleep(1);
}

/** Master > Inventory Master > Item (Alt+I) > Create (F2): a NEW item (Unit PCS, HSN 12345678, GST Sale - 12%,
 *  Company `agency` or Others, M.R.P / [Purchase Rate] / Sale Rate), saved without opening stock. */
async function createItem(app: App, it: NewItem): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', it.name.slice(-20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', it.name, { note: `Product ${it.name}` });
  await pick(app, '#unit', 'PCS', 'PCS');
  await app.assertValue('#unit', 'PCS');
  await pick(app, '#hsn', '12345678', '12345678');
  await pick(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  const agency = it.agency || 'Others';
  await app.click('#txtcompName');
  await app.fill('#txtcompName', agency, { note: `Company ${agency}` });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()=${xq(agency)}]`, { insideModal: true, note: `Row ${agency}` });
  await app.sleep(2);
  await app.assertValue('#txtcompName', agency);
  await app.fill('#txtmrp', it.mrp, { note: `M.R.P ${it.mrp}` });
  if (it.prate !== undefined) await app.fill('#txtprate', it.prate, { note: `Purchase Rate ${it.prate}` });
  await app.fill('#txtratea', it.rate, { note: `Sale Rate ${it.rate}` });
  if (it.more) await it.more(app);
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnNo', { insideModal: true, note: 'Opening stock: No' });
  await app.sleep(2);
  await os.home(app);
}

/** Item List (Alt+I) -> search -> click the item's row -> F3: 'Modify Item' of `name`. */
async function openModifyItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.press('F3', { note: 'Edit (F3)' });
  await app.waitText('Modify Item');
  await app.sleep(2);
  await app.assertValue('#txtProduct', name);
}

/** On the open Create / Modify Item form: tick Advance Info when it is not ticked, so its fields show. */
async function advanceInfo(app: App): Promise<void> {
  if (!app.failed && !(await app.page.locator('#moreInfo').first().isChecked().catch(() => false))) {
    await app.click('#moreInfo', { note: 'Tick Advance Info' });
  }
  await app.sleep(1);
}

/** Advance Info > Discount = Applicable, Item Disc% = `pct` (careportal 296914; ids #ddldiscount / #txtitemdiscount1). */
async function itemDiscount(app: App, pct: number): Promise<void> {
  await app.select('#ddldiscount', 'Applicable', { note: 'Discount: Applicable' });
  await app.click('#txtitemdiscount1');
  await app.press('Control+a', { target: '#txtitemdiscount1' });
  await app.fill('#txtitemdiscount1', pct, { note: `Item Disc% ${pct}` });
  await app.press('Tab', { target: '#txtitemdiscount1' });
  await app.sleep(1);
}

/** F10 Update on the open Modify Item form: 'Record Updated Successfully'. */
async function updateItem(app: App): Promise<void> {
  await app.press('F10', { note: 'Update (F10)' });
  await app.waitText('Record Updated Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** Clean-up: delete the item of this run (nothing when it was never saved). */
async function deleteItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  await app.sleep(3);
  if (!(await app.page.locator(`xpath=${ITEM_ROW(name)}`).count().catch(() => 0))) {
    await app.note(`Item ${name} is not in the list: nothing to delete`);
    return;
  }
  await app.click(`xpath=${ITEM_ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ITEM_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Delete? Yes' });
  await app.sleep(2);
  await os.home(app);
}

/** Master > Inventory Master > Agency > Create (F2): a NEW agency (company) `name` (masters/TC_CMAS_090: #txtCName, F10). */
async function createAgency(app: App, name: string): Promise<void> {
  await menu(app, 'Agency', ['Inventory Master', 'Agency']);
  await app.waitText('List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(2);
  await app.fill('#txtCName', name, { note: `Agency ${name}` });
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Successfully');
  await app.sleep(2);
  await os.home(app);
}

// ---- Master > Discount Master > Agency General Discount (route /mstr/agency-general-discount; backend/knowledge/extra/
// inventory_more.yaml: search box #searchItems, pinned column ItemCompName '<agency caption> Name', columns Retailers,
// Disc, Disc 2, Stockists, Distributors, Others, From, To, Less By; a row is saved when it is left; Import from Excel /
// Export to Excel). TODO live: never recorded.
const AGD_ROW = (agency: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id="ItemCompName"][normalize-space()=${xq(agency)}]]`;

async function openAgencyDiscount(app: App): Promise<void> {
  await menu(app, 'Agency General', ['Discount Master', 'Agency General Discount']);
  await app.waitText('Retailers');
  await app.sleep(2);
}

/** The cell of column `re` in the row of `agency` (searched first). */
async function agdCell(app: App, agency: string, re: RegExp, fallback: string): Promise<string> {
  await app.fill('input#searchItems', agency, { note: `Search ${agency}` });
  await app.sleep(2.5);
  await app.assertVisible(`xpath=${AGD_ROW(agency)}`, { note: `Row ${agency}` });
  const col = await colOf(app, re, fallback);
  return `xpath=(${AGD_ROW(agency)}//div[@col-id="${col}"])[last()]`;
}

// ---- Sale bill (local steps of sales/TC_GRBI_339; their sources: TC_SALE_039 / TC_SALE_096 passed 19-Nov-2026,
// lib/outstandingSteps.ts pickParty / createParty passed live 11/14-Dec-2026).
const ROWCELL = (r: number, col: string) => `xpath=(//div[@row-index="${r}"][not(ancestor::ngb-modal-window)]//div[@col-id="${col}"])[1]`;

/** Sale > Bill > Create (Alt+N) for `party` (`create`: a NEW debtor made in Select Party, as outstandingSteps.createParty). */
async function newBill(app: App, party: string, create = false): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: 'Transaction Preferences', note: 'Close Set Transaction Preferences (when shown)' });
  const asked = !app.failed && (await app.page.locator(`${MODAL}:visible`, { hasText: 'Select Party' }).count().catch(() => 0)) > 0;
  if (!asked) {
    await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
    await app.press('Enter', { target: '[formcontrolname="ledgerName"]', note: 'Enter opens Select Party' });
    await app.waitText('Select Party');
    await app.sleep(1.5);
  }
  if (create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list if it opened by itself' });
  await app.sleep(1);
}

/** Type `v` in the grid editor `col` of row `r` and Enter. */
async function typeCell(app: App, r: number, col: string, v: number): Promise<void> {
  const box = `#txt-${col}-${r}`;
  if (!(await vis(app, box))) {
    await app.click(ROWCELL(r, col), { note: `${col} cell of line ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: box });
  await app.fill(box, v, { note: `${col} ${v}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.5);
}

/** Quantity of line `r`; the cells after it (Free, Rate, Disc) keep what the app filled (Enter). */
async function setQty(app: App, r: number, qty: number): Promise<void> {
  const u1 = (await app.page.locator('.ag-header-cell[col-id="unitToEnteredValue"]').count().catch(() => 0)) > 0;
  await typeCell(app, r, u1 ? 'unitToEnteredValue' : 'quantity', qty);
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'tock', note: 'Stock alert (when shown): Yes' });
  for (const [col, what] of [['free', 'Free: as the app filled it'], ['salePurchaseRate', 'Rate as offered'], ['discount1', 'Disc 1 % as filled']]) {
    if (await vis(app, `#txt-${col}-${r}:focus`)) {
      await app.press('Enter', { target: `#txt-${col}-${r}`, note: what });
      await app.sleep(1.5);
      await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true, ifText: 'Change Rate', note: "Update Change Rate: Don't Store (when asked)" });
    }
  }
}

/** Line `r`: Space on Product -> Select Item -> `item` -> (M.R.P lot / batch window: the offered one) -> quantity. */
async function itemLine(app: App, r: number, item: string, qty: number): Promise<void> {
  if (!(await vis(app, `#txt-itemLinkID-${r}`))) {
    await app.click(ROWCELL(r, 'itemLinkID'), { optional: true, unlessText: 'Select Item', note: `Product cell of line ${r + 1}` });
    await app.sleep(1);
  }
  await app.press('Space', { target: `#txt-itemLinkID-${r}`, optional: true, unlessText: 'Select Item', note: `Space: Select Item on line ${r + 1}` });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()=${xq(item)}]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'Batch / M.R.P lot window: take the offered one' });
    await app.sleep(2);
  }
  await app.assertVisible(`xpath=//div[@row-index="${r}"]//div[@col-id="itemLinkID"][contains(.,${xq(item)})]`, { note: `Line ${r + 1} is ${item}` });
  await setQty(app, r, qty);
}

/** Leave the lines (empty next line, item list closed) so the line values are worked out. */
async function settleLines(app: App): Promise<void> {
  await app.sleep(1.5);
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty line' });
  await app.sleep(1);
}

interface LineVals { row: number; qty: number; free: number; rate: number; disc: number; amount: number; raw: Record<string, string> }

/** The bill line of `item` (the first, or the `nth` one), read cell by cell; throws when the bill has no such line. */
async function lineOf(app: App, item: string, nth = 0): Promise<LineVals> {
  const got = await app.page.evaluate(([name, k]) => {
    const rows = [...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window') && !r.closest('.ag-floating-bottom'));
    const text = (c: Element) => {
      const inp = c.querySelector('input') as HTMLInputElement | null;
      return ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
    };
    const idxs = [...new Set(rows.filter((r) => [...r.querySelectorAll('[col-id="itemLinkID"]')].some((c) => text(c).includes(name as string)))
      .map((r) => r.getAttribute('row-index')))];
    const idx = idxs[k as number];
    if (idx == null) return null;
    const out: Record<string, string> = {};
    rows.filter((r) => r.getAttribute('row-index') === idx).forEach((r) => r.querySelectorAll('[col-id]').forEach((c) => {
      const id = c.getAttribute('col-id') || '';
      const v = text(c);
      if (v || !(id in out)) out[id] = v;
    }));
    return { idx: Number(idx), out };
  }, [item, nth] as [string, number]).catch(() => null);
  if (!got) throw new Error(`The bill has no line ${nth + 1} with ${item}`);
  const o = got.out;
  const n = (k: string) => os.num(o[k]);
  const v: LineVals = { row: got.idx, qty: n('quantity') || n('unitToEnteredValue'), free: n('free'), rate: n('salePurchaseRate'), disc: n('discount1'), amount: n('DisplayAmount'), raw: o };
  await app.note(`Line ${item}: qty ${v.qty} free ${v.free} rate ${v.rate} disc1 ${v.disc} amount ${v.amount} (cells ${Object.keys(o).join(',')})`);
  return v;
}

/** Product names of every line of the bill (free item lines included). */
async function lineItems(app: App): Promise<string[]> {
  const got = await app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index] [col-id="itemLinkID"]')]
    .filter((c) => !c.closest('ngb-modal-window'))
    .map((c) => (((c.querySelector('input') as HTMLInputElement | null)?.value) || (c as HTMLElement).innerText || '').trim())
    .filter((t) => t)).catch(() => [] as string[]);
  await app.note(`Bill lines: ${got.join(' | ') || '(none)'}`);
  return got;
}

// ---------------------------------------------------------------- end of the local steps

test('Agency General Discount outside its From-To period is not applied',
  { tag: ['@TC_CMAS_146', '@p2', '@masters', '@discount'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_146', createsData: true });
  const PARTY = 'QA_Party_Debtor';
  const agency = os.freshName('QA_Agency_146');
  const item = os.freshName('QA_Item_146');
  const DISC = 10;
  /** MM/YYYY of the month `offset` months from now. */
  const month = (offset: number): string => {
    const d = new Date();
    const x = new Date(d.getFullYear(), d.getMonth() + offset, 1);
    return `${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`;
  };

  await test.step('1. Open Master > Discount Master > Agency General Discount', async () => {
    await app.useCompany('QA Pharma Distribution');
    await createAgency(app, agency);
    await createItem(app, { name: item, mrp: 150, rate: 100, agency });
    await buyBatch(app, { item, batch: `B146${item.slice(-6)}`, mmyy: '1228', qty: 5, supplier: 'QA_SUPPLIER' });
    await os.home(app);
    await openAgencyDiscount(app);
  });

  await test.step('2. For QA_Agency_1 set Disc 10, From two months ago, To last month; press Esc', async () => {
    await editCell(app, await agdCell(app, agency, /^Disc$/i, 'disc'), DISC, 'Disc');
    await editCell(app, await agdCell(app, agency, /^From$/i, 'fromdate'), month(-2), 'From (two months ago)');
    await editCell(app, await agdCell(app, agency, /^To$/i, 'todate'), month(-1), 'To (last month)');
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await os.home(app);
  });

  await test.step('3. Open Sale > Bill dated today, party QA_Party_Debtor', async () => {
    await newBill(app, PARTY);
  });

  await test.step('4. Add the QA_Agency_1 item, quantity 1', async () => {
    await itemLine(app, 0, item, 1);
    await settleLines(app);
  });

  await test.step('5. Read the Disc % of the line', async () => {
    guard(app);
    const l = await lineOf(app, item);
    expect(l.disc, 'Disc % stays 0 (no agency general discount) for a bill dated this month').toBe(0);
  });

  await test.step('6. Press Esc without saving', async () => {
    await os.home(app);
  });

  await test.step('6a. Control (expected): changing To to this month and reopening the bill gives 10%', async () => {
    await openAgencyDiscount(app);
    await editCell(app, await agdCell(app, agency, /^To$/i, 'todate'), month(0), 'To (this month)');
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await newBill(app, PARTY);
    await itemLine(app, 0, item, 1);
    await settleLines(app);
    guard(app);
    const l = await lineOf(app, item);
    expect(l.disc, 'with To = this month the line gets the agency general discount 10%').toBe(DISC);
    await os.home(app);
  });
});
