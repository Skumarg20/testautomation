// TC_CMAS_182: Deleting a currency used by a ledger is not checked   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run):
//  - currency QA_Dollar_<time> (Symbol Q$, ISO Q<ddHHmmss>, Sub Name Cent) with exchange rate 80 (Exchange Rate grid);
//  - a NEW debtor QA_Party_CMAS_182_<time> (the sheet's 'QA_ ledger, e.g. QA_Party_Interstate'), made from Select Party
//    of a sale bill left unsaved (lib/outstandingMoreSteps.newParty), whose Currency is set to that currency in Modify Party.
// Data notes: company QA Billing General (the sheet's). Currency form/grid ids from backend/knowledge/extra/accounts_more.yaml.
// TODO live: the ledger's Currency box has no known id; it is found by its caption 'Currency' (a select is assumed).
// Expected (sheet): delete refused while the currency is used; KB predicts it is deleted (hard delete, no usage check):
// report as defect; the ledger must not lose its currency or show a blank one. The spec asserts the refusal.
// Settings: Multi Currency = Yes (QA baseline Yes; the fixture puts any change back).
// Destructive: creates a party and a currency; the currency is deleted by the case only if the app allows it (defect).
// The party is kept (this run's own, nothing else uses it).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Billing General';
const YES = 'ngb-modal-window #btnYes >> visible=true';
const FC = (ctl: string) => `xpath=(//ngb-modal-window//*[@formcontrolname="${ctl}" or @id="${ctl}"])[1]`;
const LIST_SEARCH = 'xpath=(//input[@id="SearchBox" or contains(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const curRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id="currstring"][normalize-space()="${name}"]]`;

/** Side-menu search (masters/TC_GRBI_295, TC_CMAS_124, passed): open the 'Master / ... <leaf>' entry. */
async function openMenu(app: App, term: string, leaf: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', term, { insideModal: true, note: `Menu search: ${term}` });
  await app.sleep(2);
  await app.click(`xpath=(//p[starts-with(normalize-space(),"Master /")][contains(normalize-space(),"${leaf}")])[1]`, { insideModal: true, note: `Master > Currency > ${leaf}` });
  await app.sleep(3);
}

/** Master > Currency > Multi Currency (grid Symbol, ISO Code, Currency Name, Sub Name, Action). */
async function multiCurrency(app: App, search?: string): Promise<void> {
  await openMenu(app, 'Multi Currency', 'Multi Currency');
  await app.waitText('ISO Code');
  await app.sleep(1.5);
  if (search) {
    await app.fill(LIST_SEARCH, search, { note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

/** Grid cells (col-id -> text) of the list rows whose Currency Name is `name`. */
async function currencyRows(app: App, name: string): Promise<Record<string, string>[]> {
  return app.page.evaluate((n) => [...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => !r.closest('ngb-modal-window'))
    .filter((r) => [...r.querySelectorAll('[col-id="currstring"]')].some((c) => ((c as HTMLElement).innerText || '').trim() === n))
    .map((r) => Object.fromEntries([...r.querySelectorAll('[col-id]')].map((c) => [c.getAttribute('col-id') || '', ((c as HTMLElement).innerText || '').trim()]))),
  name).catch(() => [] as Record<string, string>[]);
}

/** F2 'Currency Master' popup: Symbol, Currency Code (ISO), Currency Name, Sub Name (accounts_more.yaml control ids). */
async function fillCurrency(app: App, c: { symbol: string; iso: string; name: string; sub: string }): Promise<void> {
  await app.press('F2', { note: 'Create / F2' });
  await app.waitText('Currency Master');
  await app.sleep(1.5);
  await app.fill(FC('currencysymbol'), c.symbol, { insideModal: true, note: `Currency Symbol ${c.symbol}` });
  await app.fill(FC('currencyname'), c.iso, { insideModal: true, note: `Currency Code (ISO) ${c.iso}` });
  await app.fill(FC('currstring'), c.name, { insideModal: true, note: `Currency Name ${c.name}` });
  await app.fill(FC('currsubstring'), c.sub, { insideModal: true, note: `Sub Name ${c.sub}` });
}

async function deleteCurrency(app: App, name: string, optional = false): Promise<void> {
  await multiCurrency(app, name);
  await app.click(`xpath=${curRow(name)}`, { optional, note: `Row ${name}` });
  await app.click(`xpath=(${curRow(name)}//button[contains(@class,"del") or starts-with(@id,"Griddelete")])[1]`, { optional, note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.click(YES, { optional, insideModal: true, note: 'Confirm: Yes' });
  await app.sleep(2.5);
}

const saidSince = async (app: App, t0: number) => (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');

const rateRow = (name: string, iso: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}" or normalize-space()="${iso}"]]`;

/** Master > Currency > Exchange Rate (columns Name, Date, Exchange Rate; History toggle). */
async function exchangeRate(app: App): Promise<void> {
  await openMenu(app, 'Exchange Rate', 'Exchange Rate');
  await app.waitText('Exchange Rate');
  await app.sleep(2);
}

/** col-id of the grid column whose heading matches `head` ('' when not found). */
async function colId(app: App, head: RegExp): Promise<string> {
  const heads = await app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell[col-id]')]
    .filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => [h.getAttribute('col-id') || '', ((h as HTMLElement).innerText || '').trim()])).catch(() => [] as string[][]);
  return (heads.find(([, t]) => head.test(t)) || [''])[0];
}

/** The sheet's way: click the Exchange Rate cell of the row, type the rate, press Enter. */
async function typeRate(app: App, name: string, iso: string, rate: number): Promise<void> {
  const col = await colId(app, /exchange\s*rate/i);
  if (!app.failed) expect(col, "the grid has an 'Exchange Rate' column").toBeTruthy();
  const cell = `xpath=(${rateRow(name, iso)}//div[@col-id="${col}"])[1]`;
  await app.click(cell, { note: `Exchange Rate cell of ${name}` });
  await app.sleep(1);
  const editor = `xpath=(${rateRow(name, iso)}//div[@col-id="${col}"]//input)[1]`;
  if (await app.page.locator(editor).first().isVisible().catch(() => false)) {
    await app.press('Control+a', { target: editor });
    await app.fill(editor, String(rate), { note: `Rate ${rate}` });
  } else {
    for (const ch of String(rate)) await app.press(ch, { note: `Type ${rate}` });
  }
  await app.press('Enter', { note: 'Enter' });
  await app.sleep(2.5);
}

/** Rate and date of the currency's row in the open grid. */
async function rateOf(app: App, name: string, iso: string): Promise<{ rate: number; date: string }> {
  const rc = await colId(app, /exchange\s*rate/i);
  const dc = await colId(app, /^date/i);
  const row = app.page.locator(`xpath=(${rateRow(name, iso)})[1]`);
  const rate = os.num(await row.locator(`xpath=.//div[@col-id="${rc}"]`).first().innerText().catch(() => ''));
  const date = (await row.locator(`xpath=.//div[@col-id="${dc}"]`).first().innerText().catch(() => '')).trim();
  return { rate, date };
}

const pad2 = (n: number) => String(n).padStart(2, '0');
/** today as dd-mm-yyyy or dd/mm/yyyy */
const TODAY = (() => { const d = new Date(); return new RegExp(`${pad2(d.getDate())}[-/]${pad2(d.getMonth() + 1)}[-/]${d.getFullYear()}`); })();

const byLabel = (label: string, tag = 'select') => `xpath=(//*[normalize-space(text())="${label}"]/following::${tag}[1])[1]`;
const CUR_BOX = byLabel('Currency');

/** Ledger Master (Alt+L) > the ledger > Edit: 'Modify Party' is open (as accounting/TC_CACC_226, lib/testData). */
async function openLedgerEdit(app: App, name: string): Promise<void> {
  await pur.openLedgerList(app, name);
  const row = `xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;
  await app.click(row, { note: `Ledger ${name}` });
  await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
}

const selectedText = async (app: App, sel: string) => app.page.locator(sel).first().evaluate((e) => {
  const s = e as HTMLSelectElement; return (s.options?.[s.selectedIndex]?.text || (e as HTMLInputElement).value || '').trim();
}).catch(() => '');

test('Deleting a currency used by a ledger → QA_Dollar with a rate, set on a QA_ ledger → Multi Currency → Delete → refused while used → the ledger keeps its currency',
  { tag: ['@TC_CMAS_182', '@p2', '@masters', '@currency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_182', createsData: true });
  const name = os.freshName('QA_Dollar');
  const iso = `Q${name.slice(-8)}`;
  const party = os.freshName('QA_Party_CMAS_182');
  let curBefore = '';
  let said = '';

  try {
    await test.step('Precondition: Multi Currency = Yes; currency QA_Dollar exists, has an exchange rate and is set as the currency of a QA_ ledger', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Multi Currency = Yes');
      await multiCurrency(app);
      await fillCurrency(app, { symbol: 'Q$', iso, name, sub: 'Cent' });
      await app.press('F10', { note: 'Save the currency' });
      await app.sleep(3);
      await exchangeRate(app);
      await typeRate(app, name, iso, 80);
      await om.newParty(app, party);
      await openLedgerEdit(app, party);
      const opt = await app.page.locator(CUR_BOX).first().evaluate((e, k) =>
        [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => t.includes(k[0]) || t.includes(k[1])) || '', [name, iso]).catch(() => '');
      if (!app.failed) expect(opt, `the ledger's Currency box offers ${name}`).toBeTruthy();
      await app.select(CUR_BOX, opt, { note: `Currency = ${opt}` });
      await app.press('F10', { note: 'F10 Update the party' });
      await app.sleep(3);
      await app.click(YES, { optional: true, insideModal: true });
      await os.home(app);
      await openLedgerEdit(app, party);
      curBefore = await selectedText(app, CUR_BOX);
      if (!app.failed) expect(curBefore, `the ledger's currency is ${name} (precondition)`).toBe(opt);
      await app.press('Escape');
      await app.click(YES, { optional: true, insideModal: true });
      await os.home(app);
    });

    await test.step('1-2. Open Master > Currency > Multi Currency; search QA_Dollar', async () => {
      await multiCurrency(app, name);
      const rows = await currencyRows(app, name);
      if (!app.failed) expect(rows.length, `${name} is listed`).toBe(1);
    });

    await test.step('3. Click Delete in the Action column and confirm', async () => {
      const t0 = await pageNow(app.page);
      await app.click(`xpath=${curRow(name)}`, { note: `Row ${name}` });
      await app.click(`xpath=(${curRow(name)}//button[contains(@class,"del") or starts-with(@id,"Griddelete")])[1]`, { note: `Delete ${name}` });
      await app.sleep(1.5);
      await app.click(YES, { insideModal: true, note: 'Confirm: Yes' });
      await app.sleep(3);
      said = await saidSince(app, t0);
    });

    await test.step('4. Read the message and search QA_Dollar again', async () => {
      await app.note(`The app said: ${said || '(nothing)'}`);
      await multiCurrency(app, name);
      const rows = await currencyRows(app, name);
      if (!app.failed) {
        expect(said, 'the delete is refused with a message while the currency is used').toMatch(/\S/);
        expect(said, 'the message is not a delete success (KB predicts a hard delete: defect)').not.toMatch(/deleted successfully|success/i);
        expect(rows.length, `${name} is still listed (delete refused while used)`).toBe(1);
      }
    });

    await test.step('5. Open Master > Ledger, open the QA_ ledger and read its currency', async () => {
      await openLedgerEdit(app, party);
      const now = await selectedText(app, CUR_BOX);
      await app.note(`Currency of ${party}: '${now}'`);
      if (!app.failed) {
        expect(now, 'the ledger does not show a blank currency').not.toBe('');
        expect(now, 'the ledger keeps its currency').toBe(curBefore);
      }
      await app.press('Escape');
      await app.click(YES, { optional: true, insideModal: true });
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
