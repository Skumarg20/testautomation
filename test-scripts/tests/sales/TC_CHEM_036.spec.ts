// TC_CHEM_036: Batch Window Index on = Expiry: batches listed in expiry order (earliest first)   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run), which relied on the shared QA_BATCH_ITEM batches of other cases.
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C036_<time>, a debtor QA_Party_C036_<time>,
// a batch item QA_It_C036_<time> with three batches bought on three purchase bills (lib/testData buyBatch), in this order:
//   A<hhmmss> exp 12/2028 (bought first), C<hhmmss> exp 06/2027 (second), B<hhmmss> exp 09/2027 (third)
// so purchase (FIFO) order A,C,B, name order A,B,C and expiry order C,B,A all differ.
// Expected (sheet): earliest expiry first; the cursor on the first listed row -> C (06/2027), B (09/2027), A (12/2028).
// Data note: the sheet's batches (QA_B_EXP expired 10-2026 ... QA_B_ZERO) are other cases' data; no expired batch is made
// here (a past expiry was not taken by the purchase, lib/testData 15-Dec-2026), so only unexpired batches are ordered.
// Setting: 'Batch Window Index on' (#1 = the Sale Bill row, two rows have this label) = Expiry; the fixture puts the
// original back after the test (pass or fail); step 11 also sets FIFO Date back as the sheet says.
// Destructive: creates an item, a supplier, a debtor and three purchase bills in QA Pharma Distribution; no sale is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const PHARMA = 'QA Pharma Distribution';
const PARTY_BOX = '[formcontrolname="ledgerName"]';

test('Batch Window Index on = Expiry: batches listed in expiry order (earliest first)',
  { tag: ['@TC_CHEM_036', '@p2', '@sales', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_036', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C036');
  const supplier = os.freshName('QA_Sup_C036');
  const party = os.freshName('QA_Party_C036');
  const [A, B, C] = [`A${t}`, `B${t}`, `C${t}`];

  await test.step('Precondition: Company QA Pharma Distribution; item with stocked batches (made by this run: A exp 12-2028, C exp 06-2027, B exp 09-2027, bought in that order)', async () => {
    await app.useCompany(PHARMA);
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: A, mmyy: '1228', qty: 5, supplier });
    await td.buyBatch(app, { item, batch: C, mmyy: '0627', qty: 5, supplier });
    await td.buyBatch(app, { item, batch: B, mmyy: '0927', qty: 5, supplier });
  });

  await test.step("1-5. Open the dashboard (Alt+H) and click the Settings (gear) icon; Control Room > Configure; search 'Batch Window Index'; set 'Batch Window Index on' = Expiry; Esc and Yes to 'Save Changes'", async () => {
    await os.home(app);
    await app.setSetting('Batch Window Index on #1 = Expiry');
    await app.assertSetting('Batch Window Index on #1 = Expiry');
  });

  await test.step("6-7. Press Alt+N (new Sale Bill); the cursor is on Date. Press Enter on Date; in 'Select Party' search the party and press Enter", async () => {
    await newBill(app, party, true);   // the debtor of this run is created from Select Party (Create/F2)
  });

  await test.step('8. Click the Product cell of row 1, type the item and pick it in the item list', async () => {
    await pickItem(app, 0, item);
  });

  await test.step('9. The batch window opens (columns Batch, Exp. Date, MRP, Closing Qty.)', async () => {
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    const heads = await batchHeaders(app);
    for (const [name, re] of [['Batch', /batch/i], ['Exp. Date', /^exp/i], ['MRP', /^m\.?\s*r\.?\s*p/i], ['Closing Qty.', /closing\s*qty/i]] as const) {
      expect(heads.some((h) => re.test(h)), `batch window column ${name} (columns: ${heads.join(' | ')})`).toBe(true);
    }
  });

  await test.step('10. Read the batch order top to bottom and where the cursor is', async () => {
    const rows = await batchRows(app);
    expect(rows.map((r) => r.batch), 'batches listed earliest expiry first: C (06-2027), B (09-2027), A (12-2028)').toEqual([C, B, A]);
    // QUESTION: the sheet's own order starts with the expired QA_B_EXP; the sheet marks 'expired batch listed first or
    // skipped' as UNVERIFIED. This run has no expired batch, so that part is not checked.
    expect(rows[0].selected, 'the cursor is on the first listed row').toBe(true);
  });

  await test.step('11. Press Esc; leave without saving; restore FIFO Date', async () => {
    await os.home(app);   // Esc, 'leave without saving?' Yes, dashboard
    await app.setSetting('Batch Window Index on #1 = FIFO Date');
  });
});

// ------------------------------------------------------------------------------------------------ local steps

/** Alt+N new Sale Bill; Enter on Date opens 'Select Party' (when it did not open by itself); the party is created there
 *  (Create/F2, lib/outstandingSteps createParty) or searched and taken. */
async function newBill(app: App, party: string, create = false): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Alt+N: new Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(3);
  await app.press('Enter', { unlessText: 'Select Party', note: 'Enter on Date: Select Party opens' });
  await app.sleep(2);
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="Default"]]//div[@col-id][1]', { optional: true, insideModal: true, ifText: 'Select Series', note: 'Select Series (if asked): Default' });
  await app.press('Enter', { target: 'xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', optional: true, unlessText: 'Select Party', note: 'Enter on the Party box opens the party list' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  if (create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue(PARTY_BOX, party, { note: `Party is ${party}` });
}

/** Product cell of `row`: Select Item -> search `item` -> its row -> Enter (the batch window opens next). */
async function pickItem(app: App, row: number, item: string): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { note: `Product cell of row ${row + 1}` });
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2);
}

/** Column headings of the open batch window. */
async function batchHeaders(app: App): Promise<string[]> {
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    return m ? [...m.querySelectorAll('.ag-header-cell')].map((h) => ((h as HTMLElement).innerText || '').trim()).filter(Boolean) : [];
  });
}

type BatchRow = { idx: number; batch: string; exp: string; mrp: number; closing: number; selected: boolean };

/** Rows of the open batch window, top to bottom (Exp. / MRP / Closing Qty. columns found by their header text). */
async function batchRows(app: App): Promise<BatchRow[]> {
  const raw = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return [];
    const head: Record<string, string> = {};
    m.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      const t = ((h as HTMLElement).innerText || '').trim().toLowerCase();
      const id = h.getAttribute('col-id') || '';
      if (!head.closing && t.includes('closing')) head.closing = id;
      else if (!head.exp && t.startsWith('exp')) head.exp = id;
      else if (!head.mrp && /^m\.?\s*r\.?\s*p/.test(t)) head.mrp = id;
    });
    const by: Record<string, Record<string, string>> = {};
    m.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const k = r.getAttribute('row-index') || '';
      by[k] = by[k] || {};
      if (r.classList.contains('ag-row-selected')) by[k].__sel = '1';
      r.querySelectorAll('[col-id]').forEach((c) => { by[k][c.getAttribute('col-id') || ''] = ((c as HTMLElement).innerText || '').trim(); });
    });
    return Object.entries(by).map(([k, r]) => ({ idx: Number(k), batch: r.batchName || '', exp: r[head.exp] || '',
      mrp: r[head.mrp] || '', closing: r[head.closing] || '', sel: r.__sel === '1' }));
  });
  const rows = raw.filter((r) => r.batch).sort((a, b) => a.idx - b.idx)
    .map((r) => ({ idx: r.idx, batch: r.batch, exp: r.exp, mrp: os.num(r.mrp), closing: os.num(r.closing), selected: r.sel }));
  await app.note(`Batch window: ${JSON.stringify(rows)}`);
  return rows;
}
