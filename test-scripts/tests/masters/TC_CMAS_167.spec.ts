// TC_CMAS_167: Create a Buy X Get Y Free scheme by company   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW agency QA_Agency_167_<time> (the sheet's QA_Agency_1) with two NEW items
//   QA_Item_X_167_<time> (the sheet's QA_Item_GST12) and QA_Item_Y_167_<time> (the sheet's QA_Item_GST5), and the scheme
//   QA_BXGY_167_<time> (the sheet's QA_BXGY). The scheme and the saved bill are deleted at the end; agency and items stay
//   (the agency cannot be deleted while items use it). Party: QA_Party_Debtor (the sheet's party).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: QA Billing General). Settings set by the script and put
//   back by the fixture: 'Sales Promotions' = Yes (sheet) and 'Stock Negative Allowed' = Yes asked of the company baseline
//   (the new items have no stock; the sheet wants stock). Scheme Type 'Buy X Get Y Free' and criteria 'Company' are proven
//   live (masters/TC_GRBI_295). QUESTION / TODO live: the grid columns of the company-wise Buy X Get Y row (Buy Qty, free
//   item, Free Qty) are UNVERIFIED in the sheet; they are found by heading, fallbacks fromquantity / freeitem / freequantity.
//   The bill save is refused any WhatsApp / SMS / e-mail call (blockMessages).
// Destructive: creates and deletes a scheme and a sale bill; creates an agency and two items.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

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

// ---- Load Scheme (sales/TC_SALE_039 passed): 'Applicable Scheme' window; an applicable scheme carries the green
// Apply tick span#GridApplybtn*, a scheme that does not apply is listed without it (TC_SALE_096 passed).
const SCH_ROW = (name: string) => `xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()=${xq(name)}]]`;
const TICK = (name: string) => `${SCH_ROW(name)}//span[starts-with(@id,"GridApplybtn")]`;

async function loadScheme(app: App): Promise<void> {
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty line' });
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]', { note: 'Load Scheme' });
  await app.waitText('Applicable Scheme');
  await app.sleep(2);
}

/** In the open Applicable Scheme window: is `name` listed, and does it carry the green tick? */
async function schemeState(app: App, name: string): Promise<{ listed: boolean; tick: boolean }> {
  const listed = (await app.page.locator(SCH_ROW(name)).count().catch(() => 0)) > 0;
  const tick = (await app.page.locator(TICK(name)).count().catch(() => 0)) > 0;
  await app.note(`Applicable Scheme: ${name} listed ${listed}, green tick ${tick}`);
  return { listed, tick };
}

/** No real WhatsApp / SMS / e-mail may leave a test (a saved bill can send one to the party): such calls are refused
 *  while the test runs. Returns the function that removes the block (the page is shared with the next test). */
const MESSAGE_URL = /whatsapp|send-?sms|\/sms\b|sendmail|send-?email|mail\/send/i;
async function blockMessages(app: App): Promise<() => Promise<void>> {
  const handler = async (route: Route) => {
    if (route.request().method() === 'GET') return route.fallback();
    console.log(`  [blocked] ${route.request().method()} ${route.request().url()} (no real WhatsApp / SMS / e-mail from tests)`);
    return route.abort();
  };
  const match = (u: URL) => MESSAGE_URL.test(u.href);
  await app.page.route(match, handler);
  return () => app.page.unroute(match, handler).catch(() => undefined);
}

/** F10 the open bill (Mode Of Payment: SAVE with what it shows); returns the Bill No. and the toasts. Ends on the dashboard. */
async function saveBill(app: App): Promise<{ no: string; said: string }> {
  await app.press('Escape', { optional: true, ifText: 'Select Item', note: 'Close the item list of the empty line' });
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const toasts = os.watchToasts(app);
  const done = async () => /Saved Successfully|Updated Successfully/i.test(await toasts());
  for (let i = 0; i < 3 && !app.failed; i++) {
    if ((await done()) || (await app.page.locator(`${MODAL}:visible`).count().catch(() => 0))) break;
    await app.press('F10', { note: 'End / F10: save' });
    await app.sleep(3);
  }
  if (/Mode Of Payment/i.test(await windowsText(app))) {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
  }
  for (let t = 0; t < 20 && !app.failed && !(await done()); t++) await app.page.waitForTimeout(500);
  const said = await toasts();
  await app.note(`Save of bill ${no}: ${said || '(no toast read)'}`);
  await os.home(app);   // closes the print window ('Select Format') and the next empty bill
  return { no, said };
}

// ---- Master > Sales Promotions. Proven live: the menu search 'Sales Prom' (masters/TC_GRBI_295, passed 19-Nov-2026);
// Create Scheme #txtSchemeName / #ddlSchemeType ('Item - Free/Discount', 'Buy X Get Y Free') / #ddlSelectionCriteria,
// applicability row #txt-fromdate-0 / #txt-todate-0 / Enter Enter (times) / #drp-days-0, 'Go to Grid' -> 'Scheme
// Item-Wise' -> row check box -> Ok, slab row #drp-basis-0 / #txt-fromquantity-0 / #txt-toquantity-0 / #drp-unit-0 /
// #drp-offertype-0 / #txt-freequantity-0, F10 -> 'Scheme Management' row 'Active'; the row's del button -> 'Are you sure
// you want to delete the selected Record?' -> Yes; 'Esc Close' of the create form (sales/TC_SALE_039, TC_GRBI_295).
const LIST_ROW = (name: string) => `xpath=//div[@role="row"][.//div[@col-id][normalize-space()=${xq(name)}]]`;
const STATUS = 'xpath=(//select[option[normalize-space()="Active"]][not(ancestor::div[@role="row"])][not(ancestor::ngb-modal-window)])[1]';   // TODO live
/** Scheme Type 'Item Free/Discount' of the sheet: the option reads 'Item - Free/Discount' on the screen (TC_SALE_039). */
const ITEM_TYPE = /^Item\s*-?\s*Free\s*\/\s*Discount$/i;
const LIST_SEARCH = 'xpath=(//input[not(@id="controlRoomSearchField")][@id="SearchBox" or @id="searchItems" or starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';

async function openSchemes(app: App): Promise<void> {
  await menu(app, 'Sales Prom', ['Sales Promotions']);
  await app.waitText('Scheme Management');
  await app.sleep(2);
}

/** Scheme Management: Status filter All and the list searched for `name` (TODO live: the list search box). */
async function findScheme(app: App, name: string): Promise<void> {
  await app.select(STATUS, 'All', { note: 'Status filter: All' });
  await app.sleep(2);
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
}

/** Rows of the scheme list named `name` (after findScheme). */
async function schemeRows(app: App, name: string): Promise<number> {
  const n = await app.page.locator(LIST_ROW(name)).count().catch(() => 0);
  await app.note(`Scheme list rows named ${name}: ${n}`);
  return n;
}

/** Master > Sales Promotions > F2: 'Create Scheme' with Scheme Name and Scheme Type (option chosen by `type`). */
async function newScheme(app: App, name: string, type: RegExp): Promise<void> {
  await openSchemes(app);
  await app.press('F2', { note: 'Create/F2: new scheme' });
  await app.waitText('Create Scheme');
  await app.sleep(2);
  await app.fill('#txtSchemeName', name, { note: `Scheme Name ${name}` });
  await selectLike(app, '#ddlSchemeType', type, 'Scheme Type');
  await app.sleep(1.5);
}

/** Applicability row: From Date today, To Date today + `toDays`, times as default (full day), Days All. */
async function applicability(app: App, toDays = 0): Promise<void> {
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Applicability: From Date' });
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]', { note: 'Second click starts editing' });
  await app.assertVisible('#txt-fromdate-0');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-fromdate-0' });
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true, note: 'From Date today' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-todate-0' });
  await app.fill('#txt-todate-0', toDays ? `{today+${toDays}}` : '{today}', { insideModal: true, note: toDays ? `To Date today + ${toDays}` : 'To Date today' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { note: 'From Time as default (12:00 am)' });
  await app.sleep(1);
  await app.press('Enter', { note: 'To Time as default (11:59 pm)' });
  await app.sleep(1);
  await app.select('#drp-days-0', 'All', { note: 'Days: All' });
  await app.press('Enter');
  await app.sleep(1);
}

/** Click 'Go to Grid': the list window (items / companies) opens. */
async function openGrid(app: App): Promise<void> {
  await app.click('xpath=//button[normalize-space()="Go to Grid"]', { note: 'Go to Grid' });
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok"]', { note: 'The Go to Grid list is open' });
  await app.sleep(1.5);
}

/** In the open Go to Grid list: tick every name of `pick` (none: nothing ticked), then Ok. */
async function tickItems(app: App, pick: string[]): Promise<void> {
  for (const n of pick) {
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="searchItems" or @id="SearchBox" or contains(@placeholder,"Search")]', n, { insideModal: true, optional: true, note: `Search ${n}` });
    await app.sleep(2);
    await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()=${xq(n)}]]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]`, { insideModal: true, note: `Tick ${n}` });
    await app.sleep(1);
  }
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok"]', { insideModal: true, note: 'Ok' });
  await app.sleep(2);
}

/** In the top window: search `name`, click its row, Enter (an item list opened from a grid cell). */
async function pickInWindow(app: App, name: string): Promise<void> {
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="searchItems" or @id="SearchBox" or contains(@placeholder,"Search")]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()=${xq(name)}]`, { insideModal: true, note: `Row ${name}` });
  await app.press('Enter', { note: `Take ${name}` });
  await app.sleep(2);
}

/** Text of every slab row of the open scheme form (rows that have a Basis cell), cell by cell. */
async function slabRows(app: App): Promise<string[]> {
  const got = await app.page.evaluate(() => {
    const rows = [...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window'));
    const by = new Map<string, string[]>();
    rows.forEach((r) => {
      const k = r.getAttribute('row-index') || '';
      const cells = [...r.querySelectorAll('[col-id]')].filter((c) => !/action/i.test(c.getAttribute('col-id') || ''))
        .map((c) => ((c.querySelector('select') as HTMLSelectElement | null)?.selectedOptions[0]?.text || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim());
      if (r.querySelector('[col-id="basis"]')) by.set(k, (by.get(k) || []).concat(cells));
    });
    return [...by.values()].map((c) => c.filter(Boolean).join(' | '));
  }).catch(() => [] as string[]);
  await app.note(`Scheme rows: ${got.join(' || ') || '(none)'}`);
  return got;
}

/** What the open scheme form shows: name, type, criteria and the slab rows. */
async function readScheme(app: App): Promise<{ name: string; type: string; criteria: string; rows: string[] }> {
  const name = (await app.page.locator('#txtSchemeName').first().inputValue().catch(() => '')).trim();
  const out = { name, type: await selected(app, '#ddlSchemeType'), criteria: await selected(app, '#ddlSelectionCriteria'), rows: await slabRows(app) };
  await app.note(`Scheme form: ${JSON.stringify(out)}`);
  return out;
}

/** Open the editor of slab cell `col` of row `r` (its box is there only while the cell is edited). */
async function slabCell(app: App, r: number, col: string, box: string): Promise<void> {
  if (await vis(app, box)) return;
  const cell = `xpath=(//div[@row-index="${r}"]//div[@col-id="${col}"])[last()]`;
  await app.click(cell, { note: `Cell ${col} of row ${r + 1}` });
  await app.sleep(1);
  if (!(await vis(app, box))) { await app.dblclick(cell, { note: `Edit ${col} of row ${r + 1}` }); await app.sleep(1); }
}

/** Slab select `col` of row `r`: the option matching `re` (exact text when a string), Enter. */
async function slabSelect(app: App, r: number, col: string, value: string | RegExp): Promise<void> {
  const box = `#drp-${col}-${r}`;
  await slabCell(app, r, col, box);
  if (typeof value === 'string') await app.select(box, value, { note: `${col} = ${value}` });
  else await selectLike(app, box, value, col);
  await app.press('Enter', { target: box });
  await app.sleep(1);
}

/** Slab number `col` of row `r`: typed (an empty string clears it), Enter. */
async function slabNumber(app: App, r: number, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-${r}`;
  await slabCell(app, r, col, box);
  await app.press('Control+a', { target: box });
  await app.fill(box, value, { insideModal: true, note: `${col} = ${value === '' ? '(empty)' : value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1);
}

/** The item window that opens for the next line (TC_SALE_039): closed, never the scheme window itself. */
async function closeNextItemWindow(app: App): Promise<void> {
  await app.click('xpath=//ngb-modal-window[contains(.,"Scheme Item-Wise") or contains(.,"Total no of items")]//button[normalize-space()="Close" or normalize-space()="Esc Close"]', { optional: true, insideModal: true, note: 'Close the item window of the next line (when it opened)' });
  await app.sleep(1);
}

/** F10 on the open Create Scheme form; returns what the app said. */
async function saveSchemeForm(app: App, since?: number): Promise<string> {
  const t0 = since ?? await clock(app);
  await closeNextItemWindow(app);
  await app.press('F10', { note: 'F10: save the scheme' });
  await app.sleep(2.5);
  return shown(app, t0);
}

/** 'Esc Close' of the create form without saving (TC_GRBI_295), back on the list. */
async function closeSchemeForm(app: App): Promise<void> {
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { insideModal: true, note: 'Esc Close (no save)' });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(2);
}

/** Clean-up: delete the scheme of this run (nothing when it was never saved). */
async function deleteScheme(app: App, name: string): Promise<void> {
  await openSchemes(app);
  await findScheme(app, name);
  if (!(await schemeRows(app, name))) {
    await os.home(app);
    return;
  }
  await app.click(`${LIST_ROW(name)}//button[contains(@class,"del")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

// ---------------------------------------------------------------- end of the local steps

test('Create a Buy X Get Y Free scheme by company',
  { tag: ['@TC_CMAS_167', '@p2', '@masters', '@schemes'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_167', createsData: true });
  const sch = os.freshName('QA_BXGY_167');
  const agency = os.freshName('QA_Agency_167');
  const itemX = os.freshName('QA_Item_X_167');
  const itemY = os.freshName('QA_Item_Y_167');
  const PARTY = 'QA_Party_Debtor';
  let billNo = '';
  let unblock: () => Promise<void> = async () => undefined;
  /** Is there a free line of `itemY` (qty 1, amount 0)? */
  const freeLine = async (): Promise<boolean> => {
    const names = await lineItems(app);
    if (!names.some((n) => n.includes(itemY))) return false;
    const l = await lineOf(app, itemY);
    return (l.qty === 1 || l.free === 1) && l.amount === 0;
  };
  try {
    await test.step('1. Open Master > Sales Promotions (Sales Promotion list opens)', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Sales Promotions = Yes');   // the sheet's precondition (put back by the fixture)
      await app.ensureSetting('Stock Negative Allowed = Yes', { optionalEnv: true });   // the new items have no stock
      await createAgency(app, agency);
      await createItem(app, { name: itemX, mrp: 150, rate: 100, agency });
      await createItem(app, { name: itemY, mrp: 80, rate: 50, agency });
      await openSchemes(app);
    });

    await test.step('2. Press F2 (or click Create)', async () => {
      await app.press('F2', { note: 'Create (F2)' });
      await app.waitText('Create Scheme');
      await app.sleep(2);
    });

    await test.step('3. In Scheme Name type QA_BXGY', async () => {
      await app.fill('#txtSchemeName', sch, { note: `Scheme Name ${sch}` });
    });

    await test.step("4. In Scheme Type pick 'Buy X Get Y Free'", async () => {
      await app.select('#ddlSchemeType', 'Buy X Get Y Free', { note: 'Scheme Type: Buy X Get Y Free' });
      await app.sleep(1.5);
    });

    await test.step("5. In Selection Criteria pick 'Company'", async () => {
      await app.select('#ddlSelectionCriteria', 'Company', { note: 'Selection Criteria: Company' });
      await app.assertValue('#ddlSelectionCriteria', 'Company');
    });

    await test.step('6. Set the applicability date range to include today; leave the time as the full day', async () => {
      await applicability(app, 0);
    });

    await test.step("7. Click 'Go To Grid' (or press F10)", async () => {
      await openGrid(app);
    });

    await test.step('8. In the grid pick company QA_Agency_1, Buy Qty 2, free item QA_Item_GST5, Free Qty 1', async () => {
      await tickItems(app, [agency]);
      await closeNextItemWindow(app);
      await app.assertVisible(`xpath=//div[@row-index="0"][not(ancestor::ngb-modal-window)][contains(.,${xq(agency)})]`, { note: `Row 1 is ${agency}` });
      const buy = await colOf(app, /^(Buy|From)\s*Qty/i, 'fromquantity');
      await slabNumber(app, 0, buy, 2);
      const freeItem = await colOf(app, /^Free\s*Item/i, 'freeitem');
      await app.click(`xpath=(//div[@row-index="0"][not(ancestor::ngb-modal-window)]//div[@col-id="${freeItem}"])[last()]`, { note: 'Free item cell' });
      await app.press('Enter', { optional: true, unlessText: 'Select Item', note: 'Open the item list' });
      await app.sleep(2);
      await pickInWindow(app, itemY);
      const freeQty = await colOf(app, /^Free\s*Qty/i, 'freequantity');
      await slabNumber(app, 0, freeQty, 1);
      await slabRows(app);
    });

    await test.step('9. Press F10 to save; note the message', async () => {
      const said = await saveSchemeForm(app);
      guard(app);
      expect(said, 'Scheme saves with a success message').toMatch(/success/i);
      await app.waitText('Scheme Management');
      await findScheme(app, sch);
      await app.assertVisible(`${LIST_ROW(sch)}[contains(.,"Active")]`, { note: 'listed in Sales Promotions with status Active' });
      await os.home(app);
    });

    await test.step('10. Open Sale > Bill and pick party QA_Party_Debtor', async () => {
      await newBill(app, PARTY);
    });

    await test.step('11. Add QA_Item_GST12 qty 2 and press Enter', async () => {
      await itemLine(app, 0, itemX, 2);
      await settleLines(app);
    });

    await test.step("12. If the free row is not added automatically click 'Load Scheme' and apply QA_BXGY", async () => {
      if (!(await freeLine())) {
        await loadScheme(app);
        const st = await schemeState(app, sch);
        guard(app);
        expect(st.tick, 'Load Scheme offers QA_BXGY with the green Apply tick').toBe(true);
        const t0 = await clock(app);
        await app.click(TICK(sch), { insideModal: true, note: `Apply ${sch}` });
        const said = await shown(app, t0);
        expect(said, "Load Scheme says 'Scheme Free Item Applied!'").toMatch(/Scheme Free Item Applied/i);
        await app.press('Escape', { optional: true, ifText: 'Applicable Scheme', note: 'Close Applicable Scheme' });
        await app.sleep(1.5);
      }
      guard(app);
      expect(await freeLine(), 'a free row of QA_Item_GST5, qty 1, amount 0 is in the bill').toBe(true);
    });

    await test.step('13. Press End / F10 to save the bill', async () => {
      unblock = await blockMessages(app);
      const r = await saveBill(app);
      billNo = r.no;
      guard(app);
      expect(r.said, 'the bill is saved').toMatch(/Saved Successfully/i);
    });

    await test.step('13a. Control (expected): with only qty 1 of QA_Item_GST12 no free row is added', async () => {
      await newBill(app, PARTY);
      await itemLine(app, 0, itemX, 1);
      await settleLines(app);
      guard(app);
      expect((await lineItems(app)).some((n) => n.includes(itemY)), 'qty 1: no free row of QA_Item_GST5').toBe(false);
      await loadScheme(app);
      const st = await schemeState(app, sch);
      guard(app);
      expect(st.tick, 'qty 1: Load Scheme does not offer QA_BXGY to apply').toBe(false);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (billNo) await os.deleteBill(app, billNo);
      await deleteScheme(app, sch);
    });
    await unblock();
  }
});
