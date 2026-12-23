// TC_CMAS_180: Create a currency with symbol, ISO code, name and sub name   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: currency QA_Dollar_<time> (the sheet's QA_Dollar, made unique per run so the
// precondition 'No currency named QA_Dollar exists' holds), Symbol Q$, ISO QAD, Sub Name Cent; deleted at the end.
// Data notes: company QA Billing General (the sheet's). Form controls and grid columns from
// backend/knowledge/extra/accounts_more.yaml 'Multi Currency' (currencysymbol, currencyname, currstring, currsubstring;
// grid CurrencySymbol, CurrencyName, currstring, currsubstring); not seen live yet.
// Settings: Multi Currency = Yes (QA baseline Yes; the fixture puts any change back).
// Destructive: creates one currency, deleted again.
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

test('Create a currency with symbol, ISO code, name and sub name → Multi Currency → F2 Currency Master: Q$, QAD, QA_Dollar, Cent → F10 → saved, popup closes → grid row Q$ / QAD / QA_Dollar / Cent',
  { tag: ['@TC_CMAS_180', '@p2', '@masters', '@currency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_180', createsData: true });
  const name = os.freshName('QA_Dollar');
  let said = '';

  try {
    await test.step('1. Open Master > Currency > Multi Currency', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Multi Currency = Yes');
      await multiCurrency(app, name);
      const before = await currencyRows(app, name);
      if (!app.failed) expect(before, `no currency named ${name} exists`).toEqual([]);
    });

    await test.step("2-6. Press F2 (the 'Currency Master' popup opens); Currency Symbol: Q$; Currency Code (ISO): QAD; Currency Name: QA_Dollar; Sub Name: Cent", async () => {
      await fillCurrency(app, { symbol: 'Q$', iso: 'QAD', name, sub: 'Cent' });
    });

    await test.step('7. Press F10 / Save', async () => {
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'Save' });
      await app.sleep(3);
      said = await saidSince(app, t0);
      await app.note(`The app said: ${said || '(nothing)'}`);
      if (!app.failed) {
        expect(said, 'a save message is shown').toMatch(/sav|success|added/i);
        expect(await app.page.locator('xpath=//ngb-modal-window[contains(.,"Currency Master")]').count(), 'the popup closes').toBe(0);
      }
    });

    await test.step('8. Search QA_Dollar in the list', async () => {
      await multiCurrency(app, name);
      const rows = await currencyRows(app, name);
      await app.note(`Rows: ${JSON.stringify(rows)}`);
      if (!app.failed) {
        expect(rows.length, `one grid row for ${name}`).toBe(1);
        expect(rows[0].CurrencySymbol, 'Symbol Q$').toBe('Q$');
        expect(rows[0].CurrencyName, 'ISO Code QAD').toBe('QAD');
        expect(rows[0].currstring, `Currency Name ${name}`).toBe(name);
        expect(rows[0].currsubstring, 'Sub Name Cent').toBe('Cent');
      }
    });
  } finally {
    await app.cleanup(async () => {
      await deleteCurrency(app, name, true);
      await os.home(app);
    });
  }
});
