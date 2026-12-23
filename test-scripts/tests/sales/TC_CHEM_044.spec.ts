// TC_CHEM_044: Same item from two batches on one bill posts stock to each batch   (P1)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run), which used the shared QA_BATCH_ITEM batches QA_B_OK / QA_B_3M of other cases.
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C044_<time>, a debtor QA_Party_C044_<time>,
// a batch item QA_It_C044_<time> with batches K<hhmmss> (10 pcs, exp 12/2028; the sheet's QA_B_OK) and M<hhmmss> (10 pcs,
// exp 09/2027; the sheet's QA_B_3M), each bought on its own purchase bill.
// Expected (sheet): each row keeps its own batch MRP / rate; K closing qty drops by 4, M by 3, item total drops by 7.
// The closing quantities before the bill are read in the batch window of this bill (the sheet's 'note them before').
// Destructive: creates an item, a supplier, a debtor, two purchase bills and one credit sale bill in QA Pharma
// Distribution; the sale bill stays (deletion is off in the QA Pharma baseline).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const PHARMA = 'QA Pharma Distribution';
const PARTY_BOX = '[formcontrolname="ledgerName"]';

test('Same item from two batches on one bill posts stock to each batch',
  { tag: ['@TC_CHEM_044', '@p1', '@sales', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_044', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C044');
  const supplier = os.freshName('QA_Sup_C044');
  const party = os.freshName('QA_Party_C044');
  const [K, M] = [`K${t}`, `M${t}`];
  let before: BatchRow[] = [];

  await test.step('Precondition: Company QA Pharma Distribution; item with stocked batches K (10) and M (10) made by this run; note their Closing Qty. before the test', async () => {
    await app.useCompany(PHARMA);
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: K, mmyy: '1228', qty: 10, supplier });
    await td.buyBatch(app, { item, batch: M, mmyy: '0927', qty: 10, supplier });
  });

  await test.step("1-2. Press Alt+N (new Sale Bill); the cursor is on Date. Press Enter on Date; in 'Select Party' search the party and press Enter", async () => {
    await newBill(app, party, true);   // the debtor of this run is created from Select Party (Create/F2)
  });

  await test.step('3-4. Click the Product cell of row 1, type the item and pick it in the item list; the batch window opens (columns Batch, Exp. Date, MRP, Closing Qty.)', async () => {
    await pickItem(app, 0, item);
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    before = await batchRows(app);
    expect(before.find((r) => r.batch === K)?.closing, `Closing Qty. of ${K} before the bill`).toBe(10);
    expect(before.find((r) => r.batch === M)?.closing, `Closing Qty. of ${M} before the bill`).toBe(10);
  });

  await test.step('5. Select batch K (QA_B_OK); Qty 4; Enter', async () => {
    await takeBatch(app, K);
    await app.assertVisible(lineBatch(0, K), { note: `Line 1 is batch ${K}` });
    await setQty(app, 0, 4);
  });

  await test.step('6. Row 2: Product = the item; select batch M (QA_B_3M); Qty 3; Enter', async () => {
    await pickItem(app, 1, item);
    // 'Indicate if Item Repeated in Bill' may ask first: go on with the same item
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, ifText: 'epeat', note: 'Item repeated in the bill: go on (when asked)' });
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    await takeBatch(app, M);
    await app.assertVisible(lineBatch(1, M), { note: `Line 2 is batch ${M}` });
    await setQty(app, 1, 3);
  });

  await test.step('7. Read the MRP / Rate of each row', async () => {
    const r1 = await lineValues(app, 0);
    const r2 = await lineValues(app, 1);
    const mrpK = before.find((r) => r.batch === K)!.mrp;
    const mrpM = before.find((r) => r.batch === M)!.mrp;
    expect(r1.mrp, `row 1 keeps the MRP of batch ${K} (batch window ${mrpK})`).toBe(mrpK);
    expect(r2.mrp, `row 2 keeps the MRP of batch ${M} (batch window ${mrpM})`).toBe(mrpM);
    // QUESTION: the purchase helper (lib/testData buyBatch) gives both batches the same MRP 80 / rate A 70, so this run
    // cannot tell the two batch rates apart; should the test make the two batches with different MRPs / rates?
    expect(r1.rate, 'row 1 has a rate').toBeGreaterThan(0);
    expect(r2.rate, 'row 2 has a rate').toBeGreaterThan(0);
  });

  await test.step('8. Press F10 (Save); Mode of Payment: Save; close the print window', async () => {
    await saveBill(app);
    await os.home(app);   // closes the print window (Esc) when it came
  });

  await test.step('9. Open a new bill, type the item and read Closing Qty. of both batches; Esc without saving', async () => {
    await newBill(app, party);
    await pickItem(app, 0, item);
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    const after = await batchRows(app);
    const q = (rows: BatchRow[], b: string) => rows.find((r) => r.batch === b)?.closing ?? NaN;
    expect(q(after, K), `${K} closing qty drops by 4`).toBe(q(before, K) - 4);
    expect(q(after, M), `${M} closing qty drops by 3`).toBe(q(before, M) - 3);
    const total = (rows: BatchRow[]) => rows.reduce((s, r) => s + r.closing, 0);
    expect(total(after), 'item total drops by 7').toBe(total(before) - 7);
    await os.home(app);
  });
});

// ------------------------------------------------------------------------------------------------ local steps

/** MRP and Rate of sale-grid line `row` (columns found by their header text; edit boxes read when open). */
async function lineValues(app: App, row: number): Promise<{ mrp: number; rate: number }> {
  const got = await app.page.evaluate((r) => {
    const heads = [...document.querySelectorAll('.ag-header-cell[col-id]')].filter((h) => !h.closest('ngb-modal-window'));
    const id = (re: RegExp) => heads.find((h) => re.test(((h as HTMLElement).innerText || '').trim()))?.getAttribute('col-id') || '';
    const val = (col: string) => {
      if (!col) return '';
      const box = document.querySelector(`#txt-${col}-${r}`) as HTMLInputElement | null;
      if (box) return box.value;
      return [...document.querySelectorAll(`[role=row][row-index="${r}"] [col-id="${col}"]`)]
        .filter((c) => !c.closest('ngb-modal-window')).map((c) => ((c as HTMLElement).innerText || '').trim()).find(Boolean) || '';
    };
    return { mrp: val(id(/^m\.?\s*r\.?\s*p/i)), rate: val(id(/^rate/i) || 'salePurchaseRate') };
  }, row);
  await app.note(`Line ${row + 1}: MRP ${got.mrp}, Rate ${got.rate}`);
  return { mrp: os.num(got.mrp), rate: os.num(got.rate) };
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

/** In the batch window: click the batch's row and take it (Enter); a near-expiry question is answered Yes. */
async function takeBatch(app: App, batch: string): Promise<void> {
  await app.click(`xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName"][normalize-space()="${batch}"]`, { insideModal: true, note: `Batch ${batch}` });
  await app.sleep(1);
  await app.press('Enter', { note: `Take batch ${batch}` });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, ifText: 'xpir', note: 'Near-expiry question: Yes (when asked)' });
}

const lineBatch = (row: number, batch: string) => `xpath=(//div[@row-index="${row}"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`;

/** Qty of `row` (Pharma grid #txt-quantity; a two-unit grid #txt-unitToEnteredValue), Enter; the rate is kept. */
async function setQty(app: App, row: number, qty: number): Promise<void> {
  const box = (await app.page.locator(`#txt-unitToEnteredValue-${row}:visible`).count()) ? `#txt-unitToEnteredValue-${row}` : `#txt-quantity-${row}`;
  await app.press('Control+a', { target: box });
  await app.fill(box, qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.5);
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}`, optional: true, note: 'Keep the rate' });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true, note: "'Update Change Rate': Don't Store (when asked)" });
}

/** F10 (Bill Details / Patient / Bill Discount windows first) until Mode Of Payment; SAVE with nothing received. */
async function saveBill(app: App): Promise<void> {
  await app.pressUntil('F10', 'This is the total amount you need to collect', { note: 'F10 Save' });
  await app.clickText('SAVE', { insideModal: true, note: 'Mode Of Payment: SAVE (credit bill)' });
  await app.waitText('Sale Bill saved successfully');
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
