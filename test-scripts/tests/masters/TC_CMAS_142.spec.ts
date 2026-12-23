// TC_CMAS_142: Minimum Margin Required in Party wise Special Rate = Yes warns when the rate breaks the margin   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item QA_Item_MM_142_<time> (Purchase Rate 100, Minimum Margin 10 %, M.R.P 150,
//   Sale Rate 120) and a NEW debtor QA_Party_MM_142_<time> (the sheet's QA_Party_Debtor: its special rates change), made
//   in Select Party of a sale bill that is left unsaved (lib/outstandingSteps.createParty, live 11-Dec-2026).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet: "QA Billing General (any trade works)").
//   'Minimum Margin Required in Party wise Special Rate?' (QA baseline No) is set Yes, then No, and put back by the fixture.
//   QUESTION: the behaviour with Yes and its message are undocumented (sheet: UNVERIFIED); 'refused or warned' is checked
//   as: a message about the margin, or the rate 105 not kept. QUESTION: the item master's Minimum Margin control (Advance
//   Info > Other Info) was never recorded; the KB lists it among selects - the script types 10 in the box after its label.
// Destructive: creates an item, a party and their special rate in the QA company (they stay: the sheet has no delete step).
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

// ---- Master > Rate Master > Party Wise Special Rate: the party list; Enter on a party opens the modal 'Party Wise
// Special Rate' with the item grid, rows saved one by one (backend/knowledge/accounts.yaml LedgerSpecialRateComponent;
// menu path as the old TC_CMAS_141 script). TODO live: the window's search box and rate column were never recorded.
const SR_LIST_SEARCH = 'xpath=(//input[not(@id="controlRoomSearchField")][@id="SearchBox" or @id="searchItems" or starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const SR_WINDOW = 'xpath=//ngb-modal-window[contains(.,"Party Wise Special Rate")]';

async function openSpecialRate(app: App): Promise<void> {
  await menu(app, 'Special Rate', ['Rate Master', 'Party Wise Special Rate']);
  await app.waitText('Party Wise Special Rate');
  await app.sleep(2);
}

/** In the party list: search `party`, click its row, Enter: the special-rate window of the party is open. */
async function specialRateOf(app: App, party: string): Promise<void> {
  await app.fill(SR_LIST_SEARCH, party, { note: `Search ${party}` });
  await app.sleep(2.5);
  await app.click(`xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(party)}]]`, { note: `Party ${party}` });
  await app.press('Enter', { note: 'Open the special-rate window' });
  await app.sleep(3);
  await app.assertVisible(SR_WINDOW, { note: `The 'Party Wise Special Rate' window of ${party} is open` });
}

/** The special Rate cell of `item` in the open special-rate window (the item searched first). */
async function rateCell(app: App, item: string): Promise<string> {
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="searchItems" or @id="SearchBox" or contains(@placeholder,"Search")]', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2.5);
  const col = await colOf(app, /^(Special\s*)?Rate$/i, 'rate', true);
  return `xpath=(//ngb-modal-window//div[@role="row"][.//div[normalize-space()=${xq(item)}]]//div[@col-id="${col}"])[last()]`;
}

// ---------------------------------------------------------------- end of the local steps

/** TODO live: Advance Info > Other Info > Minimum Margin of the item form. */
async function minimumMargin(app: App, pct: number): Promise<void> {
  const box = 'xpath=(//*[normalize-space(text())="Minimum Margin" or normalize-space(text())="Minimum Margin %" or normalize-space(text())="Min. Margin"]/following::input[1])[1]';
  await app.click(box, { note: 'Minimum Margin' });
  await app.press('Control+a', { target: box });
  await app.fill(box, pct, { note: `Minimum Margin ${pct} %` });
}

test('Minimum Margin Required in Party wise Special Rate = Yes warns when the rate breaks the margin',
  { tag: ['@TC_CMAS_142', '@p2', '@masters', '@special-rate'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_142', createsData: true });
  const SETTING = 'Minimum Margin Required in Party wise Special Rate?';
  const item = os.freshName('QA_Item_MM_142');
  const party = os.freshName('QA_Party_MM_142');
  const RATE = 105;                    // below 110 = purchase rate 100 + 10 % minimum margin
  const MARGIN = /margin|less than|below|not allowed|minimum/i;
  let cell = '';
  let t0 = 0;

  await test.step('1. Open Master > Rate Master > Party wise Special Rate', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting(`${SETTING} = Yes`);   // the sheet's precondition (put back by the fixture)
    await createItem(app, { name: item, mrp: 150, prate: 100, rate: 120, more: async (a) => { await advanceInfo(a); await minimumMargin(a, 10); } });
    await os.newSaleBill(app);
    await os.createParty(app, party);           // TEST DATA: new debtor; the bill is left unsaved
    await os.home(app);
    await openSpecialRate(app);
  });

  await test.step('2. Select QA_Party_Debtor', async () => {
    await specialRateOf(app, party);
  });

  await test.step('3. Find the QA item and type Rate 105, press Enter', async () => {
    cell = await rateCell(app, item);
    t0 = await clock(app);
    await editCell(app, cell, RATE, 'Special rate');
  });

  await test.step('4. Read any message', async () => {
    const said = await shown(app, t0);
    const kept = os.num(await cellText(app, cell));
    guard(app);
    expect(MARGIN.test(said) || kept !== RATE, 'With Yes: rate 105 (below 110 = purchase + 10%) is refused or warned').toBe(true);
    await escClose(app);
  });

  await test.step('5. Set the setting to No and repeat with Rate 105', async () => {
    await app.setSetting(`${SETTING} = No`);
    await openSpecialRate(app);
    await specialRateOf(app, party);
    cell = await rateCell(app, item);
    t0 = await clock(app);
    await editCell(app, cell, RATE, 'Special rate');
    const said = await shown(app, t0);
    guard(app);
    expect(said, 'With No: no margin warning').not.toMatch(MARGIN);
    await escClose(app);
    // accepted = kept: open the party again and read the rate
    await openSpecialRate(app);
    await specialRateOf(app, party);
    cell = await rateCell(app, item);
    const kept = os.num(await cellText(app, cell));
    guard(app);
    expect(kept, 'With No: rate 105 is accepted (kept after reopening)').toBe(RATE);
    await escClose(app);
    await os.home(app);
  });
});
