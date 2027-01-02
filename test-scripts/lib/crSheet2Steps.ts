/**
 * Steps shared by the "control room 2" sheet (D:\control room 2.xlsx, FE_CR_017..055, reviewed: Proper / Not Proper
 * with corrected steps). Built on lib/crUi.ts (the Control Room screen the way a QA uses it: gear > Control Room >
 * Configure, Esc > 'Save Changes ?' > Save > 'page need to refresh' > OK).
 *
 * Settings are named by their control id ('ddl5097') for the put-back (controlRoom.pickRow takes 'ddlNNNN'), because
 * several labels repeat (Calculation Type in Sale is ddl3022 / ddl3053 / ddl3090).
 */
import * as qaCo from './qaCompany';
import { expect } from '@playwright/test';
import type { Page, Request } from '@playwright/test';
import { App } from './app';
import * as ui from './crUi';
import * as os from './outstandingSteps';
import { settings } from './config';
import { dmy, today } from './render';

export const DATE = 'xpath=//input[contains(@class,"mydate")]';
export const PUR_DATE = 'input[id^="txtbillDate"]';
/** FE_CR_022/023 sentinels (config/qa_baseline/qa_gst_chemist.json): compared with the values noted at the start. */
export const SENTINELS = ['select#ddl4513', 'select#ddl801', 'select#ddl502', 'select#ddl3063', 'select#ddl4193', 'select#ddl4334',
  'select#ddl3090', 'select#ddl6006', 'select#ddl7033', 'select#ddl6010'];
export const day = (n: number) => dmy(today(n));

/** One POST Profiler/Save the page sent: its changedata, the number of FieldsData entries and changeValue. */
export interface SaveCall { changedata: { fieldId: number; newValue: string; index: number }[]; fieldsData: number; fieldsDataRaw: unknown[]; changeValue: unknown[]; raw: string; status?: number }

/** Record every Profiler/Save the page sends from now on. */
export function watchSaves(page: Page): { calls: SaveCall[]; stop: () => void } {
  const calls: SaveCall[] = [];
  const onReq = (r: Request) => {
    if (r.method() !== 'POST' || !/Profiler\/Save/i.test(r.url())) return;
    const raw = r.postData() ?? '';
    let b: Record<string, unknown> = {};
    try { b = JSON.parse(raw) as Record<string, unknown>; } catch { /* not JSON */ }
    const fd = Array.isArray(b.FieldsData) ? (b.FieldsData as unknown[]) : [];
    const call: SaveCall = {
      changedata: (Array.isArray(b.changedata) ? b.changedata : []) as SaveCall['changedata'],
      fieldsData: fd.length, fieldsDataRaw: fd,
      changeValue: (Array.isArray(b.changeValue) ? b.changeValue : []) as unknown[], raw: raw.slice(0, 4000),
    };
    calls.push(call);
    r.response().then((res) => { call.status = res?.status(); }).catch(() => undefined);
  };
  page.on('request', onReq);
  return { calls, stop: () => page.off('request', onReq) };
}

/** Short text of the save calls for the step log / the results sheet. */
export function describeSaves(calls: SaveCall[]): string {
  if (!calls.length) return 'no Profiler/Save sent';
  return calls.map((c, i) => `save#${i + 1}: changedata=${JSON.stringify(c.changedata)} FieldsData=${c.fieldsData} changeValue=${JSON.stringify(c.changeValue).slice(0, 300)} status=${c.status ?? '?'}`).join(' | ');
}

/** The value the QA sees in a Control Room select ('' when the select is not on the screen). */
export async function shown(app: App, css: string): Promise<string> {
  if (!(await app.page.locator(css).count())) return '';
  return ui.shown(app.page, css);
}

/** Several selects at once: { css: shown value }. */
export async function values(app: App, cssList: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const c of cssList) out[c] = await shown(app, c);
  return out;
}

/** Every select of the open Control Room with an id: { 'select#ddlNNN': shown value }. */
export async function allSelects(app: App): Promise<Record<string, string>> {
  return app.page.evaluate(() => {
    const o: Record<string, string> = {};
    document.querySelectorAll('select[id]').forEach((e) => {
      const s = e as HTMLSelectElement;
      if (!/^ddl\d+$/.test(s.id)) return;
      o[`select#${s.id}`] = s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : '';
    });
    return o;
  });
}

/** Differences between two captures: ["select#ddl1: a -> b"]. */
export function diff(a: Record<string, string>, b: Record<string, string>): string[] {
  const out: string[] = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if ((a[k] ?? '(none)') !== (b[k] ?? '(none)')) out.push(`${k}: ${a[k] ?? '(none)'} -> ${b[k] ?? '(none)'}`);
  return out;
}

/** Open the Control Room (gear > Control Room > Configure) and wait for its rows. */
export async function open(app: App): Promise<void> {
  await ui.openControlRoom(app);
}

/** Leave the Control Room without saving: Esc, and "Don't Save" when the alert comes. Returns whether the alert came. */
export async function closeNoSave(app: App): Promise<boolean> {
  for (let i = 0; i < 3 && (await app.page.locator('ngb-modal-window:visible').count()) && !(await os.seen(app, 'Save Changes ?')); i++) {
    await app.press('Escape');
    await app.sleep(1);
  }
  if (!(await os.seen(app, 'Save Changes ?'))) {
    await app.press('Escape');
    await app.sleep(2);
  }
  const alert = await os.seen(app, 'Save Changes ?');
  if (alert) await app.click(ui.DONT_SAVE_BTN, { insideModal: true });
  await app.sleep(2);
  return alert;
}

/**
 * Make the row of `css` visible on the open Control Room: scroll to it; when it is still hidden (live 22-Dec-2026
 * select#ddl3063 on the Transaction tab timed out), type `search` in the Control Room search box. Returns how.
 */
export async function reveal(app: App, css: string, search: string): Promise<string> {
  const el = app.page.locator(css).first();
  await el.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => undefined);
  if (await el.isVisible().catch(() => false)) return 'scrolled to it';
  await ui.search(app, search);
  await app.sleep(1.5);
  await el.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => undefined);
  if (await el.isVisible().catch(() => false)) return `found with the search ${JSON.stringify(search)}`;
  const info = await app.page.evaluate((c) => {
    const e = document.querySelector(c) as HTMLSelectElement | null;
    if (!e) return 'not in the page';
    let n: HTMLElement | null = e; const hidden: string[] = [];
    while (n) { const st = getComputedStyle(n); if (st.display === 'none' || st.visibility === 'hidden') hidden.push(`${n.tagName}.${n.className}`.slice(0, 60)); n = n.parentElement; }
    return `in the page, options ${JSON.stringify([...e.options].map((o) => o.text.trim()))}, hidden by ${JSON.stringify(hidden.slice(0, 3))}`;
  }, css);
  throw new Error(`SELECTOR: ${css} is not visible on the Control Room (${info})`);
}

/** `want` when the select offers it, else `fallback` (noted with the options the select has). */
export async function offered(app: App, css: string, want: string, fallback: string): Promise<string> {
  const opts = await app.page.locator(`${css} option`).allInnerTexts().catch(() => [] as string[]);
  const clean = opts.map((o) => o.trim());
  if (clean.includes(want)) return want;
  await app.note(`${css} offers ${JSON.stringify(clean)}: no ${JSON.stringify(want)}, ${JSON.stringify(fallback)} is used`);
  return fallback;
}

/**
 * Load Pending Challan on the Transaction tab: it is a field of the 'Sale' row's Configure window there (live
 * 22-Dec-2026: on that tab select#ddl3063 is not in the page; FE_CR_053's Sale window lists 'Load Pending Challan').
 * Opens the window and sets it to `want` (or `fallback` when `want` is not offered). Returns the value set; the window
 * stays open (saveSubWindow saves it).
 */
export async function setLoadPendingChallanInSaleWindow(app: App, want: string, fallback: string): Promise<string> {
  if (!(await openRowConfigure(app, 'Sale'))) throw new Error("the 'Sale' row's Configure window did not open");
  await app.sleep(1.5);
  const f = await windowField(app, 'Load Pending Challan');
  const v = f.options.map((o) => o.trim()).includes(want) ? want : fallback;
  if (v !== want) await app.note(`Load Pending Challan offers ${JSON.stringify(f.options)}: no ${JSON.stringify(want)}, ${JSON.stringify(fallback)} is used`);
  await app.select(f.css, v, { insideModal: true, note: `Sale > Configure > Load Pending Challan = ${v}` });
  await app.sleep(1);
  ui.changedInUi(app, 'ddl3063', v);
  return v;
}

/** Set a select on the open Control Room (no save), told to the App so the teardown puts it back. */
export async function set(app: App, css: string, value: string): Promise<void> {
  await app.select(css, value, { note: `${css} = ${value}` });
  await app.sleep(1);
  ui.changedInUi(app, css.replace(/^select#/, ''), value);
}

/** The value now kept by the App's put-back bookkeeping (after a check that a change was NOT saved). */
export function seenValue(app: App, css: string, value: string): void {
  ui.changedInUi(app, css.replace(/^select#/, ''), value);
}

/** Make `css` = `value` before the test (quick or screen save; recorded for the put-back). */
export async function ensure(app: App, css: string, value: string): Promise<void> {
  await app.ensureSetting(`${css.replace(/^select#/, '')} = ${value}`);
}

/** Restore through the screen as the reviewer wrote it: open, set, Esc > Save > OK (only when it differs). */
export async function restoreUi(app: App, pairs: [string, string][]): Promise<void> {
  await open(app);
  let changed = false;
  for (const [css, v] of pairs) {
    if ((await shown(app, css)) !== v) {
      await set(app, css, v);
      changed = true;
    }
  }
  if (changed) await ui.escSave(app);
  else await closeNoSave(app);
}

/** Dashboard (closes open bills / windows; "close?" answered Yes). */
export async function home(app: App): Promise<void> {
  await os.home(app);
}

/** Side menu: open the Sale group (from the dashboard). */
export async function saleMenu(app: App): Promise<void> {
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { optional: true, note: 'Side menu: fold the Purchase group' });
  await app.sleep(1);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: Sale' });
  await app.sleep(2);
}

/** The Sale menu's 'Challan' entries (Sale Challan), not Brk/Exp or Return Challan: their titles. */
export async function saleChallanEntries(app: App): Promise<string[]> {
  await saleMenu(app);
  const got = await app.page.evaluate(() => [...document.querySelectorAll('a')]
    .filter((a) => /^menu-2-/.test(a.id) || /^#menu-2-/.test(a.getAttribute('href') || ''))
    .map((a) => (a.getAttribute('title') || (a as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim())
    .filter((t) => /challan/i.test(t) && !/brk|exp|return/i.test(t)));
  await app.screenshot('sale_menu');
  return got;
}

/**
 * The new sale bill's 'Select Party' window is out of the way of the bill date. Live 31-Dec-2026 (FE_CR_018 on
 * premargbooks.com, a new QA GST Chemist): the window stayed open after the click on its '×' and the date click waited
 * 60 s behind it. So: its '×' (text), then its close button, and when it is still open Cash Account is taken from the
 * list (search, its row, Enter) and a 'Select Item' window the app opens after the party is closed with Esc.
 */
export async function closePartyList(app: App): Promise<void> {
  const M = 'xpath=//ngb-modal-window[.//*[normalize-space()="Select Party"]]';
  const win = app.page.locator(M).first();
  // live 31-Dec-2026 (run R-da9c58): the window opens a few seconds after 'Party Name' shows (the sleep before is cut
  // short when the page is idle), so a look at once found nothing and the date click then waited behind it: wait for it
  // 1-Jan-2027 (FE_CR_018 on pre again): 10 s was not enough on a slow server - the window came later and covered the
  // date. It opens on every new bill, so the wait ends as soon as it shows; 20 s only when the server is slow.
  if (!(await win.waitFor({ state: 'visible', timeout: 20000 }).then(() => true, () => false))) {
    await app.note("the 'Select Party' window did not open within 20 s of the new bill: going on to the date");
    return;
  }
  await app.page.waitForTimeout(1000);                 // its fade-in: a click during it did nothing
  const closed = () => win.waitFor({ state: 'hidden', timeout: 3000 }).then(() => true, () => false);
  const open = async () => !(await closed());
  await app.click(`${M}//*[normalize-space()="×"]`, { optional: true, insideModal: true, note: 'Close the party list to reach the date' });
  if (await open()) {
    await app.click(`${M}//*[self::button or self::a or self::span or self::i][contains(@class,"close") or @aria-label="Close"]`,
      { optional: true, insideModal: true, note: 'Close button of the party list' });
  }
  if (await open()) {
    await app.note("the 'Select Party' window did not close: Cash Account is taken from it to reach the date");
    await os.pickParty(app, 'Cash Account');
    await app.press('Escape', { optional: true, ifText: 'Select Item', note: "Close the 'Select Item' window (only the date is needed)" });
    await app.sleep(1);
  }
}

/** Alt+N new Sale Bill, close the party list, type `date` in the bill date and press Enter. */
export async function saleBillDate(app: App, date: string): Promise<void> {
  await home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Party Name');
  await app.sleep(4);
  await closePartyList(app);
  await app.click(DATE);
  await app.press('Control+a', { target: DATE });
  await app.fill(DATE, date, { fixedDate: true, note: `Bill date ${date}` });
  await app.press('Enter', { target: DATE });
  await app.sleep(2);
}

/** Purchase > Bill > Create, Cash Account (or the first party), type `date` in the Entry Date and press Enter. */
export async function purchaseBillDate(app: App, date: string): Promise<void> {
  const pur = await import('./purchaseSteps');
  await pur.newPurchaseBill(app);
  await pur.pickParty(app, 'Cash Account');
  await app.click(PUR_DATE);
  await app.press('Control+a', { target: PUR_DATE });
  await app.fill(PUR_DATE, date, { fixedDate: true, note: `Entry Date ${date}` });
  await app.press('Enter', { target: PUR_DATE });
  await app.sleep(2);
}

/** A message on the screen within `ms` (text of a toast or alert). */
export async function sawWithin(app: App, text: string, ms = 6000): Promise<boolean> {
  for (let t = 0; t < ms; t += 300) {
    if (await os.seen(app, text)) return true;
    await app.page.waitForTimeout(300);
  }
  return false;
}

/** Item `item` with stock in this company (created and bought when missing: standing test-data rule). */
export async function ensureStockItem(app: App, item: string): Promise<void> {
  const td = await import('./testData');
  const created = await td.ensureItem(app, item, 'Others', { mrp: 60, rateA: 50 });
  const stock = created ? 0 : await td.itemStock(app, item);
  if (created || (stock !== null && stock <= 0)) {
    await td.buyBatch(app, { item, batch: 'QA_CR2_STK', mmyy: '1228', qty: 20, supplier: 'QA_SUPPLIER' });
    await home(app);
  }
}

/** In the open 'Select Party' window: take `party`, creating it (Create/F2, Sundry Debtors) when it is missing. */
export async function pickOrCreateParty(app: App, party: string): Promise<void> {
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  const there = await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`).count();
  if (there) await os.pickParty(app, party);
  else {
    await app.note(`TEST DATA: party ${party} is missing in this company: creating it`);
    await os.createParty(app, party);
  }
}

/** Line 1 of the open bill: `item` (batch taken), qty `qty`, rate kept. */
export async function itemLine(app: App, item: string, qty: number): Promise<void> {
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { optional: true, unlessText: 'Select Item' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2.5);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'Take the batch' });
    await app.sleep(1.5);
  }
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  const q = (await app.page.locator('#txt-unitToEnteredValue-0:visible').count()) ? '#txt-unitToEnteredValue-0' : '#txt-quantity-0';
  if (!(await app.page.locator(`${q}:visible`).count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity" or @col-id="unitToEnteredValue"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: q });
  await app.fill(q, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Keep the rate' });
  await app.sleep(1.5);
}

/**
 * The party list of a new document: it opens by itself after the document loads, sometimes late (live 22-Dec-2026
 * FE_CR_043: 'Select Party' came after the click on the party box had already started, the click then timed out
 * behind it). Waits up to 8 s for it; else Space in the party box.
 */
export async function openPartyList(app: App): Promise<void> {
  if (await sawWithin(app, 'Select Party', 8000)) return;
  await app.click('[formcontrolname="ledgerName"]', { optional: true, note: 'Party box' });
  if (await sawWithin(app, 'Select Party', 2000)) return;
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(2);
}

/** Sale bill of `item` x `qty` for `party` dated `date`, saved (F10). Returns the bill number. */
export async function saveSaleBill(app: App, date: string, party: string, item: string, qty = 1): Promise<string> {
  await saleBillDate(app, date);
  for (const t of ['Date Is Not Matching With Your Computer Date']) {
    if (await os.seen(app, t)) await app.click('#btnYes', { optional: true, insideModal: true, note: `${t}: OK` });
  }
  await app.sleep(1);
  await openPartyList(app);
  await pickOrCreateParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.assertValue(DATE, date, { fixedDate: true, note: 'The bill date is kept' });
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await itemLine(app, item, qty);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await os.saveBill(app);
  return no;
}

/** The value a setting has now (by control id, e.g. 'select#ddl502'), read without changing it. */
export async function current(app: App, css: string): Promise<string> {
  const cr = await import('./controlRoom');
  return (await cr.readSetting(app.page, css.replace(/^select#/, ''))).value;
}

/** F10 until the document is saved (print window / 'Saved Successfully'); a Mode Of Payment window is saved as is. */
export async function f10Save(app: App): Promise<void> {
  for (let i = 0; i < 5; i++) {
    const body = (await app.page.locator('body').innerText().catch(() => '')) || '';
    if (/Saved Successfully|Select Format/i.test(body)) break;
    if (/Mode Of Payment/i.test(body) && (await app.page.locator('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]').count())) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    } else {
      await app.press('F10', { note: 'F10 Save' });
    }
    await app.sleep(3);
  }
  // a chemist / billing sale document asks for a Customer / Patient / Doctor name before it saves (FE_CR_042 sale
  // challan, 22-Dec-2026: five F10s did nothing): the shared name-box filling, then F10 again
  if (!/Saved Successfully|Select Format/i.test((await app.page.locator('body').innerText().catch(() => '')) || '')
      && (await os.fillNameBoxes(app))) {
    for (let i = 0; i < 3; i++) {
      if (/Saved Successfully|Select Format/i.test((await app.page.locator('body').innerText().catch(() => '')) || '')) break;
      await app.press('F10', { note: 'F10 Save (after the name boxes)' });
      await app.sleep(3);
    }
  }
  let saved = false;
  for (let k = 0; k < 40 && !saved; k++) {
    saved = /Saved Successfully|Select Format/i.test((await app.page.locator('body').innerText().catch(() => '')) || '');
    if (!saved) await app.page.waitForTimeout(500);
  }
  if (!saved) {
    await app.screenshot('document_not_saved');
    throw new Error('the document was not saved (no "Saved Successfully" / print window after F10)');
  }
  await app.sleep(2);
  await home(app);
}

/** Sale > Challan (Alt+C): a sale challan of `item` x `qty` for `party`, saved. Returns the challan number. */
export async function saveSaleChallan(app: App, party: string, item: string, qty = 1): Promise<string> {
  await home(app);
  await app.press('Alt+C', { note: 'New Sale Challan (Alt+C)' });
  await app.waitText('Challan No.');
  await app.sleep(3);
  await app.click(DATE);
  await app.press('Enter', { note: "Keep today's date" });
  await app.sleep(2);
  await openPartyList(app);
  await pickOrCreateParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await itemLine(app, item, qty);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'challanNo', { note: 'Challan No.' });
  await f10Save(app);
  return no;
}

/** Live 22-Dec-2026 (probe, login 2): Configure rows are labelled 'Sale', 'Purchase', 'Expiry & MFG4', 'Item Master'.
 *  Click the Configure of the first visible row whose label cell is `rowLabel` (inside the top window when one is open). */
export async function openRowConfigure(app: App, rowLabel: string, inWindow = false): Promise<boolean> {
  const scope = inWindow ? "(//ngb-modal-window)[last()]" : '';
  const rows = app.page.locator(`xpath=${scope}//div[contains(@class,'row')][./div[normalize-space()=${JSON.stringify(rowLabel)}]][.//button[normalize-space()='Configure']]`);
  const n = Math.min(await rows.count(), 10);
  const before = await app.page.locator('ngb-modal-window').count();
  for (let i = 0; i < n; i++) {
    const r = rows.nth(i);
    if (!(await r.isVisible().catch(() => false))) continue;
    const btn = r.locator("xpath=.//button[normalize-space()='Configure']").first();
    await btn.scrollIntoViewIfNeeded().catch(() => undefined);
    await btn.click();
    for (let k = 0; k < 20; k++) {
      await app.page.waitForTimeout(300);
      if ((await app.page.locator('ngb-modal-window').count()) > before) return true;
    }
    return false;
  }
  return false;
}

/** The top window's fields: [{css, label, value, options}] (CONFIG_FIELDS_JS) and its title. */
export async function windowFields(app: App): Promise<{ title: string; fields: { css: string; tag: string; label: string; value: string; options: string[] }[] }> {
  const { CONFIG_FIELDS_JS } = await import('./js');
  const r = (await app.page.evaluate(CONFIG_FIELDS_JS)) as { title?: string; fields?: { css: string; tag: string; label: string; value: string; options: string[] }[] } | null;
  return { title: r?.title ?? '', fields: r?.fields ?? [] };
}

/** The css of the top window's field whose label contains `label` (normalised). */
export async function windowField(app: App, label: string): Promise<{ css: string; tag: string; value: string; label: string; options: string[] }> {
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
  const w = await windowFields(app);
  const f = w.fields.find((x) => norm(x.label).includes(norm(label)));
  if (!f) throw new Error(`no field ${JSON.stringify(label)} in the window ${JSON.stringify(w.title)}: ${JSON.stringify(w.fields.map((x) => x.label))}`);
  return f;
}

/** Close the top window with its X / Esc (no save of its own). */
export async function closeWindow(app: App): Promise<void> {
  const before = await app.page.locator('ngb-modal-window').count();
  const x = app.page.locator('xpath=(//ngb-modal-window)[last()]//button[@aria-label="Close" or normalize-space()="×"]').first();
  if (await x.isVisible().catch(() => false)) await x.click().catch(() => undefined);
  else await app.page.keyboard.press('Escape');
  await app.page.waitForTimeout(1200);
  if ((await app.page.locator('ngb-modal-window').count()) >= before && !(await os.seen(app, 'Save Changes ?'))) {
    await app.page.keyboard.press('Escape');
    await app.page.waitForTimeout(1000);
  }
}

/** History window of the row of `css`: its row texts (newest first). Closed with its X. */
export async function history(app: App, css: string, search: string): Promise<string[]> {
  await ui.search(app, search);
  const id = css.replace(/^select#/, '');
  await app.page.locator(`xpath=//select[@id='${id}']/ancestor::div[contains(@class,'row')][1]`).locator('svg:has(title:text-is("History"))').first().click();
  await app.waitText('Control Room History');
  await app.click('xpath=//app-controlroom-history//button[normalize-space()="Apply"]', { insideModal: true, optional: true });
  await app.sleep(3);
  const rows = (await app.page.locator('app-controlroom-history table tbody tr, app-controlroom-history .ag-center-cols-container [role=row]').allInnerTexts())
    .map((r) => r.replace(/\s+/g, ' ').trim()).filter(Boolean);
  await app.screenshot(`history_${id}`);
  await app.click('xpath=//app-controlroom-history//button[@aria-label="Close"]', { insideModal: true });
  await app.sleep(1);
  await ui.search(app, '');
  return rows;
}

/**
 * The Rate-B caption box (KB: ContRoomSettingRateInfo, opened by the 'rateinfo' Configure of the Item / Item Master
 * settings; the box ratebText is shown only when Rate-B is on). Opens the Control Room and the window, marks the box
 * with data-mb-rateb and returns how it got there. Not seen live yet (22-Dec-2026): rows tried in order.
 */
export async function openRateB(app: App): Promise<{ how: string; enabledByUs: string }> {
  const page = app.page;
  const mark = async (): Promise<boolean> => page.evaluate(() => {
    document.querySelectorAll('[data-mb-rateb]').forEach((e) => e.removeAttribute('data-mb-rateb'));
    const m = [...document.querySelectorAll('ngb-modal-window')].pop() || document;
    const ins = [...m.querySelectorAll('input')].filter((i) => (i as HTMLElement).getClientRects().length && (i as HTMLInputElement).type !== 'checkbox') as HTMLInputElement[];
    const byVal = ins.find((i) => /^rate[- ]?b$/i.test(i.value.trim()));
    const byRow = ins.find((i) => { const r = i.closest('.row, tr, .form-group') as HTMLElement | null; return !!r && /rate[- ]?b\b/i.test(r.innerText || ''); });
    const hit = byVal || byRow;
    if (hit) hit.setAttribute('data-mb-rateb', '1');
    return !!hit;
  });
  // the Rate-B on/off select in the window, when the box is hidden
  const enable = async (): Promise<string> => {
    const css = await page.evaluate(() => {
      const m = [...document.querySelectorAll('ngb-modal-window')].pop();
      if (!m) return '';
      const sel = [...m.querySelectorAll('select')].find((s) => { const r = s.closest('.row, tr, .form-group') as HTMLElement | null; return !!r && /rate[- ]?b\b/i.test(r.innerText || ''); }) as HTMLSelectElement | undefined;
      if (!sel) return '';
      sel.setAttribute('data-mb-ratebsel', '1');
      return sel.options[sel.selectedIndex]?.text.trim() === 'Yes' ? '' : '[data-mb-ratebsel="1"]';
    });
    if (css) { await app.select(css, 'Yes', { insideModal: true, note: 'Rate-B on (its caption box shows only then)' }); await app.sleep(1); }
    return css;
  };
  // a Control Room already on the screen is used as it is (FE_CR_048: A's screen must not be reloaded)
  if (!(await page.locator('select#ddl5097').isVisible().catch(() => false))) await open(app);
  for (const [search, row, inner] of [['Rate', 'Rate Info', ''], ['Rate', 'Rate', ''], ['Item Master', 'Item Master', 'Rate Info'], ['Item', 'Item', 'Rate Info']] as const) {
    await ui.search(app, search);
    if (!(await openRowConfigure(app, row))) continue;
    await app.sleep(1.5);
    if (inner) {
      const innerRows = page.locator(`xpath=(//ngb-modal-window)[last()]//div[contains(@class,'row')][contains(normalize-space(.),'Rate')][.//button[normalize-space()='Configure']]//button[normalize-space()='Configure']`);
      if (await innerRows.count()) { await innerRows.first().click(); await app.sleep(2); }
    }
    let en = '';
    if (!(await mark())) { en = await enable(); }
    if (await mark()) return { how: `${row}${inner ? ` > ${inner}` : ''} Configure`, enabledByUs: en ? 'Yes' : '' };
    await closeWindow(app);
    await closeWindow(app);
  }
  await closeNoSave(app);
  throw new Error('SELECTOR: the Rate-B caption box was not found in the Control Room (rows Rate Info / Rate / Item Master tried)');
}

export const RATEB = '[data-mb-rateb="1"]';

/**
 * Type `text` into the marked Rate-B caption box. Select-all and type over it: the box must never be empty, because
 * the window puts the default caption back into an empty box (KB rateinfo-setting.ts renameChanges) - live 22-Dec-2026
 * fill('') + typing gave "Rate BWholesale". The value is read back.
 */
export async function typeRateB(app: App, text: string): Promise<void> {
  const box = app.page.locator(RATEB).first();
  await box.click();
  await box.press('Control+a');
  await box.pressSequentially(text, { delay: 40 });
  await app.sleep(0.5);
  if ((await box.inputValue()) !== text) {
    await box.press('Control+a');
    await box.pressSequentially(text, { delay: 60 });
  }
  await box.press('Tab');
  await app.sleep(1);
  const got = await box.inputValue();
  if (got !== text) throw new Error(`SELECTOR: the Rate-B caption box shows ${JSON.stringify(got)} after typing ${JSON.stringify(text)}`);
  await app.note(`Rate-B caption typed: ${JSON.stringify(got)}`);
}

/** Rate-B off in the open Rate Info window (the select of the Rate-B row), when it is on. */
export async function rateBOff(app: App): Promise<boolean> {
  const css = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].pop();
    if (!m) return '';
    const sel = [...m.querySelectorAll('select')].find((x) => { const r = x.closest('.row, tr, .form-group') as HTMLElement | null; return !!r && /rate[- ]?b\b/i.test(r.innerText || ''); }) as HTMLSelectElement | undefined;
    if (!sel) return '';
    sel.setAttribute('data-mb-ratebsel', '1');
    return sel.options[sel.selectedIndex]?.text.trim() === 'Yes' ? '[data-mb-ratebsel="1"]' : '';
  });
  if (!css) return false;
  await app.select(css, 'No', { insideModal: true, note: 'Rate-B off' });
  await app.sleep(1);
  return true;
}

/**
 * Save a change made in a Control Room sub-window (Rate Info, Expiry & MFG, ...): the window's own Esc (it asks
 * 'Save Changes ?' itself when something changed - KB txn-expiry-setting.ts hotkeys), then the Control Room's
 * Esc > 'Save Changes ?' > Save > 'page need to refresh' > OK. Returns whether a save went through (false: no
 * 'Save Changes ?' came anywhere and the Control Room closed - nothing was offered for saving).
 */
export async function saveSubWindow(app: App, shot: string): Promise<boolean> {
  const topIsSub = async () => app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length);
    const top = ms.pop();
    return !!top && !top.querySelector('#ddl5097') && !/Save Changes \?/.test((top as HTMLElement).innerText || '');
  });
  const crOpen = async () => app.page.locator('select#ddl5097').isVisible().catch(() => false);
  for (let i = 0; i < 6; i++) {
    if (await os.seen(app, 'Save Changes ?')) {
      await app.click(ui.SAVE_BTN, { insideModal: true, note: "'Save Changes ?' > Save" });
      if (await sawWithin(app, 'page need to refresh', 12000)) {
        await app.screenshot(shot);
        await app.click(ui.OK_BTN, { insideModal: true });
        await app.sleep(8);
        return true;
      }
      continue;
    }
    if (await topIsSub()) {
      await app.press('Escape', { note: 'Esc on the settings window' });
      await sawWithin(app, 'Save Changes ?', 2500);
      continue;
    }
    if (await crOpen()) {
      await app.press('Escape', { note: 'Esc on the Control Room' });
      await sawWithin(app, 'Save Changes ?', 8000);
      continue;
    }
    break;
  }
  await app.note("no 'Save Changes ?' came: the Control Room closed without offering a save");
  return false;
}

/** Close the caption window(s) and save the Control Room (see saveSubWindow). Returns whether it saved. */
export async function saveFromWindow(app: App, shot: string): Promise<boolean> {
  return saveSubWindow(app, shot);
}

/** Read the Rate-B caption now (opens and closes the window without saving). */
export async function readRateB(app: App): Promise<string> {
  await openRateB(app);
  const v = await app.page.locator(RATEB).first().inputValue();
  for (let i = 0; i < 3 && (await app.page.locator('ngb-modal-window:visible').count()) && !(await os.seen(app, 'Save Changes ?')); i++) await closeWindow(app);
  await closeNoSave(app);
  return v;
}

/** A second tab of the same login (same browser context), on the dashboard, driven by its own App. */
export async function secondTab(app: App): Promise<App> {
  const p = await app.page.context().newPage();
  p.setDefaultTimeout(settings.TIMEOUT);
  await p.goto(`${settings.BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(8000);
  // the company is chosen per tab: a new tab of the same login shows no company header (live 22-Dec-2026, FE_CR_040/046
  // refused by the QA guard: 'the open company is (none)') - open the same company in it
  const co = String(app.vars._company || '');
  if (co && (await qaCo.current(p)) !== co) {
    await qaCo.switchCompany(p, co, true).catch(() => undefined);
    await p.waitForTimeout(3000);
  }
  const b = new App(p, app.testInfo);
  (b.vars as Record<string, unknown>)._company = app.vars._company;
  const blocked = await p.getByText(/already open|another tab|multiple tab|open in another tab\/window/i).first().isVisible().catch(() => false);
  if (blocked) throw new Error(`the app does not allow a second tab of the same login: ${(await p.locator('body').innerText()).slice(0, 200)}`);
  return b;
}

export { expect };
