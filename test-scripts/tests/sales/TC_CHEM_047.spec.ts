// TC_CHEM_047: Add a new batch during sale is not allowed for a batch item without stock (batch must exist)   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run), which used the shared QA_BATCH_ITEM of other cases.
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C047_<time>, a debtor QA_Party_C047_<time>,
// a batch item QA_It_C047_<time> with one batch K<hhmmss> (5 pcs). The batch typed in the sale is NB<hhmmss> (the sheet's
// QA_NEWB): it does not exist.
// Expected (sheet): NB is not accepted; no new batch is created from the sale bill.
// Setting: negative stock not allowed (precondition; the sheet gives no exact label, see QUESTION).
// Destructive: creates an item, a supplier, a debtor and one purchase bill in QA Pharma Distribution; no sale is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const PHARMA = 'QA Pharma Distribution';
const PARTY_BOX = '[formcontrolname="ledgerName"]';

test('Add a new batch during sale is not allowed for a batch item without stock (batch must exist)',
  { tag: ['@TC_CHEM_047', '@p3', '@sales', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_047', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C047');
  const supplier = os.freshName('QA_Sup_C047');
  const party = os.freshName('QA_Party_C047');
  const K = `K${t}`;
  const NB = `NB${t}`;

  await test.step('Precondition: Company QA Pharma Distribution; negative stock not allowed; a batch item (made by this run, one batch K)', async () => {
    await app.useCompany(PHARMA);
    // QUESTION: exact Control Room label of negativeAllowed (setting 151) is not known; when no such row exists the QA baseline stays
    await app.ensureSetting('Allow Negative Stock Billing = No', { optionalEnv: true, note: 'Negative stock not allowed' });
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: K, mmyy: '1228', qty: 5, supplier });
  });

  await test.step("1-2. Press Alt+N (new Sale Bill); the cursor is on Date. Press Enter on Date; in 'Select Party' search the party and press Enter", async () => {
    await newBill(app, party, true);   // the debtor of this run is created from Select Party (Create/F2)
  });

  await test.step('3-4. Click the Product cell of row 1, type the item and pick it in the item list; the batch window opens (columns Batch, Exp. Date, MRP, Closing Qty.)', async () => {
    await pickItem(app, 0, item);
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
  });

  await test.step(`5. In the batch window search type ${NB} (a batch that does not exist) and press Enter`, async () => {
    for (const ch of NB) await app.press(ch, { note: `Type ${NB}` });
    await app.sleep(2);
    await app.press('Enter', { note: `Enter on ${NB}` });
    await app.sleep(2.5);
  });

  await test.step('6. Read the result', async () => {
    await app.screenshot('TC_CHEM_047_result');
    await app.assertNotVisible(lineBatch(0, NB), { note: `${NB} is not accepted on the line` });
    const win = (await windowsText(app)).replace(/\s+/g, ' ');
    await app.note(`Open windows after Enter: ${win.slice(0, 200) || '(none)'}`);
    expect(win, 'no batch-creation window opens from the sale bill').not.toMatch(/Batch Details|Create Batch|New Batch/i);
  });

  await test.step('7. Esc and leave without saving', async () => {
    await os.home(app);
    // no new batch is created from the sale bill: a new bill's batch window still lists only batch K
    await newBill(app, party);
    await pickItem(app, 0, item);
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    const rows = await batchRows(app);
    expect(rows.map((r) => r.batch), `no batch ${NB} was created`).not.toContain(NB);
    await os.home(app);
  });
});

// ------------------------------------------------------------------------------------------------ local steps

/** Text of every open window (newest first). */
async function windowsText(app: App): Promise<string> {
  const ms = app.page.locator('ngb-modal-window:visible');
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n');
}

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
