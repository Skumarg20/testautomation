// TC_CHEM_048: Merge Batch Required = Yes: purchase of an existing batch name adds to that batch   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run), which used the shared QA_BATCH_ITEM / QA_B_OK of other cases.
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C048_<time> (the sheet's QA_Supplier), a
// debtor QA_Party_C048_<time>, a batch item QA_It_C048_<time> with batch K<hhmmss> (the sheet's QA_B_OK): 5 pcs, exp
// 12/2028, MRP 80 (lib/testData buyBatch). Step 2-4 buy 10 more of the SAME batch name, same expiry and MRP, on purchase
// bill QA-MB-<time>.
// Expected (sheet): only one K row; its stock = old stock + 10 (no duplicate batch with the same name).
// Setting: 'Merge Batch Required?' = Yes (QA Pharma baseline No); the fixture puts the original back after the test.
// Destructive: creates an item, a supplier, a debtor and two purchase bills in QA Pharma Distribution; no sale is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as pur from '../../lib/purchaseSteps';

const PHARMA = 'QA Pharma Distribution';
const PARTY_BOX = '[formcontrolname="ledgerName"]';

test('Merge Batch Required = Yes: purchase of an existing batch name adds to that batch',
  { tag: ['@TC_CHEM_048', '@p2', '@sales', '@batch', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_048', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C048');
  const supplier = os.freshName('QA_Sup_C048');
  const party = os.freshName('QA_Party_C048');
  const K = `K${t}`;
  const inv = `QA-MB-${t}`;
  let old = 0;

  await test.step("Precondition: Company QA Pharma Distribution; Control Room 'Merge Batch Required?' = Yes; item with stocked batch K (made by this run: 5 pcs, exp 12-2028)", async () => {
    await app.useCompany(PHARMA);
    await td.ensureItem(app, item);
    await td.buyBatch(app, { item, batch: K, mmyy: '1228', qty: 5, supplier });
    await os.home(app);
    await app.setSetting('Merge Batch Required? = Yes');
    await app.assertSetting('Merge Batch Required? = Yes');
  });

  await test.step('1. Note the Closing Qty. of batch K (new sale bill > the item > batch window; Esc)', async () => {
    await newBill(app, party, true);   // the debtor of this run is created from Select Party (Create/F2)
    await pickItem(app, 0, item);
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    const rows = await batchRows(app);
    old = rows.find((r) => r.batch === K)?.closing ?? NaN;
    expect(old, `Closing Qty. of ${K} (5 bought by this run)`).toBe(5);
    await os.home(app);
  });

  await test.step(`2. Open Purchase > Bill > Create; the supplier of this run; Party Bill No. ${inv}`, async () => {
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, supplier);
    await pur.billHeader(app, inv);
  });

  await test.step(`3. Product = the item; Batch K with the same MRP and expiry 12/2028; Qty 10`, async () => {
    await productCell(app);
    await pur.pickItem(app, item);
    await pur.newBatch(app, K);
    await pur.expiry(app, '1228', 'Enter');
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
    await pur.cell(app, 'quantity', 10);
    await pur.cell(app, 'free', 0);
    await pur.cell(app, 'salePurchaseRate', 50);
    await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
    await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item discount' });
    if (await app.page.getByText('Batch Details').first().isVisible().catch(() => false)) {
      // the same MRP as the first purchase of K (lib/testData buyBatch: MRP 80, rate A 70)
      await app.fill('#txtmrp', '80', { insideModal: true, optional: true, note: 'MRP 80 (same as batch K)' });
      await app.fill('#txtratea', '70', { insideModal: true, optional: true, note: 'Sale rate A 70' });
      for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Close the batch window' });
    }
    await app.sleep(1.5);
  });

  await test.step('4. Press F10 (Save)', async () => {
    await pur.savePurchaseBill(app);
    await pur.leaveBill(app);
  });

  await test.step('5. New Sale Bill > the item; look at the batch window', async () => {
    await newBill(app, party);
    await pickItem(app, 0, item);
    await app.waitText('Closing Qty.', { note: 'Batch window' });
    await app.sleep(1.5);
    const rows = await batchRows(app);
    const ks = rows.filter((r) => r.batch === K);
    expect(ks.length, `only one ${K} row (no duplicate batch with the same name)`).toBe(1);
    expect(ks[0].closing, `${K} stock = old stock ${old} + 10`).toBe(old + 10);
    await os.home(app);
  });
});

// ------------------------------------------------------------------------------------------------ local steps

/** Purchase grid line 1: reach the Product cell (the cursor may stay on Invoice Date; lib/testData buyBatch, 15-Dec-2026). */
async function productCell(app: App): Promise<void> {
  const ready = async () => (await app.page.locator('#txt-itemLinkID-0').first().isVisible().catch(() => false))
    || (await app.page.getByText('Select Item').first().isVisible().catch(() => false));
  if (await ready()) return;
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Line 1: Product cell' });
  await app.sleep(1.5);
  if (!(await ready())) { await app.press('Enter', { note: 'Enter on the Product cell' }); await app.sleep(1.5); }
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
