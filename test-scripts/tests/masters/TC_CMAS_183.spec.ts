// TC_CMAS_183: Exchange Rate grid edits today's rate and History shows the old one   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: currency QA_Dollar_<time> (Symbol Q$, ISO Q<ddHHmmss>, Sub Name Cent) with rate 80,
// typed in the Exchange Rate grid before the case's steps; the currency is deleted at the end.
// QUESTION: the precondition wants rate 80 'saved on an earlier date'; a script can only save it today, so the old rate 80
// carries today's date. The expected results are asserted as written (History lists 80 with its date).
// Data notes: company QA Billing General (the sheet's). Currency form/grid ids from backend/knowledge/extra/accounts_more.yaml;
// Exchange Rate columns Name, Date, Exchange Rate and the History toggle from the KB (exchangerate.component.ts); not seen live.
// Settings: Multi Currency = Yes (QA baseline Yes; the fixture puts any change back).
// Destructive: creates one currency and its rates; the currency is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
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

test("Exchange Rate grid edits today's rate and History shows the old one → QA_Dollar at 80 → Exchange Rate cell 82 + Enter → reopened: 82 with today's date → History lists 80 with its date",
  { tag: ['@TC_CMAS_183', '@p2', '@masters', '@currency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_183', createsData: true });
  const name = os.freshName('QA_Dollar');
  const iso = `Q${name.slice(-8)}`;

  try {
    await test.step('Precondition: Multi Currency = Yes; currency QA_Dollar with exchange rate 80', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Multi Currency = Yes');
      await multiCurrency(app);
      await fillCurrency(app, { symbol: 'Q$', iso, name, sub: 'Cent' });
      await app.press('F10', { note: 'Save the currency' });
      await app.sleep(3);
      await exchangeRate(app);
      await typeRate(app, name, iso, 80);
      await exchangeRate(app);
      const r = await rateOf(app, name, iso);
      if (!app.failed) expect(r.rate, 'QA_Dollar has rate 80 (precondition)').toBe(80);
    });

    await test.step('1-2. Open Master > Currency > Exchange Rate; find row QA_Dollar (columns Name, Date, Exchange Rate)', async () => {
      await exchangeRate(app);
      const n = await app.page.locator(`xpath=${rateRow(name, iso)}`).count();
      if (!app.failed) {
        expect(n, `row ${name} is in the Exchange Rate grid`).toBeGreaterThan(0);
        expect(await colId(app, /^name/i), "column 'Name'").toBeTruthy();
        expect(await colId(app, /^date/i), "column 'Date'").toBeTruthy();
        expect(await colId(app, /exchange\s*rate/i), "column 'Exchange Rate'").toBeTruthy();
      }
    });

    await test.step('3. Click its Exchange Rate cell, type 82, press Enter', async () => {
      await typeRate(app, name, iso, 82);
    });

    await test.step('4. Close and reopen Exchange Rate; read QA_Dollar', async () => {
      await os.home(app);
      await exchangeRate(app);
      const r = await rateOf(app, name, iso);
      await app.note(`${name}: rate ${r.rate}, date '${r.date}'`);
      if (!app.failed) {
        expect(r.rate, 'current rate of QA_Dollar = 82').toBe(82);
        expect(r.date, "with today's date").toMatch(TODAY);
      }
    });

    await test.step('5. Click History', async () => {
      await app.click('xpath=(//*[self::button or self::a or self::span or self::label][normalize-space()="History"])[1]', { note: 'History' });
      await app.sleep(3);
      const rows = await app.page.evaluate((k) => [...document.querySelectorAll('[role=row][row-index], tr')]
        .map((r) => ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim())
        .filter((t) => t.includes(k[0]) || t.includes(k[1])), [name, iso]).catch(() => [] as string[]);
      await app.note(`History rows of ${name}: ${JSON.stringify(rows)}`);
      const old = rows.filter((t) => /(^|\s)80(\.0+)?(\s|$)/.test(t));
      if (!app.failed) {
        expect(old.length, 'History lists the old rate 80').toBeGreaterThan(0);
        expect(old.some((t) => /\d{2}[-/]\d{2}[-/]\d{4}/.test(t)), 'the old rate 80 is shown with its date').toBe(true);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await deleteCurrency(app, name, true);
      await os.home(app);
    });
  }
});
