// TC_CHEM_040: Skip batch window = Yes still opens the window when the item has 2 or more stocked batches   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run), which relied on the shared QA_BATCH_ITEM batches of other cases.
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C040_<time>, a debtor QA_Party_C040_<time>,
// a batch item QA_It_C040_<time> with TWO stocked batches K<hhmmss> (exp 12/2028, 5 pcs) and M<hhmmss> (exp 09/2027, 5 pcs);
// K stands for the sheet's QA_B_OK.
// Expected (sheet): the batch window opens (2 or more stocked batches) and a batch must be picked; K goes on the line only
// after picking it.
// Setting: 'Skip batch window (if batch < 2)' = Yes (QA baseline No); the fixture puts the original back after the test;
// step 11 also sets No as the sheet says.
// Destructive: creates an item, a supplier, a debtor and two purchase bills in QA Pharma Distribution; no sale is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const PHARMA = 'QA Pharma Distribution';
const PARTY_BOX = '[formcontrolname="ledgerName"]';

test('Skip batch window = Yes still opens the window when the item has 2 or more stocked batches',
  { tag: ['@TC_CHEM_040', '@p2', '@sales', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_040', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C040');
  const supplier = os.freshName('QA_Sup_C040');
  const party = os.freshName('QA_Party_C040');
  const [K, M] = [`K${t}`, `M${t}`];

  await test.step('Precondition: Company QA Pharma Distribution; item with two stocked batches (made by this run: K exp 12-2028, M exp 09-2027)', async () => {
    await app.useCompany(PHARMA);
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: K, mmyy: '1228', qty: 5, supplier });
    await td.buyBatch(app, { item, batch: M, mmyy: '0927', qty: 5, supplier });
  });

  await test.step("1-5. Open the dashboard (Alt+H) and click the Settings (gear) icon; Control Room > Configure; search 'Skip batch'; set 'Skip batch window (if batch < 2)' = Yes; Esc and Yes to 'Save Changes'", async () => {
    await os.home(app);
    await app.setSetting('Skip batch window (if batch < 2) = Yes');
    await app.assertSetting('Skip batch window (if batch < 2) = Yes');
  });

  await test.step("6-7. Press Alt+N (new Sale Bill); the cursor is on Date. Press Enter on Date; in 'Select Party' search the party and press Enter", async () => {
    await newBill(app, party, true);   // the debtor of this run is created from Select Party (Create/F2)
  });

  await test.step('8. Click the Product cell of row 1, type the item and pick it in the item list', async () => {
    await pickItem(app, 0, item);
  });

  await test.step('9. Look whether the batch window opens', async () => {
    await app.waitText('Closing Qty.', { note: 'The batch window opens (the item has 2 stocked batches)' });
    await app.sleep(1.5);
    const rows = await batchRows(app);
    expect(rows.map((r) => r.batch).sort(), 'both stocked batches are offered').toEqual([K, M].sort());
    // a batch must be picked: nothing is on the line yet
    await app.assertNotVisible(lineBatch(0, K), { note: `No batch ${K} on the line before picking` });
    await app.assertNotVisible(lineBatch(0, M), { note: `No batch ${M} on the line before picking` });
  });

  await test.step('10. Select batch K (QA_B_OK of the sheet) and press Enter', async () => {
    await takeBatch(app, K);
    await app.assertVisible(lineBatch(0, K), { note: `${K} goes on the line after picking it` });
  });

  await test.step('11. Esc and leave without saving; restore No', async () => {
    await os.home(app);
    await app.setSetting('Skip batch window (if batch < 2) = No');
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

/** In the batch window: click the batch's row and take it (Enter); a near-expiry question is answered Yes. */
async function takeBatch(app: App, batch: string): Promise<void> {
  await app.click(`xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName"][normalize-space()="${batch}"]`, { insideModal: true, note: `Batch ${batch}` });
  await app.sleep(1);
  await app.press('Enter', { note: `Take batch ${batch}` });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, ifText: 'xpir', note: 'Near-expiry question: Yes (when asked)' });
}

const lineBatch = (row: number, batch: string) => `xpath=(//div[@row-index="${row}"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`;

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
