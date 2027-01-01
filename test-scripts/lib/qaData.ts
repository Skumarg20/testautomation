/**
 * The QA test data of a QA company, made before the tests run (24-Dec-2026). The owner's rule: when a new login or
 * environment does not have the data the test cases use, that data is created FIRST, then the tests run, and the
 * tester is told what was made.
 *
 * The catalogue is test-scripts/lib/qa_data.json (items with their Tax Category, rates and stock; ledgers with their
 * group, GST registration and state; agencies). needed(specText) gives the catalogue names a script uses;
 * ensureQaData(app, names) checks them in the open company and creates each one that is missing. A record that
 * cannot be made is reported with its reason and the next one is tried. What is already there is never changed,
 * except an item's Tax Category, which is set back to the catalogue's (the scripts' numbers depend on it).
 *
 * Screens as seen live on books1 (24-Dec-2026): Item List (Alt+I, 'Search here..', rows col-id Product), Ledger Master
 * (Alt+L, rows col-id LedgerName), Create Ledger (F2): #txtlegername, #drpAccountGroup (type-ahead), #ddlstation,
 * #ddlStateLinkID (type-ahead, the company's state by default), #ddlLedgerType (Registered / Composition /
 * Unregistered / SEZ), #txtGSTNo, #txtPANNo, #txtMobile (mandatory in QA companies).
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { App } from './app';
import { LIB_DIR } from './config';

export interface ItemSpec { tax: string; mrp: number; rateA: number; stock: number }
export interface LedgerSpec { group: string; type?: 'Registered' | 'Unregistered'; state?: string }
/** Setup that is not a record (1-Jan-2027): a company default, found in a script by its `usedBy` pattern. */
export interface ConfigSpec { what: string; kind: 'default-template'; doc: string; usedBy: string }
interface Catalogue {
  items: Record<string, ItemSpec>; ledgers: Record<string, LedgerSpec>; agencies: string[]; states: Record<string, string>;
  config?: Record<string, ConfigSpec>;
}

let CAT: Catalogue | null = null;
export function catalogue(): Catalogue {
  if (!CAT) CAT = JSON.parse(fs.readFileSync(path.join(LIB_DIR, 'qa_data.json'), 'utf-8')) as Catalogue;
  return CAT;
}

export function kindOf(name: string): 'item' | 'ledger' | 'agency' | 'config' | '' {
  const c = catalogue();
  if (c.items[name]) return 'item';
  if (c.ledgers[name]) return 'ledger';
  if (c.agencies.includes(name)) return 'agency';
  if (c.config?.[name]) return 'config';
  return '';
}

/** Catalogue names that a script's text uses, as whole names (QA_Item_GST12 is not QA_Item_GST12_x), and the setup
 *  entries (config) whose `usedBy` pattern the script matches (e.g. it reads the company's default template). */
export function needed(text: string): string[] {
  const c = catalogue();
  const all = [...Object.keys(c.items), ...Object.keys(c.ledgers), ...c.agencies];
  const records = all.filter((n) => new RegExp(`(^|[^A-Za-z0-9_])${n}(?![A-Za-z0-9_])`).test(text));
  const setup = Object.entries(c.config ?? {}).filter(([, s]) => new RegExp(s.usedBy).test(text)).map(([n]) => n);
  return [...records, ...setup];
}

/** Order: setup entries, suppliers (the stock purchase needs QA_Supplier_Reg), the other ledgers, agencies, items. */
export function ordered(names: string[]): string[] {
  const rank = (n: string) => (kindOf(n) === 'config' ? -1 : n === 'QA_Supplier_Reg' ? 0 : kindOf(n) === 'ledger' ? 1 : kindOf(n) === 'agency' ? 2 : 3);
  return [...new Set(names)].filter((n) => kindOf(n)).sort((a, b) => rank(a) - rank(b));
}

/** A test PAN made from the name (4 letters, 4 digits, 1 letter; 4th letter C = company), never a real one. */
export function testPan(name: string): string {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let h = 7;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `AAQC${A[h % 26]}${String(h % 10000).padStart(4, '0')}${A[(h >>> 5) % 26]}`;
}

async function home(app: App): Promise<void> {
  await app.press('Alt+h', { note: 'Dashboard' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** After a record failed: close what is open (no save) and go to the dashboard. */
async function recover(app: App): Promise<void> {
  app.forgetFailure();
  for (let i = 0; i < 3; i++) {
    await app.page.keyboard.press('Escape').catch(() => undefined);
    await app.page.waitForTimeout(700);
    const yes = app.page.locator('#btnYes:visible').first();
    if (await yes.isVisible().catch(() => false)) await yes.click().catch(() => undefined);
    await app.page.waitForTimeout(500);
  }
  await app.page.keyboard.press('Alt+h').catch(() => undefined);
  await app.page.waitForTimeout(1500);
  const yes = app.page.locator('#btnYes:visible').first();
  if (await yes.isVisible().catch(() => false)) await yes.click().catch(() => undefined);
  await app.page.waitForTimeout(1500);
}

const rowsOf = (app: App, col: string) => app.page.evaluate((c) => [...document.querySelectorAll(`div[role="row"] div[col-id="${c}"]`)]
  .map((e) => (e.textContent || '').trim()).filter(Boolean), col).catch(() => [] as string[]);

/** Is `name` in the open list (search box 'Search here..', rows col-id `col`)? Searched by its own name. */
async function inList(app: App, name: string, col: string): Promise<boolean> {
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  // the list filters a moment after typing: found as soon as the row shows; missing once the rows stayed the same
  // for 3 reads in a row after the first 3 s
  let last = '', same = 0;
  for (let t = 0; t < 12; t++) {
    await app.sleep(1);
    const r = await rowsOf(app, col);
    if (r.includes(name)) return true;
    const k = r.join('|');
    same = k === last ? same + 1 : 0;
    last = k;
    if (t >= 3 && same >= 2) return false;
  }
  return false;
}

/** The QA names of `names` that are in this company: one look at Item List and Ledger Master (search QA_). */
export async function present(app: App, names: string[]): Promise<Set<string>> {
  const got = new Set<string>();
  const items = names.filter((n) => kindOf(n) === 'item');
  const ledgers = names.filter((n) => kindOf(n) === 'ledger');
  if (items.length) {
    await home(app);
    await app.press('Alt+i', { note: 'Item List' });
    await app.waitText('Item List');
    await app.sleep(2);
    for (const n of items) if (await inList(app, n, 'Product')) got.add(n);
  }
  if (ledgers.length) {
    await home(app);
    await app.press('Alt+L', { note: 'Ledger Master' });
    await app.waitText('Ledger Master');
    await app.sleep(2);
    for (const n of ledgers) if (await inList(app, n, 'LedgerName')) got.add(n);
  }
  await home(app);
  return got;
}

/** Type-ahead box `sel`: type `text`, take the option whose text is exactly `want`. */
async function typeAhead(app: App, sel: string, text: string, want: string, note: string): Promise<void> {
  const now = (await app.page.locator(sel).first().inputValue().catch(() => '')).trim();
  if (now === want) return;
  await app.click(sel, { insideModal: true, note });
  await app.press('Control+a', { target: sel });
  await app.fill(sel, text, { insideModal: true, note: `${note}: ${want}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a or self::div or self::span or self::mat-option][normalize-space()="${want}"]`,
    { note: `Pick ${want}` });
  await app.sleep(1);
  await app.assertValue(sel, want, { note: `${note} is ${want}` });
}

/**
 * Box `sel` holds exactly `value`. Live 24-Dec-2026 (books1, a login with 84 companies): typed keys were dropped on a
 * slow page (GSTIN '0', PAN 'A', Mobile '1689') and the save was refused. The value is typed, read back, and set in
 * one go when it is not all there; then it must read back whole.
 */
async function setBox(app: App, sel: string, value: string, note: string): Promise<void> {
  const box = app.page.locator(sel).first();
  const now = async () => (await box.inputValue().catch(() => '')).replace(/\s+/g, '');
  await app.click(sel, { note });
  await app.press('Control+a', { target: sel });
  await app.fill(sel, value, { note: `${note}: ${value}` });
  for (let t = 0; t < 3 && (await now()) !== value; t++) {
    await app.sleep(1.5);
    if ((await now()) === value) break;
    await box.fill('');
    await box.fill(value);
    await box.dispatchEvent('input').catch(() => undefined);
    await box.dispatchEvent('change').catch(() => undefined);
    await app.sleep(1);
  }
  await app.press('Tab', { target: sel });
  await app.sleep(1);
  if ((await now()) !== value) throw new Error(`${note} would not take ${value} (it shows '${await now()}')`);
}

/** The input after the label `label` (exact text), when it is on the screen. */
const afterLabel = (label: string) => `xpath=(//*[normalize-space(text())="${label}"]/following::input[not(@type="hidden")][1])[1]`;

/** Ledger Master > Create (F2): one QA ledger as the catalogue says. */
async function createLedger(app: App, name: string, s: LedgerSpec): Promise<void> {
  const c = catalogue();
  await home(app);
  await app.press('Alt+L', { note: 'Ledger Master' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Ledger (F2)' });
  await app.waitText('Create Ledger');
  await app.sleep(2.5);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await typeAhead(app, '#drpAccountGroup', s.group.slice(0, 8), s.group, 'Account Group');
  if (await app.page.locator('#ddlstation:visible').count()) {
    await typeAhead(app, '#ddlstation', 'Oth', 'Others', 'Station');
  }
  const state = s.state ? c.states[s.state] : '';
  if (state && (await app.page.locator('#ddlStateLinkID:visible').count())) {
    await typeAhead(app, '#ddlStateLinkID', state.slice(0, 5), state, 'State');
  }
  if (s.type && (await app.page.locator('#ddlLedgerType:visible').count())) {
    await app.select('#ddlLedgerType', s.type, { note: `Ledger Type ${s.type}` });
    await app.sleep(1.5);
    if (s.type === 'Registered') {
      const { gstin } = await import('./testData');
      const g = gstin(s.state || '09', testPan(name));
      await setBox(app, '#txtGSTNo', g, `GSTIN (test GSTIN, state ${s.state})`);
      await app.sleep(1.5);
      const pan = app.page.locator('#txtPANNo:visible').first();
      if ((await pan.count()) && (await pan.inputValue().catch(() => '')).trim() !== testPan(name)) {
        await setBox(app, '#txtPANNo', testPan(name), 'PAN');
      }
    }
  }
  if (await app.page.locator('#txtMobile:visible').count()) {
    const v = (await app.page.locator('#txtMobile').first().inputValue().catch(() => '')).replace(/\D/g, '');
    if (v.length !== 10) await setBox(app, '#txtMobile', `9${String(Date.now()).slice(-9)}`, 'Mobile No. 1 (a test number)');
  }
  // a bank ledger asks for its Account No. (mandatory): a test number
  const acc = app.page.locator(`${afterLabel('Account No')}`).first();
  if (/bank/i.test(s.group) && (await acc.isVisible().catch(() => false)) && !(await acc.inputValue().catch(() => '')).trim()) {
    await setBox(app, afterLabel('Account No'), `9990${String(Date.now()).slice(-8)}`, 'Account No (a test number)');
  }
  await app.press('F10', { target: '#txtlegername', note: 'F10 Save the ledger' });
  await app.waitText('Record Saved Successfully', { note: `${name} saved` });
  await app.sleep(2);
  await app.press('Escape', { optional: true, note: 'Close Create Ledger' });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await home(app);
}

/** One stock purchase of `qty` x `item` at rate 50 from QA_Supplier_Reg, bill 'QA-DATA-<item>'; a batch when asked. */
async function buyStock(app: App, item: string, qty: number): Promise<void> {
  const pur = await import('./purchaseSteps');
  const td = await import('./testData');
  await app.note(`TEST DATA: buying ${qty} of ${item} (stock for the tests)`);
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, 'QA_Supplier_Reg');
  await pur.billHeader(app, `QA-DATA-${item.replace(/^QA_Item_/, '')}`.slice(0, 16));
  const ready = async () => await app.page.locator('#txt-itemLinkID-0').first().isVisible().catch(() => false)
    || await app.page.getByText('Select Item').first().isVisible().catch(() => false);
  if (!(await ready())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Line 1: Product cell' });
    await app.sleep(1.5);
    if (!(await ready())) { await app.press('Enter', { note: 'Enter on the Product cell' }); await app.sleep(1.5); }
  }
  await pur.pickItem(app, item);
  if (await app.page.locator('#txt-batchLinkID-0:visible').count()) {
    await pur.newBatch(app, 'QA_STK');
    await pur.expiry(app, '1230', 'Enter');
  }
  await pur.cell(app, 'quantity', qty);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', 50);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
  if (await app.page.getByText('Batch Details').first().isVisible().catch(() => false)) {
    for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Close the batch window' });
  }
  await app.sleep(1.5);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
}

/**
 * The item's Tax Category is `tax` (testData.ensureItemTax). A company without GST has no Tax Category box: the
 * item is kept as it is there (returns 'none'). Returns 'set' when it was changed now.
 */
async function setTax(app: App, name: string, tax: string): Promise<'same' | 'set' | 'none'> {
  const td = await import('./testData');
  try {
    const changed = await td.ensureItemTax(app, name, tax);
    if (app.pendingFailure) throw app.pendingFailure;
    return changed ? 'set' : 'same';
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    if (/taxxCategory|Tax Category/i.test(msg) && !(await app.page.locator('#taxxCategory').count().catch(() => 0))) {
      await recover(app);
      await app.note(`TEST DATA: ${name}: this company has no Tax Category box (no GST): the item is kept without one`);
      return 'none';
    }
    throw e;
  }
}

async function createItem(app: App, name: string, s: ItemSpec): Promise<void> {
  const td = await import('./testData');
  const made = await td.ensureItem(app, name, 'Others', { mrp: s.mrp || undefined, rateA: s.rateA || undefined, tax: false });
  if (app.pendingFailure) throw app.pendingFailure;
  await setTax(app, name, s.tax);
  if (made && s.stock > 0) {
    await buyStock(app, name, s.stock);
    const n = await td.itemStock(app, name);
    if (n !== null && n <= 0) throw new Error(`${name} was created but its stock purchase did not save (stock ${n})`);
  }
}

export interface DataResult { have: string[]; created: string[]; failed: Record<string, string>; unknown: string[] }

/**
 * Make sure `names` are in the open QA company: what is there is kept, what is missing is created. `say` gets one
 * plain line per record for the tester. Never throws for one record: its reason goes to `failed`.
 */
export async function ensureQaData(app: App, names: string[], say: (m: string) => void, onChange?: (r: DataResult) => void): Promise<DataResult> {
  const all = ordered(names);
  const res: DataResult = { have: [], created: [], failed: {}, unknown: names.filter((n) => !kindOf(n)) };
  if (!all.length) return res;
  // setup entries first (1-Jan-2027): each is checked and, when missing, set on its own screen
  for (const n of all.filter((x) => kindOf(x) === 'config')) {
    const s = catalogue().config![n];
    try {
      const tpl = await import('./invoiceTemplateSteps');
      const got = await tpl.ensureDefaultTemplate(app, s.doc);
      if (app.pendingFailure) throw app.pendingFailure;
      (got === 'there' ? res.have : res.created).push(n);
      say(got === 'there' ? `${s.what}: already there` : `${s.what}: was missing, set now`);
    } catch (e) {
      const why = String((e as Error)?.message ?? e).replace(/\s+/g, ' ').trim().slice(0, 300);
      res.failed[n] = why;
      say(`${s.what} could not be set: ${why}`);
      await recover(app);
    }
    onChange?.(res);
  }
  const want = all.filter((x) => kindOf(x) !== 'config');
  if (!want.length) return res;
  say(`Checking ${want.length} test data record(s): ${want.join(', ')}`);
  const there = await present(app, want);
  res.have = want.filter((n) => there.has(n));
  const missing = want.filter((n) => !there.has(n));
  say(res.have.length ? `Already there: ${res.have.join(', ')}` : 'None of them is there yet');
  // items that are there: their Tax Category is set back to the catalogue's when someone changed it
  for (const n of res.have.filter((x) => kindOf(x) === 'item')) {
    try {
      if ((await setTax(app, n, catalogue().items[n].tax)) === 'set') say(`${n}: someone had changed its Tax Category; set back to ${catalogue().items[n].tax}`);
    } catch (e) {
      say(`${n}: its Tax Category could not be checked (${String((e as Error)?.message ?? e).split('\n')[0].slice(0, 160)})`);
      await recover(app);
    }
  }
  onChange?.(res);
  for (const n of missing) {
    const k = kindOf(n);
    say(`Creating ${n} (${k === 'item' ? `item, ${catalogue().items[n].tax}${catalogue().items[n].stock ? `, stock ${catalogue().items[n].stock}` : ''}`
      : k === 'ledger' ? `${catalogue().ledgers[n].group}${catalogue().ledgers[n].type ? ', ' + catalogue().ledgers[n].type : ''}` : 'agency'})…`);
    try {
      if (k === 'item') await createItem(app, n, catalogue().items[n]);
      else if (k === 'ledger') await createLedger(app, n, catalogue().ledgers[n]);
      else {
        const ors = await import('./outstandingReportSteps');
        await ors.ensureAgency(app, n);
      }
      if (app.pendingFailure) throw app.pendingFailure;
      res.created.push(n);
      say(`${n} created`);
    } catch (e) {
      const why = String((e as Error)?.message ?? e).replace(/\s+/g, ' ').trim().slice(0, 300);
      res.failed[n] = why;
      say(`${n} could not be created: ${why}`);
      await app.page.screenshot({ path: path.join(process.env.STUDIO_DIRECT_OUT || 'test-results', `data_failed_${n}.png`) }).catch(() => undefined);
      await recover(app);
    }
    onChange?.(res);
  }
  return res;
}
