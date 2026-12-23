// TC_CHEM_195: Chemist sale grid columns: Product, Packing, Batch, Exp. Date, Unit, M.R.P, Amount   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) checked each label with a page-wide text search; this one reads
// the bill header labels and every grid header (the grid is scrolled right, ag-grid draws only the visible columns).
// Test data: none (an empty bill is opened and closed).
// Not destructive: nothing is saved (Esc + Yes).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';

const CO = 'QA Chemist';

/** Every header text of the bill's item grid (outside windows), read while the grid is scrolled to the right. */
async function gridHeaders(app: App): Promise<string[]> {
  return (await app.page.evaluate(async () => {
    const seen = new Set<string>();
    const grab = () => document.querySelectorAll('.ag-header-cell').forEach((h) => {
      if (h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) seen.add(t);
    });
    const v = [...document.querySelectorAll('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport')]
      .find((e) => !e.closest('ngb-modal-window')) as HTMLElement | undefined;
    grab();
    for (let x = 0; v && x <= v.scrollWidth + 400; x += 400) { v.scrollLeft = x; await new Promise((r) => setTimeout(r, 250)); grab(); }
    if (v) v.scrollLeft = 0;
    return [...seen];
  })) as string[];
}

/** Every visible label text of the bill header (outside the grid and windows). */
async function headerLabels(app: App): Promise<string> {
  return String(await app.page.evaluate(() => [...document.querySelectorAll('label, span, div')]
    .filter((e) => e.children.length === 0 && (e as HTMLElement).getClientRects().length && !e.closest('ngb-modal-window, .ag-root'))
    .map((e) => ((e as HTMLElement).innerText || '').trim()).filter(Boolean).join(' | ')));
}

test('Chemist sale grid columns → QA Chemist → F2 new Sale Bill (Cash Account) → header: Party Name, Bill No., Date, Patient Mob./ID, Patient Name, Address, Doctor Mob./ID, Doctor Name → grid: Product, Packing, Batch, Exp. Date, Unit-1 / Unit-2, M.R.P, Amount → Esc, nothing saved',
  { tag: ['@TC_CHEM_195', '@p3', '@sales', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_195', createsData: false });
  await app.useCompany(CO);

  try {
    await test.step('1. Open Sale > Bill and press F2 (or click Create): a new Sale Bill tab opens with Party Name = Cash Account', async () => {
      await os.home(app);
      await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
      await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
      await app.press('Enter');
      await app.sleep(3);
      await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party Name = Cash Account' });
    });

    await test.step('2. Read the header field labels', async () => {
      if (app.failed) return;
      const labels = await headerLabels(app);
      await app.note(`Header labels: ${labels.slice(0, 600)}`);
      for (const want of [/Party Name/i, /Bill No\.?/i, /\bDate\b/i, /Patient Mob\.?\s*\/?\s*ID/i, /Patient Name/i, /Address/i, /Doctor Mob\.?\s*\/?\s*ID/i, /Doctor Name/i]) {
        expect.soft(labels, `Header shows ${want.source}`).toMatch(want);
      }
    });

    await test.step('3. Read the grid column headers', async () => {
      if (app.failed) return;
      const heads = await gridHeaders(app);
      await app.note(`Grid headers: ${heads.join(' | ')}`);
      for (const want of ['Product', 'Packing', 'Batch', 'Exp. Date', 'Unit-1', 'Unit-2', 'M.R.P', 'Amount']) {
        expect.soft(heads, `Grid column ${want}`).toContain(want);
      }
      expect(test.info().errors, 'every header label and grid column of the sheet is there').toHaveLength(0);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('4. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
      });
    });
  }
});
