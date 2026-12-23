// TC_CHEM_041: Show only available stock in Batch Window = Yes hides zero-stock batches   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run), which relied on the shared QA_BATCH_ITEM / QA_B_ZERO data of other cases.
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C041_<time>, a debtor QA_Party_C041_<time>,
// a batch item QA_It_C041_<time> with batch Z<hhmmss> (1 pc, exp 12/2028; the sheet's QA_B_ZERO) and K<hhmmss>
// (5 pcs, exp 09/2027). Step 1 sells the 1 pc of Z on a saved credit sale bill, so Z's stock is 0.
// Expected (sheet): Yes -> Z is not listed; No -> Z is listed with Closing Qty. 0.
// Setting: 'Show only available stock in Batch Windows - Sale' = Yes, then No; the fixture puts the original back after
// the test; step 9 also sets Yes as the sheet says.
// Destructive: creates an item, a supplier, a debtor, two purchase bills and one sale bill (1 pc) in QA Pharma
// Distribution; the sale bill stays (deletion is off in the QA Pharma baseline).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const PHARMA = 'QA Pharma Distribution';
const PARTY_BOX = '[formcontrolname="ledgerName"]';
// QUESTION: the sheet marks this Control Room label UNVERIFIED (it is not in the QA crawl of 548 rows): if the step
// says 'No Control Room setting labelled ...', what is the exact label of setting 146 (showOnlyAvailStockBatchWindow)?
const SETTING = 'Show only available stock in Batch Windows - Sale';

test('Show only available stock in Batch Window = Yes hides zero-stock batches',
  { tag: ['@TC_CHEM_041', '@p2', '@sales', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_041', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C041');
  const supplier = os.freshName('QA_Sup_C041');
  const party = os.freshName('QA_Party_C041');
  const [Z, K] = [`Z${t}`, `K${t}`];

  await test.step(`Precondition: Company QA Pharma Distribution; Control Room '${SETTING}' = Yes (default); item with batch Z (1 pc) and K (5 pcs) made by this run`, async () => {
    await app.useCompany(PHARMA);
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: Z, mmyy: '1228', qty: 1, supplier });
    await td.buyBatch(app, { item, batch: K, mmyy: '0927', qty: 5, supplier });
    await os.home(app);
    await app.setSetting(`${SETTING} = Yes`);
  });

  await test.step('1. Sell the 1 pc of batch Z (QA_B_ZERO of the sheet) on a sale bill (F10) so its stock is 0', async () => {
    await newBill(app, party, true);   // the debtor of this run is created from Select Party (Create/F2)
    await pickItem(app, 0, item);
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    const before = await batchRows(app);
    expect(before.find((r) => r.batch === Z)?.closing, `batch ${Z} has 1 pc before the sale`).toBe(1);
    await takeBatch(app, Z);
    await app.assertVisible(lineBatch(0, Z), { note: `Line 1 is batch ${Z}` });
    await setQty(app, 0, 1);
    await saveBill(app);
    await os.home(app);
  });

  await test.step("2-5. Alt+N (new Sale Bill); Enter on Date; in 'Select Party' search the party and Enter; Product cell of row 1, pick the item; the batch window opens", async () => {
    await newBill(app, party);
    await pickItem(app, 0, item);
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
  });

  await test.step('6. Read the batches listed; Esc and leave without saving', async () => {
    const rows = await batchRows(app);
    expect(rows.map((r) => r.batch), `Yes: the sold-out batch ${Z} is not listed`).not.toContain(Z);
    expect(rows.map((r) => r.batch), `batch ${K} (in stock) is listed`).toContain(K);
    await os.home(app);
  });

  await test.step('7. Set the setting to No in Control Room', async () => {
    await app.setSetting(`${SETTING} = No`);
    await app.assertSetting(`${SETTING} = No`);
  });

  await test.step('8. Repeat steps 2-5; read the batches', async () => {
    await newBill(app, party);
    await pickItem(app, 0, item);
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    const rows = await batchRows(app);
    const z = rows.find((r) => r.batch === Z);
    expect(z, `No: the sold-out batch ${Z} is listed`).toBeTruthy();
    expect(z!.closing, `No: ${Z} shows Closing Qty. 0`).toBe(0);
  });

  await test.step('9. Esc; restore Yes', async () => {
    await os.home(app);
    await app.setSetting(`${SETTING} = Yes`);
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
