// TC_CMAS_181: Currency symbol longer than 8 characters passes the screen but fails to save   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: currency QA_Long_<time> (the sheet's QA_Long, unique per run), Symbol QQQQQQQQQQQQ
// (12 characters), ISO QAE, Sub Name Cent; deleted at the end if anything was saved.
// Data notes: company QA Billing General (the sheet's). Form controls / grid columns from
// backend/knowledge/extra/accounts_more.yaml 'Multi Currency'; not seen live yet.
// Expected (sheet): the screen stops the symbol at 8 characters or refuses with a clear message, and no half-saved row.
// The sheet also says: KB predicts the screen accepts it but the save fails (DB column nvarchar(8)) - report a defect if an
// error appears or nothing is saved. QUESTION: the sheet's expected (8-character stop or a clear refusal) and its KB note
// (a save error is a defect) pull in different directions; the spec asserts the sheet's expected lines.
// Settings: Multi Currency = Yes (QA baseline Yes; the fixture puts any change back).
// Destructive: may create one currency (deleted again).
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

const SYMBOL = 'QQQQQQQQQQQQ';   // 12 characters

test('Currency symbol longer than 8 characters → Currency Master: symbol of 12 characters, QAE, QA_Long, Cent → F10 → the screen stops the symbol at 8 or refuses with a clear message → no half-saved row',
  { tag: ['@TC_CMAS_181', '@p3', '@masters', '@currency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_181', createsData: true });
  const name = os.freshName('QA_Long');
  let kept = '';
  let said = '';
  let stillOpen = false;

  try {
    await test.step('1-3. Open Master > Currency > Multi Currency and press F2; Currency Symbol: type 12 characters QQQQQQQQQQQQ; Currency Code (ISO) QAE, Currency Name QA_Long, Sub Name Cent', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Multi Currency = Yes');
      await multiCurrency(app);
      await fillCurrency(app, { symbol: SYMBOL, iso: 'QAE', name, sub: 'Cent' });
      kept = await app.page.locator(FC('currencysymbol')).first().inputValue().catch(() => '');
      await app.note(`The Symbol box holds ${kept.length} character(s): '${kept}'`);
    });

    await test.step('4. Press F10 / Save', async () => {
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'Save' });
      await app.sleep(3);
      said = await saidSince(app, t0);
      stillOpen = (await app.page.locator('xpath=//ngb-modal-window[contains(.,"Currency Master")]').count()) > 0;
    });

    await test.step('5. Read the message and search QA_Long in the grid', async () => {
      await app.note(`The app said: ${said || '(nothing)'}; popup still open: ${stillOpen}`);
      if (stillOpen) {
        await app.press('Escape', { note: 'Close the popup' });
        await app.click(YES, { optional: true, insideModal: true });
        await app.sleep(1.5);
      }
      await multiCurrency(app, name);
      const rows = await currencyRows(app, name);
      await app.note(`Rows: ${JSON.stringify(rows)}`);
      if (!app.failed) {
        // the screen stops the symbol at 8 characters, or refuses the 12 characters with a clear message
        const stopped = kept.length <= 8;
        const refused = !stopped && stillOpen && /\S/.test(said) && !/success/i.test(said);
        expect(stopped || refused, `the screen stops the symbol at 8 characters (box holds ${kept.length}) or refuses with a clear message ('${said}')`).toBe(true);
        // no half-saved row: either nothing saved, or one complete row with the symbol the box held
        if (rows.length) {
          expect(rows.length, 'at most one row').toBe(1);
          expect(rows[0].CurrencySymbol, 'the saved row has the symbol the box held').toBe(kept);
          expect(rows[0].CurrencyName, 'the saved row has ISO QAE').toBe('QAE');
          expect(rows[0].currsubstring, 'the saved row has Sub Name Cent').toBe('Cent');
        }
      }
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteCurrency(app, name, true);
      await os.home(app);
    });
  }
});
