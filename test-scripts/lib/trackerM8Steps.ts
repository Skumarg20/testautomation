/**
 * Steps of tracker agent M8 (30-Dec-2026): Priyanka Dixit's tracker cases TC_MSTR_100, TC_MSTR_034, TC_MSTR_038,
 * TC_MSTR_043, TC_CHEM_142 (SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team').
 *
 * Item master selectors and keys are the ones of the specs that passed live (masters/TC_MSTR_002, TC_MSTR_005,
 * TC_MSTR_012, TC_CMAS_063, the local helpers of TC_MSTR_023): Create Item #txtProduct / #txtPacking, Unit / HSN/SAC /
 * Tax Category typed and picked from the suggestion list (never Esc: it closes the whole form), Company through
 * 'Select Agency', F10, the opening question, Item List row Delete (#Griddeletetbtn...) + #btnYes.
 */
import { expect } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';
import { getToasts } from './safety';

export const SEARCH = 'input[placeholder="Search here.."]';
const pad = (n: number) => String(n).padStart(2, '0');

/** ddHHmmss of now: the per-run part of the test names (QA-<stamp>-Item ...). */
export function stamp(): string {
  const d = new Date();
  return `${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/** XPath string literal of any text. */
export const xq = (s: string): string => (!s.includes('"') ? `"${s}"` : !s.includes("'") ? `'${s}'`
  : `concat(${s.split('"').map((p) => `"${p}"`).join(`,'"',`)})`);
export const itemRowX = (name: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()=${xq(name)}]]`;

// ------------------------------------------------------------------------------------------------ messages

/** Number of toasts the page recorded so far; toastsSince gives the texts of the later ones. */
export async function toastMark(app: App): Promise<number> {
  return (await getToasts(app.page)).length;
}
export async function toastsSince(app: App, mark: number): Promise<string> {
  return (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ');
}
/** Text of the open windows (alerts / confirmations). */
export async function windowsText(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ')).join(' | ')).catch(() => '');
}
/** Red field messages shown on the open form (invalid-feedback / error texts). */
export async function fieldErrors(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('.invalid-feedback, .text-danger, .errorMsg, .error-msg, .error, small.text-danger')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ')).catch(() => '');
}
/** Is `text` visible anywhere now (case-insensitive)? */
export async function visibleText(app: App, text: string): Promise<boolean> {
  return app.page.getByText(text, { exact: false }).filter({ visible: true }).count().then((n) => n > 0, () => false);
}
/** Wait up to `ms` for `text` to show; true when seen. */
export async function seenWithin(app: App, text: string, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 300) {
    if (await visibleText(app, text)) return true;
    await app.page.waitForTimeout(300);
  }
  return visibleText(app, text);
}

// ------------------------------------------------------------------------------------------------ item master

/** Master > Inventory Master > Item (Alt+I): the 'Item List'; `search` is typed in its Search box. */
export async function itemList(app: App, search = ''): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  // live 29-Dec-2026 (TC_CMAS_152): Alt+I right after Alt+H was sometimes not taken; the list's own box is #searchItems
  if (!app.failed && !(await app.page.locator('input#searchItems:visible').count().catch(() => 0))) {
    await os.home(app);
    await app.sleep(1);
    await app.press('Alt+i', { note: 'Item List (Alt+I) again: the list was not open' });
    await app.sleep(3);
  }
  if (search) {
    await app.fill(SEARCH, search, { note: `Search ${search}` });
    await app.sleep(3);
  }
}

/** Rows of the open Item List whose Product is exactly `name`. */
export async function rowCount(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${itemRowX(name)}`).count().catch(() => 0);
}

/** Texts of the column headed `header` (regex source) in the rows whose Product is `name`. */
export async function listCells(app: App, name: string, header: string): Promise<string[]> {
  return app.page.evaluate(([n, h]) => {
    const re = new RegExp(h, 'i');
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    if (!head) return [];
    const id = head.getAttribute('col-id');
    const idx = [...document.querySelectorAll('[role=row][row-index] [col-id="Product"]')]
      .filter((c) => ((c as HTMLElement).innerText || '').trim() === n.trim())
      .map((c) => c.closest('[role=row]')?.getAttribute('row-index'));
    return [...new Set(idx)].map((i) => {
      const c = [...document.querySelectorAll(`[role=row][row-index="${i}"] [col-id="${id}"]`)].pop() as HTMLElement | undefined;
      return c ? (c.innerText || '').trim() : '';
    });
  }, [name, header] as [string, string]).catch(() => [] as string[]);
}

/** F2 / Create on the Item List: the 'Create Item' window. */
export async function createForm(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** Type `typed` in a lookup box and take the suggestion `option` (never Esc). */
export async function pick(app: App, box: string, typed: string, option: string): Promise<void> {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()=${xq(option)}]`, { note: `Pick ${option}` });
  await app.sleep(1);
}

/** Company box: type the name; in 'Select Agency' click its row. */
export async function company(app: App, name = 'Others'): Promise<void> {
  await app.click('#txtcompName');
  await app.fill('#txtcompName', name, { note: `Company ${name}` });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()=${xq(name)}]`, { insideModal: true, note: `Row ${name}` });
  await app.sleep(2);
  // live 30-Dec-2026 (TC_MSTR_043, run M8_4): for a new item company the row click only highlighted it and the window
  // stayed open (#txtcompName empty) -> Enter takes the highlighted row
  const win = app.page.locator(`xpath=//ngb-modal-window[.//div[@role="gridcell"][normalize-space()=${xq(name)}]]`).filter({ visible: true });
  if (!app.failed && (await win.count().catch(() => 0))) {
    await app.press('Enter', { note: `Take ${name} (Enter)` });
    await app.sleep(2);
  }
  await app.assertValue('#txtcompName', name);
}

/** Product, then the mandatory masters: Unit PCS, HSN/SAC 12345678, GST Sale - 12%, Company (Others). */
export async function mandatory(app: App, product: string, agency = 'Others'): Promise<void> {
  await app.fill('#txtProduct', product, { note: `Product ${product}` });
  await pick(app, '#unit', 'PCS', 'PCS');
  await app.assertValue('#unit', 'PCS');
  await pick(app, '#hsn', '12345678', '12345678');
  const v = await app.readValue('#hsn', 'hsn');
  if (!app.failed) expect(v, 'HSN/SAC is 12345678').toMatch(/^12345678\b/);
  await pick(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  await company(app, agency);
}

/** F10 Save -> toast 'Record saved successfully' and the alert 'Do you want to add item Opening' -> No. */
export async function saveNoOpening(app: App): Promise<void> {
  const mark = await toastMark(app);
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Do you want to add item Opening');
  // live 30-Dec-2026 (run M8_4): the opening question came 0.6 s after F10 and the toast a moment later, so a check on
  // the screen right then missed it; the toasts recorded since F10 are read for up to 6 s
  let said = '';
  for (let t = 0; t < 12 && !app.failed && !/saved successfully/i.test(said); t++) {
    said = await toastsSince(app, mark);
    if (!/saved successfully/i.test(said)) await app.page.waitForTimeout(500);
  }
  if (!app.failed && !/saved successfully/i.test(said)) await app.assertText('Record saved successfully');
  else await app.note(`Saved: ${said}`);
  await app.click('#btnNo', { insideModal: true, note: 'Opening: No' });
  await app.sleep(2);
}

/** Item List -> new item `name` (mandatory fields, optional packing) -> F10 -> opening No. */
export async function createItem(app: App, name: string, opts: { packing?: string; agency?: string } = {}): Promise<void> {
  await itemList(app);
  await createForm(app);
  await mandatory(app, name, opts.agency ?? 'Others');
  if (opts.packing) await setPacking(app, opts.packing, name);
  await saveNoOpening(app);
  await os.home(app);
}

/**
 * Packing box = `value`, typed like a user: click the box, wait, and type only when the cursor really is in it; then
 * check that the Product box still holds `product`.
 * live 30-Dec-2026 (TC_MSTR_100, runs M8_2 / M8_3): after the duplicate-name check of the Product box the cursor
 * jumped back to Product, so a plain fill of #txtPacking typed '10s' at the end of the product name and the app saved
 * 'QA-...-Item10s' (a new name) instead of the duplicate under test.
 */
export async function setPacking(app: App, value: string, product: string): Promise<void> {
  if (app.failed) return;
  const page = app.page;
  let bounced = 0;
  let active = '';
  for (let i = 0; i < 4; i++) {
    await page.locator('#txtPacking').first().click().catch(() => undefined);
    await page.waitForTimeout(1500);
    active = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || '').catch(() => '');
    if (active === 'txtPacking') break;
    bounced++;
  }
  let viaTab = '';
  if (active !== 'txtPacking') {
    // the cursor is trapped for a mouse user (asserted below, soft so the rest of the case is still checked); a
    // keyboard user goes on with Tab from Product: record where Tab lands
    expect.soft(active, `the cursor stays in Packing when Packing is clicked (it jumped back to ${active || '?'} ${bounced} time(s))`).toBe('txtPacking');
    await page.locator('#txtProduct').first().focus().catch(() => undefined);
    await page.keyboard.press('Tab');
    await page.waitForTimeout(1500);
    const now = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || '').catch(() => '');
    viaTab = `; Tab from Product lands in ${now || '?'}`;
    active = now;
  }
  if (active === 'txtPacking') {
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Backspace');
    await page.keyboard.type(value, { delay: 40 });
    await page.waitForTimeout(1200);
  }
  const prod = (await page.locator('#txtProduct').first().inputValue().catch(() => '')).trim();
  const pack = (await page.locator('#txtPacking').first().inputValue().catch(() => '')).trim();
  await app.note(`Packing ${value}: cursor ${active === 'txtPacking' ? 'in Packing' : `NOT in Packing (${active})`}${bounced ? ` after ${bounced} click(s) where it jumped back to Product` : ''}${viaTab}; Product box '${prod}', Packing box '${pack}'`);
  // live M8_5: after the toast 'Packing Is Required For Duplicate Product Names' 4 clicks on Packing (1.5 s apart) all
  // put the cursor back in Product (soft assert above); without Packing the case cannot go on
  expect(active, `the cursor reaches Packing (click: jumped back ${bounced} time(s)${viaTab})`).toBe('txtPacking');
  expect(prod, 'the Product box still holds the product name (packing not typed into it)').toBe(product);
  expect(pack, `the Packing box holds ${value}`).toBe(value);
}

/** Clean-up: every Item List row whose Product starts with `prefix` (names made by this run) is deleted. */
export async function removeByPrefix(app: App, prefix: string): Promise<void> {
  await itemList(app, prefix);
  const names = await app.page.evaluate((p) => [...new Set([...document.querySelectorAll('[role=row][row-index] [col-id="Product"]')]
    .map((c) => ((c as HTMLElement).innerText || '').trim()).filter((t) => t.startsWith(p)))], prefix).catch(() => [] as string[]);
  await app.note(`Rows starting with ${prefix}: ${JSON.stringify(names)}`);
  for (const n of names) await removeItem(app, n);
}

/** Item List -> search `name` -> click its row -> F3: 'Modify Item'. */
export async function openModify(app: App, name: string): Promise<void> {
  await itemList(app, name);
  await app.click(`xpath=${itemRowX(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.sleep(1);
  await app.press('F3', { note: 'F3 Edit' });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

/** In the open Item List: select the row of `name`, its Delete button, confirmation -> Yes. Returns the toasts. */
export async function deleteRow(app: App, name: string): Promise<string> {
  const mark = await toastMark(app);
  await app.click(`xpath=${itemRowX(name)}//div[@col-id="Product"]`, { note: `Select ${name}` });
  await app.sleep(1);
  await app.click(`xpath=(${itemRowX(name)}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { note: 'Delete' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[@id="btnYes"]', { insideModal: true, optional: true, note: 'Yes (when asked)' });
  await app.sleep(3);
  return toastsSince(app, mark);
}

/** Clean-up: delete every listed row of `name` made by this run (an item with stock or bills stays: the app refuses). */
export async function removeItem(app: App, name: string): Promise<string> {
  // live 30-Dec-2026 (TC_MSTR_100 run M8_2): right after a delete the grid reloads and counted 0 rows while a second
  // row of the name was still there -> the list is opened and searched again before every count
  let said = '';
  for (let i = 0; i < 5; i++) {
    await itemList(app, name);
    if (!(await rowCount(app, name))) break;
    said += (await deleteRow(app, name)) + ' ';
    await app.sleep(2);
  }
  await itemList(app, name);
  const left = await rowCount(app, name);
  await app.note(`Clean-up of ${name}: ${said.trim() || '(no message)'}; rows left ${left}`);
  return said;
}

// ------------------------------------------------------------------------------------------------ Visibility (TC_MSTR_034)

/**
 * Selector of the item form's Visibility box: the <select> whose options include 'Hide' (and Show / Visible), the
 * one labelled 'Visibility' first. null when none is drawn.
 */
export async function visibilityBox(app: App): Promise<string | null> {
  return app.page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const sels = [...document.querySelectorAll('select')].filter(vis).filter((s) => [...(s as HTMLSelectElement).options].some((o) => /^\s*hide\s*$/i.test(o.text)));
    const label = (s: Element) => {
      const id = s.id;
      const l = id ? document.querySelector(`label[for="${id}"]`) : null;
      const near = (s.closest('.form-group, [class*="col-"], .row') as HTMLElement | null)?.innerText || '';
      return `${l ? (l as HTMLElement).innerText : ''} ${near}`;
    };
    sels.sort((a, b) => Number(/visib/i.test(label(b))) - Number(/visib/i.test(label(a))));
    const s = sels[0];
    if (!s) return null;
    if (s.id) return `#${s.id}`;
    const fc = s.getAttribute('formcontrolname');
    return fc ? `select[formcontrolname="${fc}"]` : null;
  }).catch(() => null);
}

/** The Visibility box, opening the form's advance / other info part first when the box is not drawn yet. */
export async function findVisibility(app: App): Promise<string | null> {
  let sel = await visibilityBox(app);
  if (sel || app.failed) return sel;
  // live probe 30-Dec-2026 (QA GST Billing General): the 'Visibility' label and its 'Hide' option are drawn but hidden
  // until the 'Advance Info' check box (#moreInfo, formcontrol advanceinfo) is ticked
  const adv = app.page.locator('input#moreInfo').first();
  if (await adv.count().catch(() => 0)) {
    if (!(await adv.isChecked().catch(() => false))) await app.click('#moreInfo', { note: 'Advance Info (tick)' });
    await app.sleep(2);
    sel = await visibilityBox(app);
    if (sel) return sel;
  }
  for (const text of ['Advance Info', 'Advance', 'Other Info', 'More Info']) {
    const hit = app.page.locator(`xpath=//*[self::label or self::span or self::a or self::button or self::div][normalize-space()=${xq(text)}]`).filter({ visible: true }).first();
    if (await hit.count().catch(() => 0)) {
      await hit.click().catch(() => undefined);
      await app.note(`Opened '${text}' of the item form`);
      await app.sleep(2);
      sel = await visibilityBox(app);
      if (sel) return sel;
    }
  }
  return null;
}

/** Selected option text of a <select>. */
export async function selectedText(app: App, sel: string): Promise<string> {
  return app.page.locator(sel).first().evaluate((s) => {
    const x = s as HTMLSelectElement;
    return (x.options[x.selectedIndex]?.text || '').trim();
  }).catch(() => '');
}

/** In the open sale bill: Space on line 1 opens 'Select Item'; search `name`; rows whose cell is exactly `name`. */
export async function saleItemListed(app: App, name: string): Promise<{ rows: number; total: string }> {
  if (!(await app.page.locator('xpath=//ngb-modal-window[.//input[@id="searchItems"]]').filter({ visible: true }).count().catch(() => 0))) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, note: 'Line 1: Product cell' });
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
    await app.waitText('Select Item');
    await app.sleep(1.5);
  }
  await app.fill('input#searchItems', name, { insideModal: true, note: `Search ${name} in Select Item` });
  await app.sleep(3.5);
  const rows = await app.page.locator(`xpath=//ngb-modal-window//div[@role="row"][.//div[@role="gridcell"][normalize-space()=${xq(name)}]]`).count().catch(() => 0);
  const total = ((await app.page.locator('xpath=//ngb-modal-window//*[contains(normalize-space(),"Total no of items")]').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  return { rows, total };
}

/** Records `METHOD path body -> status` of every request matching `re` from now on (evidence for the run log). */
export function watchApi(app: App, re: RegExp): string[] {
  const seen: string[] = [];
  app.page.on('response', async (r) => {
    const req = r.request();
    if (!re.test(req.url())) return;
    const raw = req.postData() || '';
    let body = raw.replace(/\s+/g, ' ').slice(0, 200);
    try {
      // item/Save: the keys that tell a new item from an update of an existing one
      const j0 = JSON.parse(raw) as Record<string, unknown>;
      const m = (j0.ItemMaster ?? j0.itemMaster ?? j0.Item ?? j0.item ?? j0) as Record<string, unknown>;
      const pick = ['linkid', 'LinkId', 'Product', 'packing', 'ActionType', 'actionType', 'guid'].filter((k) => k in m).map((k) => `${k}=${JSON.stringify(m[k])}`);
      if (pick.length) body = `{${pick.join(', ')}}`;
    } catch { /* not JSON */ }
    const q = new URL(req.url()).search.slice(0, 200);
    const j = await r.json().catch(() => null) as { status?: { status?: string; data?: unknown } } | null;
    seen.push(`${req.method()} ${new URL(req.url()).pathname.split('/').slice(-2).join('/')}${q} ${body} -> status ${j?.status?.status ?? r.status()}`);
  });
  return seen;
}

/** The item form's own settings panel (selected values): duplicates allowed, item code, packing (probe 30-Dec-2026). */
export async function itemFormSettings(app: App): Promise<Record<string, string>> {
  return app.page.evaluate(() => {
    const out: Record<string, string> = {};
    for (const id of ['itemDuplicateAllowed', 'txtItemCodeRequired', 'packing']) {
      const s = document.querySelector(`select#${id}`) as HTMLSelectElement | null;
      if (s) out[id] = `${s.value}=${(s.options[s.selectedIndex]?.text || '').trim()}`;
    }
    return out;
  }).catch(() => ({}));
}

// ------------------------------------------------------------------------------------------------ Non Working Data (TC_MSTR_038 / 043)
// Screen (code KB): NonWorkingDataComponent (src/app/Component/MultiDeletion/NonWorkingData.component.ts), title 'Delete
// Non Working Data', form field DeleteType, a search box (externalFilterChanged), Load lists unused records
// (POST item/Allunuseditem), Delete sends the grid's SELECTED nodes (gridOption.api.getSelectedNodes()) as
// { delType, linkids } to item/Removeunuseditem after the confirmation AlertMsg.deleteConfirmation. The server does
// NOT check again that the records are unused (multi-editing-rearrange-nonworking.md, section 8): so the scripts must
// make sure only their own rows are selected.

export interface UnusedRow { linkid: number; name: string; packing: string; keys: string[] }

/** Records the rows of every item/Allunuseditem answer from now on; `last()` gives the latest list. */
export function watchUnused(app: App): { last: () => UnusedRow[] | null; count: () => number } {
  const lists: UnusedRow[][] = [];
  app.page.on('response', async (r) => {
    if (!/Allunuseditem/i.test(r.url())) return;
    const j = await r.json().catch(() => null) as Record<string, unknown> | null;
    if (!j) return;
    const arr = (Array.isArray(j) ? j : (j.Data ?? j.data ?? j.result ?? [])) as unknown;
    if (!Array.isArray(arr)) return;
    lists.push(arr.map((o) => {
      const x = (o ?? {}) as Record<string, unknown>;
      const linkid = Number(x.linkid ?? x.LinkId ?? x.linkId ?? x.LINKID ?? 0);
      const nameKey = ['name', 'Name', 'Product', 'product', 'itemname', 'ItemName', 'compname', 'CompName', 'companyname', 'saltname'].find((k) => typeof x[k] === 'string');
      const name = nameKey ? String(x[nameKey]) : Object.values(x).filter((v) => typeof v === 'string').join(' ');
      return { linkid, name: name.trim(), packing: String(x.packing ?? x.Packing ?? '').trim(), keys: Object.keys(x) };
    }));
  });
  return { last: () => (lists.length ? lists[lists.length - 1] : null), count: () => lists.length };
}

export interface DeleteGuard { seen: boolean; allowed: boolean; ids: number[]; body: string; posts: string[] }

/**
 * Network guard for item/Removeunuseditem: the request goes out only when its linkids are EXACTLY `allowed` (the
 * script's own records); anything else is aborted in the browser, so a wrong selection can never delete other data.
 */
export async function guardRemove(app: App, allowed: number[], exactly?: number): Promise<{ state: DeleteGuard; off: () => Promise<void> }> {
  const want = new Set(allowed.filter((n) => n > 0));
  const need = exactly ?? want.size;
  const state: DeleteGuard = { seen: false, allowed: false, ids: [], body: '', posts: [] };
  const handler = async (route: import('@playwright/test').Route) => {
    const req = route.request();
    const body = req.postData() || '';
    const fromUrl = new URL(req.url()).searchParams.get('linkids') || '';
    let fromBody = '';
    try { const j = JSON.parse(body); fromBody = String(j.linkids ?? j.Linkids ?? j.linkIds ?? ''); } catch { fromBody = (body.match(/linkids=([^&]*)/i)?.[1] ?? ''); }
    const ids = decodeURIComponent(fromBody || fromUrl).split(',').map((s) => Number(s.trim())).filter((n) => n > 0);
    state.seen = true;
    state.ids = ids;
    state.body = `${req.method()} ${req.url().split('?')[0]} ${body.slice(0, 300)}`;
    state.allowed = want.size > 0 && ids.length === need && new Set(ids).size === ids.length && ids.every((n) => want.has(n));
    if (state.allowed) await route.continue();
    else await route.abort('blockedbyclient');
  };
  // live M8_10 (TC_MSTR_043): a page route never saw the delete although the rows were deleted -> the guard is a CONTEXT
  // route (it also sees requests a service worker sends, Chromium), on both spellings of the path
  const ctx = app.page.context();
  const re = /Removeunuseditem/i;
  // every write request while the guard is on is listed (evidence of what Delete really sent)
  const seenReq = (r: import('@playwright/test').Request) => {
    if (r.method() !== 'GET' && !/\.(js|css|png|svg|woff2?)(\?|$)/i.test(r.url())) state.posts.push(`${r.method()} ${r.url().split('?')[0].replace(/^https?:\/\/[^/]+/, '')}`);
  };
  ctx.on('request', seenReq);
  await ctx.route(re, handler);
  return { state, off: async () => { ctx.off('request', seenReq); await ctx.unroute(re, handler).catch(() => undefined); } };
}

/** After Delete + Yes: wait (up to `ms`) until the guard has seen the delete request, then a little longer. */
export async function waitGuard(app: App, state: DeleteGuard, ms = 15000): Promise<void> {
  const end = Date.now() + ms;
  while (!state.seen && Date.now() < end) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(2000);
}

/** Open Non Working Data from the side-menu search (code KB: menu Data Management > Non Working Data). */
export async function nonWorkingData(app: App): Promise<void> {
  // live probe 30-Dec-2026: the menu search lists 'Data Management / Non Working Data' (route /setup/non-working-data)
  await menu(app, 'Non Working', 'Non Working Data');
  await app.waitText('Delete');
  for (let t = 0; t < 10 && !(await app.page.locator('#DeleteType').count().catch(() => 0)); t++) await app.sleep(1);
  await app.sleep(1);
}

/**
 * Choose the Delete type (#DeleteType; live probe 30-Dec-2026 options: Non-working Item, Non-working Company,
 * Non-working Salt, Non-working HSN, Non-working Category, Duplicate Item, Non-working Patient / Doctor / Ledger / A/c Group).
 */
export async function deleteType(app: App, text: string): Promise<void> {
  await app.select('#DeleteType', text, { note: `Delete type: ${text}` });
  await app.sleep(2);
}

/** Load (the button 'Load'); waits for the list answer. */
export async function loadList(app: App, w: { count: () => number }): Promise<void> {
  const before = w.count();
  await app.click('#btn-Load', { note: 'Load (F10)' });
  for (let t = 0; t < 40 && w.count() === before; t++) await app.page.waitForTimeout(500);
  await app.sleep(2);
}

/** Type `text` in the screen's list search box (key by key: the box filters on input events). */
export async function filterList(app: App, text: string): Promise<boolean> {
  // live probe 30-Dec-2026: the list's box is #SearchBox 'Search here..' (externalFilterChanged)
  const box = app.page.locator('xpath=//input[not(ancestor::ngb-modal-window)][@id="SearchBox"]').filter({ visible: true }).first();
  if (!(await box.count().catch(() => 0))) return false;
  await box.click().catch(() => undefined);
  await box.fill('').catch(() => undefined);
  await box.pressSequentially(text, { delay: 40 }).catch(() => undefined);
  await app.note(`List search: ${text}`);
  await app.sleep(2.5);
  return true;
}

/** Visible grid rows (outside windows) as { index, text, selected }. */
export async function gridRows(app: App): Promise<{ idx: string; text: string; selected: boolean }[]> {
  return app.page.evaluate(() => {
    const out = new Map<string, { idx: string; text: string; selected: boolean }>();
    document.querySelectorAll('.ag-row[row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const idx = r.getAttribute('row-index') || '';
      const cur = out.get(idx) ?? { idx, text: '', selected: false };
      const t = ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) cur.text = cur.text ? `${cur.text} ${t}` : t;
      const cb = r.querySelector('input[type=checkbox]') as HTMLInputElement | null;
      cur.selected = cur.selected || r.classList.contains('ag-row-selected') || !!cb?.checked;
      out.set(idx, cur);
    });
    return [...out.values()].filter((r) => r.text);
  }).catch(() => []);
}

/**
 * Safety check before any tick (TC_MSTR_038 / 043 in a SHARED QA company): the latest Load answer and every row drawn
 * in the grid belong to the script (`own`), the grid draws all rows of the answer, and nothing is ticked yet.
 * live M8_3 30-Dec-2026: the screen's search box does not hide rows (it only marks the match), so only the company
 * filter can narrow the list. Returns '' when safe, else the reason.
 */
export async function onlyOwnRows(app: App, w: { last: () => UnusedRow[] | null }, own: (name: string) => boolean): Promise<string> {
  const answer = w.last() ?? [];
  const foreignAnswer = answer.filter((r) => !own(r.name));
  const rows = await gridRows(app);
  const foreignRows = rows.filter((r) => !answer.some((a) => own(a.name) && r.text.includes(a.name)));
  await app.note(`Safety: Load answer ${answer.length} row(s) (${foreignAnswer.length} not the script's); grid draws ${rows.length} (${rows.map((r) => r.text.slice(0, 50)).join(' / ')}); ticked ${rows.filter((r) => r.selected).length}`);
  if (!answer.length) return 'the Load answer is empty';
  if (foreignAnswer.length) return `the list cannot be narrowed to the script's own rows: it also holds ${foreignAnswer.length} other record(s) (e.g. ${foreignAnswer.slice(0, 3).map((r) => r.name).join(', ')})`;
  if (rows.length !== answer.length || foreignRows.length) return `the grid does not draw exactly the ${answer.length} own row(s) of the answer`;
  if (rows.some((r) => r.selected)) return 'a row is ticked before the script ticks its own';
  return '';
}

/** Tick the grid row whose cell is exactly `name` (and, when given, whose Packing cell is `packing`): its selection check box, else the row. */
export async function tickRow(app: App, name: string, packing = ''): Promise<boolean> {
  // live M8_9 (TC_MSTR_043): of two check-box clicks only the first stuck. ag-grid draws one row per container (check box
  // and name may sit in different containers), so the row is found by its row-index, ticked only while it is NOT
  // selected (a click on a ticked box would untick it) and read back after each click (up to 3 tries)
  const page = app.page;
  const pk = packing ? `[.//div[@col-id="packing"][normalize-space()=${xq(packing)}]]` : '';
  const idx = await page.locator(`xpath=(//div[contains(@class,"ag-row")][@row-index][not(ancestor::ngb-modal-window)][.//div[@role="gridcell"][normalize-space()=${xq(name)}]]${pk})[1]`)
    .getAttribute('row-index', { timeout: 5000 }).catch(() => null);
  if (idx === null) { await app.note(`Tick ${name}${packing ? ` / ${packing}` : ''}: row not found`); return false; }
  const at = `//div[contains(@class,"ag-row")][@row-index="${idx}"][not(ancestor::ngb-modal-window)]`;
  const selected = async () => page.locator(`xpath=${at}`).evaluateAll((els) => els.some((e) => e.classList.contains('ag-row-selected')
    || !!e.querySelector('input[type="checkbox"]:checked'))).catch(() => false);
  let tries = 0;
  while (tries < 3 && !(await selected())) {
    tries++;
    const cb = page.locator(`xpath=${at}//*[contains(@class,"ag-selection-checkbox") or contains(@class,"ag-checkbox-input-wrapper")]`).filter({ visible: true }).first();
    if (await cb.count().catch(() => 0)) await cb.click({ timeout: 3000 }).catch(() => undefined);
    else await page.locator(`xpath=${at}//div[@role="gridcell"][normalize-space()=${xq(name)}]`).first().click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(900);
  }
  const ok = await selected();
  await app.note(`Tick ${name}${packing ? ` / ${packing}` : ''} (row-index ${idx}): ${ok ? 'ticked' : 'NOT ticked'} after ${tries} click(s)`);
  return ok;
}

/** Agency (item company) `name` listed in Master > Inventory Master > Company (route /agency-master/list, search)? */
export async function agencyListed(app: App, name: string): Promise<boolean> {
  await os.home(app);
  await app.goto('/agency-master/list');
  await app.sleep(4);
  await app.fill('xpath=(//input[@id="SearchBox" or contains(@placeholder,"Search")])[1]', name, { optional: true, note: `Search agency ${name}` });
  await app.sleep(2.5);
  const n = await app.page.locator(`xpath=//div[@role="gridcell"][normalize-space()=${xq(name)}]`).count().catch(() => 0);
  await app.note(`Agency list: ${name} ${n ? 'listed' : 'not listed'}`);
  return n > 0;
}

/**
 * Non Working Data: the company (agency) filter next to the Delete type - live M8_3 screenshot 30-Dec-2026: a drop-down
 * showing '--All Company--' (code KB: onClickMultiSelection opens the agency list window, AgencySelectionComponent, whose
 * submit loads the list again). Picks only `agency`. Returns false (with what the screen showed) when it cannot.
 */
export async function agencyFilter(app: App, agency: string): Promise<boolean> {
  const page = app.page;
  const opener = page.locator('xpath=//*[not(ancestor::ngb-modal-window)][contains(normalize-space(),"All Company") or contains(normalize-space(),"All Agency")][not(.//*[contains(normalize-space(),"All Company") or contains(normalize-space(),"All Agency")])]').filter({ visible: true }).first();
  if (!(await opener.count().catch(() => 0))) { await app.note('No company filter (--All Company--) on the screen for this Delete type'); return false; }
  await opener.click().catch(() => undefined);
  await app.sleep(2);
  const win = page.locator('ngb-modal-window').filter({ visible: true }).last();
  // code (NonWorkingData.component.ts onKeyDownMultiSelect): Space on the box opens the 'Select Agency' window
  // (ItemCompanyMasterComponent); live M8_6 a click only focused the box (yellow) -> Space, then the arrow
  if (!(await win.count().catch(() => 0))) {
    await page.keyboard.press('Space');
    await app.sleep(2);
  }
  if (!(await win.count().catch(() => 0))) {
    const arrow = page.locator('xpath=//*[not(ancestor::ngb-modal-window)][contains(normalize-space(),"All Company") or contains(normalize-space(),"All Agency")]/ancestor-or-self::*[.//*[contains(@class,"arrow") or contains(@class,"caret") or contains(@class,"fa-")]][1]//*[contains(@class,"arrow") or contains(@class,"caret") or contains(@class,"fa-")]').filter({ visible: true }).first();
    if (await arrow.count().catch(() => 0)) { await arrow.click().catch(() => undefined); await app.sleep(2); }
  }
  if (!(await win.count().catch(() => 0))) {
    const html = ((await opener.evaluate((e) => (e.parentElement || e).outerHTML).catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 400);
    await app.note(`The company filter opened no window (click, Space, arrow); box: ${html}`);
    return false;
  }
  const winText = ((await win.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 300);
  await app.note(`Company filter window: ${winText}`);
  const search = win.locator('xpath=.//input[@id="SearchBox" or contains(@placeholder,"Search")]').first();
  if (await search.count().catch(() => 0)) {
    await search.click().catch(() => undefined);
    await search.pressSequentially(agency, { delay: 40 }).catch(() => undefined);
    await app.sleep(2);
  }
  const row = win.locator(`xpath=.//div[contains(@class,"ag-row")][.//div[@role="gridcell"][normalize-space()=${xq(agency)}]]`).first();
  if (!(await row.count().catch(() => 0))) { await app.note(`Company filter: ${agency} not in the window`); await app.press('Escape'); return false; }
  const cb = row.locator('xpath=.//*[contains(@class,"ag-selection-checkbox") or contains(@class,"ag-checkbox-input-wrapper") or self::input[@type="checkbox"]]').first();
  if (await cb.count().catch(() => 0)) await cb.click().catch(() => undefined);
  else await row.locator(`xpath=.//div[@role="gridcell"][normalize-space()=${xq(agency)}]`).first().click().catch(() => undefined);
  await app.sleep(1);
  const picked = await win.locator('xpath=.//div[contains(@class,"ag-row") and contains(@class,"ag-row-selected")] | .//div[contains(@class,"ag-row")][.//input[@type="checkbox" and @aria-checked="true"]]').allInnerTexts().catch(() => [] as string[]);
  await app.note(`Company filter: ticked rows ${JSON.stringify(picked.map((t) => t.replace(/\s+/g, ' ').trim()))}`);
  const btns = await win.locator('button').filter({ visible: true }).allInnerTexts().catch(() => [] as string[]);
  const okBtn = win.locator('xpath=.//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Done") or contains(normalize-space(),"Submit") or contains(normalize-space(),"Apply") or contains(normalize-space(),"Select") or contains(normalize-space(),"Save")]').filter({ visible: true }).first();
  if (await okBtn.count().catch(() => 0)) await okBtn.click().catch(() => undefined);
  else { await app.note(`Company filter: no OK button among ${JSON.stringify(btns)}; Enter`); await app.press('Enter'); }
  await app.sleep(3);
  const shown = ((await opener.innerText().catch(() => '')) || '').trim();
  await app.note(`Company filter now shows '${shown}' (window buttons ${JSON.stringify(btns)})`);
  return true;
}

/** Clean-up: delete agency (item company) `name` made by this run from Master > Company (row Delete + Yes). */
export async function deleteAgency(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.goto('/agency-master/list');
  await app.sleep(4);
  await app.fill('xpath=(//input[@id="SearchBox" or contains(@placeholder,"Search")])[1]', name, { optional: true, note: `Search agency ${name}` });
  await app.sleep(2.5);
  const row = `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@role="gridcell"][normalize-space()=${xq(name)}]]`;
  for (let i = 0; i < 2 && (await app.page.locator(`xpath=${row}`).count().catch(() => 0)); i++) {
    const mark = await toastMark(app);
    await app.click(`xpath=(${row}//div[@role="gridcell"])[1]`, { optional: true, note: `Select ${name}` });
    await app.click(`xpath=(${row}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { optional: true, note: `Clean-up: delete agency ${name}` });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    await app.note(`Agency ${name} delete: ${(await toastsSince(app, mark)) || '(no message)'}`);
  }
  await os.home(app);
}

// ------------------------------------------------------------------------------------------------ purchase (stock + a bill)

/**
 * One purchase bill (Invoice No. `inv`) of `qty` x `item` at rate 50 from `supplier` (created when missing), with the
 * shared purchase steps (lib/purchaseSteps, lib/testData.buyBatch): the item then has a bill and stock. Returns the
 * messages seen.
 */
export async function buyItem(app: App, item: string, inv: string, qty: number, supplier = 'QA_Supplier'): Promise<string> {
  const pur = await import('./purchaseSteps');
  const td = await import('./testData');
  const mark = await toastMark(app);
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  const ready = async () => await app.page.locator('#txt-itemLinkID-0').first().isVisible().catch(() => false)
    || await app.page.getByText('Select Item').first().isVisible().catch(() => false);
  if (!(await ready()) && !app.failed) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Line 1: Product cell' });
    await app.sleep(1.5);
  }
  await pur.itemLine(app, 0, item, qty, 0, 50);
  await pur.savePurchaseBill(app);
  const said = await toastsSince(app, mark);
  await app.note(`Purchase ${inv} of ${qty} x ${item}: ${said || '(no message read)'}`);
  await pur.leaveBill(app);
  return said;
}

/** Clean-up: delete purchase bill `inv` (Purchase > Bill list, three dots, Delete, Yes). */
export async function deletePurchase(app: App, inv: string): Promise<void> {
  const pur = await import('./purchaseSteps');
  const mark = await toastMark(app);
  await pur.deleteBill(app, inv);
  await app.note(`Purchase bill ${inv} delete: ${(await toastsSince(app, mark)) || '(no message read)'}`);
}

// ------------------------------------------------------------------------------------------------ chemist: salt, H1 item, sale, Schedule H1 report (TC_CHEM_142)

/** Master > Inventory Master > Salt (side-menu search, masters/TC_CMAS_105 passed); `search` typed in the list box. */
export async function saltList(app: App, search = ''): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Salt', { insideModal: true, note: 'Menu search: Salt' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Salt"]', { insideModal: true, note: 'Master / Inventory Master / Salt' });
  await app.sleep(3);
  if (search) {
    await app.fill(SEARCH, search, { optional: true, note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

const anyRowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(name)}]]`;

/**
 * Salt `name` with Schedule H1 = Yes: Create (F2), Salt Name #txtSaltName, 'More Info' (#purpose) opens the drug flags,
 * Schedule H1 = Yes (a select or a check box bound to ScheduleH1), F10 -> '... Successfully'. Returns the toasts.
 */
export async function createSaltH1(app: App, name: string): Promise<string> {
  await saltList(app);
  await app.press('F2', { note: 'Create salt' });
  await app.sleep(2);
  await app.fill('#txtSaltName', name, { note: `Salt Name ${name}` });
  await setSaltH1(app);
  const mark = await toastMark(app);
  await app.press('F10', { note: 'Save the salt' });
  await app.waitText('Successfully');
  await app.sleep(2);
  const said = await toastsSince(app, mark);
  if (await app.page.locator('ngb-modal-window:visible').count().catch(() => 0)) {
    await app.press('Escape', { note: 'Close the Salt window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
  return said;
}

/** In the open salt form: Schedule H1 = Yes. */
export async function setSaltH1(app: App): Promise<void> {
  const more = app.page.locator('#purpose');
  if (await more.count().catch(() => 0)) {
    const on = await more.first().isChecked().catch(() => false);
    if (!on) await app.click('#purpose', { note: 'More Info (drug flags)' });
    await app.sleep(1.5);
  }
  const box = await app.page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const byFc = [...document.querySelectorAll('[formcontrolname]')].filter(vis).find((e) => /^scheduleh1$/i.test(e.getAttribute('formcontrolname') || ''));
    const el = byFc ?? [...document.querySelectorAll('select, input[type=checkbox]')].filter(vis).find((e) => {
      const l = e.id ? document.querySelector(`label[for="${e.id}"]`) : null;
      const near = (e.closest('.form-group, [class*="col-"]') as HTMLElement | null)?.innerText || '';
      return /schedule\s*h1/i.test(`${l ? (l as HTMLElement).innerText : ''} ${near}`);
    });
    if (!el) return null;
    const sel = el.id ? `#${el.id}` : `[formcontrolname="${el.getAttribute('formcontrolname')}"]`;
    return { sel, tag: el.tagName, type: (el as HTMLInputElement).type || '' };
  }).catch(() => null);
  await app.note(`Salt Schedule H1 control: ${JSON.stringify(box)}`);
  if (!box) throw new Error('No Schedule H1 control found on the Salt form (after More Info)');
  if (box.tag === 'SELECT') await app.select(box.sel, 'Yes', { note: 'Schedule H1 = Yes' });
  else if (!(await app.page.locator(box.sel).first().isChecked().catch(() => false))) await app.click(box.sel, { note: 'Schedule H1 ticked' });
  await app.sleep(1);
}

/**
 * Clean-up: leave an open Create / Modify Item form without saving. live 30-Dec-2026 (TC_CHEM_142, run M8_3): with the
 * 'Select Salt' window open, Esc + Alt+H brought the window back each time (the cursor returns to the Salt box), so
 * outstandingSteps.home never reached the dashboard: the window's own Close, then the form's 'Esc Close' (#btnClose)
 * and Yes.
 */
export async function leaveItemForm(app: App): Promise<void> {
  const page = app.page;
  for (let i = 0; i < 3; i++) {
    // any list window on the form (Select Salt, Select Agency ...): its own Close button
    const win = page.locator('ngb-modal-window').filter({ visible: true }).last();
    if (!(await win.count().catch(() => 0))) break;
    if (await win.locator('#btnYes').count().catch(() => 0)) break;   // a confirmation: left to the steps below
    await win.locator('xpath=.//button[@id="btn-Close" or contains(normalize-space(),"Close")]').first().click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(1200);
  }
  const close = page.locator('#btnClose').filter({ visible: true }).first();
  if (await close.count().catch(() => 0)) {
    await close.click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(1500);
    await page.locator('#btnYes').filter({ visible: true }).first().click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(1500);
    await app.note('Left the item form without saving (Esc Close, Yes)');
  }
}

/** Salt list: delete salt `name` (made by this run) when listed (row Delete + Yes; masters/TC_CMAS_105 clean-up). */
export async function deleteSalt(app: App, name: string): Promise<void> {
  await saltList(app, name);
  for (let i = 0; i < 2 && (await app.page.locator(`xpath=${anyRowX(name)}`).count().catch(() => 0)); i++) {
    const mark = await toastMark(app);
    await app.click(`xpath=${anyRowX(name)}`, { optional: true });
    await app.click(`xpath=(${anyRowX(name)}//button[starts-with(@id,"Griddeletetbtn")])[1]`, { optional: true, note: `Clean-up: delete salt ${name}` });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    await app.note(`Salt ${name} delete: ${(await toastsSince(app, mark)) || '(no message)'}`);
  }
}

/**
 * Create Item in a chemist company: mandatory fields + Salt = `salt` (lookup input#salt). Returns what the item's own
 * flags showed right after the salt was chosen and the item's own Schedule H1 (select#scheduleH1, No / Yes) as saved.
 */
export async function createChemistItem(app: App, name: string, salt: string): Promise<{ drugAfterSalt: string; drugSaved: string }> {
  await itemList(app);
  await createForm(app);
  await mandatory(app, name);
  // live probe 30-Dec-2026 (QA Chemist): two elements have id 'salt' (a Yes/No select of the form's settings panel and
  // the Salt text box, formcontrol modelSalt) -> input#salt
  const before = await selectedText(app, 'select#scheduleH1');
  await app.click('input#salt', { note: 'Salt box' });
  await app.fill('input#salt', salt, { note: `Salt ${salt}` });
  await app.sleep(2.5);
  const opt = app.page.locator(`xpath=//*[@role="option"][normalize-space()=${xq(salt)}]`).first();
  if (await opt.count().catch(() => 0)) await app.click(`xpath=//*[@role="option"][normalize-space()=${xq(salt)}]`, { note: `Pick ${salt}` });
  else {
    // a 'Select Salt' list window instead of suggestions
    // live 30-Dec-2026 (TC_CHEM_142, runs M8_3-M8_5): the row click takes the salt and closes the window, but the
    // window opens again ~2-3 s later (the typed search fires late) and F10 then does nothing. So: watch for 10 s and
    // take the highlighted row (the salt) with Enter each time the window is back, until it stays closed for 3 s
    const win = app.page.locator(`xpath=//ngb-modal-window[.//div[@role="gridcell"][normalize-space()=${xq(salt)}]]`).filter({ visible: true });
    await app.click(`xpath=(//ngb-modal-window//div[@role="gridcell"][normalize-space()=${xq(salt)}])[1]`, { insideModal: true, note: `Row ${salt}` });
    let closedFor = 0;
    let reopened = 0;
    for (let t = 0; t < 20 && closedFor < 6; t++) {
      await app.page.waitForTimeout(500);
      if (await win.count().catch(() => 0)) {
        closedFor = 0;
        reopened++;
        await app.page.locator(`xpath=(//ngb-modal-window//div[@role="gridcell"][normalize-space()=${xq(salt)}])[1]`).filter({ visible: true }).first().click({ timeout: 2000 }).catch(() => undefined);
        await app.page.keyboard.press('Enter');
      } else closedFor++;
    }
    await app.note(`Select Salt window: ${reopened ? `came back ${reopened} time(s), taken with Enter` : 'closed after the row click'}; open now: ${(await win.count().catch(() => 0)) > 0}`);
    if (!app.failed) expect(await win.count().catch(() => 0), 'the Select Salt window is closed after taking the salt').toBe(0);
  }
  await app.sleep(2);
  const drugAfterSalt = `Schedule H1 ${await selectedText(app, 'select#scheduleH1')}, Schedule Drug ${await selectedText(app, '#scheduleDrugLinkid')}`;
  const saltNow = await app.page.locator('input#salt').first().inputValue().catch(() => '');
  await app.note(`Item ${name}: Salt box '${saltNow}'; item Schedule H1 before the salt '${before}', after: ${drugAfterSalt}`);
  if (!app.failed) expect(saltNow.trim(), 'the item has the salt').toBe(salt);
  // live 30-Dec-2026 (run M8_6): F10 with the cursor still in the Salt box opened 'Select Salt' again and nothing was
  // saved; a user moves on to the next box first -> M.R.P, then F10 (and what the app says is kept as evidence)
  await app.click('#txtmrp', { note: 'M.R.P box (leave the Salt box)' });
  await app.sleep(2);
  const saltWin = app.page.locator(`xpath=//ngb-modal-window[.//div[@role="gridcell"][normalize-space()=${xq(salt)}]]`).filter({ visible: true });
  if (await saltWin.count().catch(() => 0)) {
    await app.note('Select Salt opened again on leaving the Salt box: Enter');
    await app.page.keyboard.press('Enter');
    await app.sleep(2);
  }
  const mark = await toastMark(app);
  await app.press('F10', { note: 'F10 Save' });
  const opened = await seenWithin(app, 'Do you want to add item Opening', 10000);
  if (!opened) {
    await app.note(`F10 did not save: toasts ${(await toastsSince(app, mark)) || '(none)'}; field messages ${(await fieldErrors(app)) || '(none)'}; windows ${((await windowsText(app)) || '(none)').slice(0, 200)}; focus on ${await app.page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || '').catch(() => '')}`);
    await app.screenshot('TC_CHEM_142_item_not_saved');
  }
  if (!app.failed) expect(opened, 'F10 saves the item with the H1 salt (opening question shown)').toBe(true);
  if (opened) {
    await app.note(`Saved: ${(await toastsSince(app, mark)) || '(toast not read)'}`);
    await app.click('#btnNo', { insideModal: true, note: 'Opening: No' });
    await app.sleep(2);
  }
  await os.home(app);
  // read back what was saved
  await openModify(app, name);
  const drugSaved = await selectedText(app, 'select#scheduleH1');
  await app.note(`Saved item ${name}: item Schedule H1 '${drugSaved}', Schedule Drug '${await selectedText(app, '#scheduleDrugLinkid')}'`);
  await os.home(app);
  return { drugAfterSalt, drugSaved };
}

/**
 * Chemist sale bill (Alt+N) to `party`: `qty` x `item` (the batch window is answered with Enter, as
 * outstandingReportSteps.chemistItemSale, passed live 18-Dec-2026), F10, Mode Of Payment SAVE with no cash. When the
 * company wants a patient / doctor (F10 does not save), the first patient / doctor of their lists is taken and the
 * party is checked again. Returns the Bill No.
 */
export async function chemistSale(app: App, party: string, item: string, qty: number): Promise<string> {
  await os.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Line 1: Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=(//ngb-modal-window//div[@role="row"][.//div[normalize-space()=${xq(item)}]])[1]`, { insideModal: true, note: `Item ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  for (let t = 0; t < 8 && !(await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)); t++) await app.sleep(1);
  if (await app.page.getByText('Closing Qty.').first().isVisible().catch(() => false)) await app.press('Enter', { note: 'Take the batch' });
  else await app.note('No batch window: the only batch was taken by the app');
  await app.sleep(1.5);
  const qtyBox = (await app.page.locator('#txt-unitToEnteredValue-0:visible').count().catch(() => 0)) ? '#txt-unitToEnteredValue-0' : '#txt-quantity-0';
  await app.press('Control+a', { target: qtyBox });
  await app.fill(qtyBox, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: qtyBox });
  await app.sleep(1.2);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert (below cost): Yes' });
  const prod = await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]').innerText().catch(() => '');
  if (!app.failed) expect(prod, 'line 1 is the H1 item').toContain(item);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const mop = 'This is the total amount you need to collect';
  const saved = async () => (await visibleText(app, mop)) || (await visibleText(app, 'Select Format')) || (await visibleText(app, 'Saved Successfully'));
  for (let round = 0; round < 2 && !app.failed; round++) {
    await app.press('F10', { note: 'F10 Save' });
    for (let t = 0; t < 15 && !(await saved()); t++) await app.sleep(1);
    if (await saved()) break;
    // patient / doctor wanted by the company: take the first of each list, then the party again
    await app.note(`F10 did not save (round ${round + 1}): ${(await fieldErrors(app)) || (await windowsText(app)) || '(no message)'}`);
    await app.press('Escape', { optional: true, ifText: 'Alert' });
    for (const [box, list] of [['[formcontrolname="PatientName"]', 'PATIENT LIST'], ['[formcontrolname="DoctorName"]', 'Doctor List']] as const) {
      const b = app.page.locator(`${box} >> visible=true`).last();
      if (!(await b.count().catch(() => 0)) || (await b.inputValue().catch(() => '')).trim()) continue;
      await b.click().catch(() => undefined);
      await app.press('Space', { note: `Open ${list}` });
      if (await seenWithin(app, list, 5000)) {
        await app.sleep(1.5);
        await app.press('Enter', { note: `Take the first row of ${list}` });
        await app.sleep(2);
      }
    }
    const now = (await app.page.locator('[formcontrolname="ledgerName"]').inputValue().catch(() => '')).trim();
    await app.note(`Party after patient / doctor: ${now}`);
  }
  if (await visibleText(app, mop)) {
    await app.clickText('SAVE', { insideModal: true, note: 'SAVE with no cash (credit)' });
    await app.sleep(4);
  }
  if (await visibleText(app, 'Select Format')) {
    await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(),"Close")]', { insideModal: true, optional: true, note: 'Close the Print window' });
    await app.sleep(2);
  }
  await os.home(app);
  return no;
}

/** Report > Schedule H1 Report (route /report/narcotic/n-scheduleh1, registry menu 707442216) for today (Date Filter). */
export async function scheduleH1Report(app: App, day: string): Promise<void> {
  await os.home(app);
  await app.goto('/report/narcotic/n-scheduleh1');
  await app.sleep(5);
  await app.waitText('Schedule H1');
  await app.press('Alt+d', { note: 'Date (Alt+D)' });
  if (await seenWithin(app, 'Date Filter', 5000)) {
    await app.fill('input#fromDateFilter', day, { insideModal: true, fixedDate: true, note: `From ${day}` });
    await app.fill('input#toDateFilter', day, { insideModal: true, fixedDate: true, note: `To ${day}` });
    await app.click('#btn-Ok', { insideModal: true, note: 'Ok' });
    await app.sleep(5);
  } else {
    await app.note('No Date Filter window on Alt+D: the report is read as it opens');
  }
}

// ------------------------------------------------------------------------------------------------ menu

/** Side-menu search: hover the menu, type `search`, click the first entry containing `entry`. */
export async function menu(app: App, search: string, entry: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  await app.click(`xpath=(//p[contains(normalize-space(),${xq(entry)})])[1]`, { insideModal: true, note: entry });
  await app.sleep(3);
}
