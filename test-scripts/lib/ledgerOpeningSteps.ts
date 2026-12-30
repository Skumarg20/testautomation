/**
 * Steps for the sheet "Ledger opening MBC-18465" (D:\Ledger opening MBC-18465.xlsx, specs masters/TC_LOB_001..010):
 * a party ledger with Balancing Method = Bill By Bill and an opening balance must not save without bill-wise details.
 *
 * Live facts (probes PROBE_LEDGER_OB, 28-Dec-2026, books6, login ajay, QA GST Billing General):
 * - Alt+L (Ledger Master) > F2 opens the PAGE "Create Party" (route /partymaster/action/create, not a window).
 *   #ddlBalancingMethod options are Angular ngValue ("0: 1" = Bill By Bill, "1: 3" = On Account): chosen by label.
 *   Default Bill By Bill, #ddlIsDebitCredit Dr.
 * - F10 with Bill By Bill + an opening and no bill rows shows NO message: the bill-wise window "Opening Balance" opens
 *   with one row filled by the app (Date = FY start 01-04-2026, Bill No empty, Bill Value = the opening, Dr/Cr).
 *   createledger.component.ts saveLedger: when the bill rows do not match the opening it calls addOpeningBalance(true)
 *   and returns (no alert in the code either).
 * - The window's grid cells have col-ids dDate, BillNo, Days, BillValue, DebitOrCredit, BalanceAmount,
 *   DebitOrCreditBalAmt, Remark; the date cell is in edit mode when it opens; Esc closes the whole window.
 * - After "Record Saved Successfully." the Create Party page stays open and is cleared.
 * - Ledger Master list: search box placeholder "Search here.." (not #controlRoomSearchField), rows col-id LedgerName,
 *   row edit button Grideditbtn* opens "Modify Party".
 */
import { expect } from './fixtures';
import type { App } from './app';
import * as os from './outstandingSteps';

export const COMPANY = os.COMPANY;
export const num = os.num;
const SEARCH = 'input[placeholder="Search here.."]:not(#controlRoomSearchField) >> visible=true';
const WIN = 'xpath=(//ngb-modal-window)[last()]';
const OB_WIN = 'xpath=//ngb-modal-window[.//*[normalize-space()="Opening Balance"]]';

/** A fresh ledger name for case `nnn`: QA_LOB_<nnn>_<ddHHmmss>. */
export const ledgerName = (nnn: string) => os.freshName(`QA_LOB_${nnn}`);

export type Note = { kind: string; text: string };
/** Toasts (.notifier__notification) and alert windows shown from now on (kind = success / warning / error / window). */
export function watchNotes(app: App): () => Promise<Note[]> {
  const page = app.page;
  const armed = page.evaluate(() => {
    const w = window as unknown as { __lobN?: { kind: string; text: string }[]; __lobO?: MutationObserver };
    document.querySelectorAll('.notifier__notification').forEach((e) => e.setAttribute('data-lobold', '1'));
    w.__lobN = [];
    w.__lobO?.disconnect();
    const grab = () => document.querySelectorAll('.notifier__notification:not([data-lobold])').forEach((e) => {
      const text = ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const kind = (/notifier__notification--(\w+)/.exec(String(e.className)) || [])[1] || '';
      if (text && !w.__lobN!.some((x) => x.text === text)) w.__lobN!.push({ kind, text });
    });
    w.__lobO = new MutationObserver(grab);
    w.__lobO.observe(document.body, { childList: true, subtree: true });
  }).catch(() => undefined);
  return async () => {
    await armed;
    return (await page.evaluate(() => (window as unknown as { __lobN?: { kind: string; text: string }[] }).__lobN || []).catch(() => [])) as Note[];
  };
}

/** Text of the open windows other than the Opening Balance window (an alert can be a window, not a toast). */
export async function alertWindowsText(app: App): Promise<string> {
  const all = await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]);
  return all.filter((t) => !/^\s*Opening Balance\b/.test(t)).join(' | ').replace(/\s+/g, ' ').trim();
}

/** Ledger Master (Alt+L) > F2: the "Create Party" page is open. */
export async function openCreateLedger(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+L', { note: 'Ledger Master (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(2.5);
}

/** Party Name, Account Group Sundry Debtors (default), Station Others, a test mobile number. */
export async function fillParty(app: App, name: string): Promise<void> {
  await app.fill('#txtlegername', name, { insideModal: true, note: `Party Name ${name}` });
  // live 28-Dec-2026 (TC_LOB_010 run 1): the form opened with another group (the one used last on this login,
  // QA_PLG_Debtor_Sub of another sheet), so Sundry Debtors is chosen explicitly in the type-ahead when it is not shown
  const grp = async () => (await app.page.locator('#drpAccountGroup').first().inputValue().catch(() => '')).trim();
  for (let t = 0; t < 2 && (await grp()) !== 'Sundry Debtors' && !app.failed; t++) {
    await app.click('#drpAccountGroup', { insideModal: true, note: 'Account Group' });
    await app.press('Control+a', { target: '#drpAccountGroup' });
    for (const k of 'Sundry Deb') await app.press(k === ' ' ? 'Space' : k);
    await app.sleep(2.5);
    await app.click('xpath=(//*[@role="option" or self::li or self::button or self::a][normalize-space()="Sundry Debtors"])[1]', { insideModal: true, note: 'Account Group Sundry Debtors' });
    await app.sleep(1);
  }
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (a party ledger)' });
  await app.click('#ddlstation', { insideModal: true, note: 'Station' });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
  await app.fill('#txtMobile', `9${String(Date.now()).slice(-9)}`, { insideModal: true, note: 'Mobile No. 1 (a test number, mandatory)' });
}

/** Balancing Method = `label` ('Bill By Bill' or 'On Account'), read back. */
export async function setBalancing(app: App, label: 'Bill By Bill' | 'On Account'): Promise<void> {
  await app.select('#ddlBalancingMethod', label, { insideModal: true, note: `Balancing Method = ${label}` });
  await app.sleep(1);
  await app.assertValue('#ddlBalancingMethod', label, { note: `Balancing Method shows ${label}` });
}

/** Opening Balance = `amount` and Dr/Cr = `drcr` (typed, then the cursor is put in Credit Days; no Enter, so no window). */
export async function setOpening(app: App, amount: number, drcr: 'Dr' | 'Cr' = 'Dr'): Promise<void> {
  await app.click('#txtOpeningBalance', { insideModal: true, note: 'Opening Balance' });
  await app.press('Control+a', { target: '#txtOpeningBalance' });
  await app.fill('#txtOpeningBalance', amount, { insideModal: true, note: `Opening Balance ${amount}` });
  await app.select('#ddlIsDebitCredit', drcr, { insideModal: true, note: `Dr/Cr = ${drcr}` });
  await app.click('#txtCreditDays', { insideModal: true, note: 'leave the opening box (Credit Days)' });
  await app.sleep(1);
  if (app.failed) return;
  const v = os.num(await app.page.locator('#txtOpeningBalance').inputValue().catch(() => ''));
  expect(v, `Opening Balance shows ${amount}`).toBe(amount);
}

/** F10 on the Create Party page (cursor in Mobile No. first). */
export async function pressSave(app: App): Promise<void> {
  await app.click('#txtMobile', { insideModal: true, note: 'cursor in the form' });
  await app.press('F10', { note: 'F10 Save the ledger' });
  await app.sleep(3.5);
}

export const obWindowOpen = async (app: App): Promise<boolean> =>
  (await app.page.locator(`${OB_WIN} >> visible=true`).count()) > 0;

export type ObRow = { date: string; billNo: string; billValue: string; drcr: string; balance: string };
/** The rows of the open Opening Balance window that have a Bill Value. */
export async function obRows(app: App): Promise<ObRow[]> {
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return [];
    const idx = [...new Set([...m.querySelectorAll('[row-index]')].map((r) => r.getAttribute('row-index') || ''))];
    const cellOf = (i: string, col: string) => {
      const c = m.querySelector(`[row-index="${i}"] [col-id="${col}"]`) as HTMLElement | null;
      if (!c) return '';
      const inp = c.querySelector('input') as HTMLInputElement | null;
      return (inp ? inp.value : c.innerText || '').trim();
    };
    return idx.map((i) => ({ date: cellOf(i, 'dDate'), billNo: cellOf(i, 'BillNo'), billValue: cellOf(i, 'BillValue'),
      drcr: cellOf(i, 'DebitOrCredit'), balance: cellOf(i, 'BalanceAmount') })).filter((r) => r.billValue && r.billValue !== '0.00');
  });
}

/** The window's footer figures: "Balance : ₹ x Dr" and "Bill Value Total : ₹ y Dr". */
export async function obFooter(app: App): Promise<{ balance: string; total: string }> {
  const t = ((await app.page.locator(WIN).innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
  return { balance: (/Balance\s*:\s*₹?\s*([\d,.]+\s*(?:Dr|Cr)?)/.exec(t) || [])[1] || '', total: (/Bill Value Total\s*:\s*₹?\s*([\d,.]+\s*(?:Dr|Cr)?)/.exec(t) || [])[1] || '' };
}

/** Type `value` into cell `colId` of row `row` of the Opening Balance grid (double-click, Ctrl+A, type, Enter). */
export async function obCell(app: App, row: number, colId: string, value: string | number): Promise<void> {
  const cell = `xpath=((//ngb-modal-window)[last()]//div[@row-index="${row}"]//div[@col-id="${colId}"])[1]`;
  await app.dblclick(cell, { insideModal: true, note: `row ${row + 1} ${colId}` });
  await app.sleep(0.8);
  const input = `${cell}//input`;
  await app.press('Control+a', { target: input });
  await app.fill(input, value, { insideModal: true, note: `${colId} = ${value}` });
  await app.press('Enter', { target: input });
  await app.sleep(1);
}

/** The window's Save button (F10 Save). */
export async function obSave(app: App): Promise<void> {
  await app.click(`${OB_WIN}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Opening Balance: Save (F10)' });
  await app.sleep(2.5);
}

/** Close the Opening Balance window with its x (nothing saved in it). */
export async function obClose(app: App): Promise<void> {
  await app.click(`xpath=(//ngb-modal-window[.//*[normalize-space()="Opening Balance"]]//*[contains(@class,"close") or normalize-space()="×"])[1]`,
    { insideModal: true, note: 'Close the Opening Balance window (x)' });
  await app.sleep(1.5);
}

/** OK / Yes of an alert window, when one is open. */
export async function okAlert(app: App): Promise<void> {
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Yes"]',
    { insideModal: true, optional: true, timeoutMs: 3000, note: 'OK the alert (when there is one)' });
  await app.sleep(1);
}

/** Leave the Create Party page without saving (windows closed first, Esc, Yes when it asks), back to the dashboard. */
export async function leaveForm(app: App): Promise<void> {
  for (let i = 0; i < 3 && (await app.page.locator('ngb-modal-window:visible').count()); i++) {
    await okAlert(app);
    if (await obWindowOpen(app)) await obClose(app);
  }
  await app.press('Escape', { note: 'Esc: leave the form' });
  await app.sleep(1.5);
  await app.click('#btnYes >> visible=true', { optional: true, timeoutMs: 3000, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1);
  await os.home(app);
}

/** Ledger Master (Alt+L), search `name`: the number of rows whose Ledger Name is exactly `name`. */
export async function ledgerRows(app: App, name: string): Promise<number> {
  await os.home(app);
  await app.press('Alt+L', { note: 'Ledger Master (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3.5);
  const n = await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`).count();
  await app.note(`Ledger Master rows named ${name}: ${n}`);
  return n;
}

export type Saved = { method: string; opening: number; drcr: string };
/**
 * Ledger Master > search `name` > Edit: reads Balancing Method, Opening Balance, Dr/Cr of "Modify Party"; leaves without
 * saving. (Live 28-Dec-2026, TC_LOB_002: in Modify Party, Enter on the opening / Dr/Cr box did NOT open the bill-wise
 * window, so the saved bills are read from the Outstanding report instead: savedBills.)
 */
export async function readSaved(app: App, name: string): Promise<Saved> {
  if (!(await ledgerRows(app, name))) throw new Error(`${name} is not in Ledger Master`);
  const row = `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;
  await app.click(row, { note: `Ledger ${name}` });
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(3);
  const p = app.page;
  const text = (sel: string) => p.locator(sel).first().evaluate((e: HTMLSelectElement) => e.options[e.selectedIndex]?.text?.trim() || '').catch(() => '');
  const s: Saved = { method: await text('#ddlBalancingMethod'), opening: os.num(await p.locator('#txtOpeningBalance').inputValue().catch(() => '')),
    drcr: await text('#ddlIsDebitCredit') };
  await app.note(`Saved ${name}: ${JSON.stringify(s)}`);
  await leaveForm(app);
  return s;
}

/** The party's bill-wise lines in Outstanding Receivable (Alt+O > party > Enter), live-proven os.outstanding. */
export async function savedBills(app: App, name: string): Promise<os.OsReport> {
  const r = await os.outstanding(app, name, `outstanding_${name}`);
  await app.note(`Outstanding of ${name}: listed=${r.listed}, balance '${r.balance}', rows ${JSON.stringify(r.rows)}`);
  await os.home(app);
  return r;
}

/**
 * Open the bill-wise Opening Balance window the normal way: Enter on the Dr/Cr box (live 17-Dec-2026, FE_OS_070:
 * Enter on #txtOpeningBalance only moves to Dr/Cr; Enter on Dr/Cr opens the window).
 */
export async function openObWindow(app: App): Promise<void> {
  await app.click('#txtOpeningBalance', { insideModal: true, note: 'Opening Balance box' });
  await app.press('Enter', { target: '#txtOpeningBalance', note: 'Enter: to Dr/Cr' });
  await app.sleep(1);
  for (let t = 0; t < 3 && !(await obWindowOpen(app)); t++) {
    await app.press('Enter', { note: 'Enter on Dr/Cr: bill-wise Opening Balance window' });
    await app.sleep(2);
  }
  if (app.failed) return;
  expect(await obWindowOpen(app), 'the bill-wise Opening Balance window opens').toBe(true);
}

export type SaveOutcome = { saved: boolean; messages: Note[]; alert: string; obWindow: boolean };
/** What one F10 on the ledger did: saved (success toast), the other messages, alert windows, the bill-wise window. */
export async function saveAndRead(app: App, shot: string): Promise<SaveOutcome> {
  const notes = watchNotes(app);
  await pressSave(app);
  await app.sleep(1.5);
  const all = await notes();
  const o: SaveOutcome = {
    saved: all.some((n) => /Saved Successfully/i.test(n.text)),
    messages: all.filter((n) => !/Saved Successfully|internet connection is very slow/i.test(n.text)),
    alert: await alertWindowsText(app),
    obWindow: await obWindowOpen(app),
  };
  await app.screenshot(shot);
  await app.note(`After F10: saved=${o.saved}; messages=${JSON.stringify(o.messages)}; alert window='${o.alert}'; Opening Balance window open=${o.obWindow}`);
  if (o.obWindow) await app.note(`Opening Balance window rows (filled by the app): ${JSON.stringify(await obRows(app))}; footer ${JSON.stringify(await obFooter(app))}`);
  return o;
}

/** The validation text an outcome showed (warning / error toasts and alert windows), '' when none. */
export const validationText = (o: SaveOutcome): string =>
  [...o.messages.filter((n) => n.kind !== 'success').map((n) => n.text), o.alert].filter(Boolean).join(' | ');
