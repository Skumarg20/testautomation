// TC_CHEM_043: Quantity more than the selected batch stock is refused when negative stock is not allowed   (P1)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run), which used the shared QA_B_ZERO batch of other cases.
// Test data the script makes itself (fresh names each run): a supplier QA_Sup_C043_<time>, a debtor QA_Party_C043_<time>,
// a batch item QA_It_C043_<time> with ONE batch K<hhmmss> of 5 pcs (exp 12/2028; the sheet's QA_B_OK, "e.g. 5").
// Expected (sheet): a stock warning (AlertMsg.StockInNeg) and the qty above the batch stock (5 + 1 = 6) is not accepted;
// the bill cannot be saved with more than the batch stock.
// Setting: negative stock not allowed (the sheet gives no exact label; see QUESTION) - asked as a precondition only.
// Destructive: creates an item, a supplier, a debtor and one purchase bill in QA Pharma Distribution; the sale must not save.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const PHARMA = 'QA Pharma Distribution';
const PARTY_BOX = '[formcontrolname="ledgerName"]';
const MOP = 'This is the total amount you need to collect';

test('Quantity more than the selected batch stock is refused when negative stock is not allowed',
  { tag: ['@TC_CHEM_043', '@p1', '@sales', '@batch', '@negative-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_043', createsData: true });
  const t = os.freshName('x').slice(-6);
  const item = os.freshName('QA_It_C043');
  const supplier = os.freshName('QA_Sup_C043');
  const party = os.freshName('QA_Party_C043');
  const K = `K${t}`;
  let closing = 0;
  let toasts: () => Promise<string> = async () => '';

  await test.step('Precondition: Company QA Pharma Distribution; Control Room negative stock setting = No; item with batch K of 5 pcs (made by this run)', async () => {
    await app.useCompany(PHARMA);
    // QUESTION: the sheet does not name the Control Room label of negativeAllowed (setting 151, 'UNVERIFIED'); the
    // knowledge base has 'Allow Negative Stock Billing' (unverified). When no such row exists the QA baseline stays.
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

  await test.step('5. Note the Closing Qty. of batch K (e.g. 5); select it and press Enter', async () => {
    const rows = await batchRows(app);
    closing = rows.find((r) => r.batch === K)?.closing ?? NaN;
    expect(closing, `Closing Qty. of ${K} = the 5 pcs bought by this run`).toBe(5);
    await takeBatch(app, K);
    await app.assertVisible(lineBatch(0, K), { note: `Line 1 is batch ${K}` });
  });

  await test.step('6. Qty: closing qty + 1 (e.g. 6); press Enter', async () => {
    toasts = os.watchToasts(app);
    const box = (await app.page.locator('#txt-unitToEnteredValue-0:visible').count()) ? '#txt-unitToEnteredValue-0' : '#txt-quantity-0';
    await app.press('Control+a', { target: box });
    await app.fill(box, closing + 1, { note: `Qty ${closing + 1} (closing ${closing} + 1)` });
    await app.press('Enter', { target: box });
    await app.sleep(2.5);
  });

  await test.step('7. Read the warning', async () => {
    const said = `${await toasts()} ${await windowsText(app)}`.replace(/\s+/g, ' ');
    await app.note(`Warning after Qty ${closing + 1}: ${said || '(nothing)'}`);
    await app.screenshot('TC_CHEM_043_warning');
    // QUESTION: the text of AlertMsg.StockInNeg is UNVERIFIED in the sheet; the old script expected 'Stock Going In Negative'
    expect(said, 'a stock warning is shown').toMatch(/stock/i);
    // an alert with a single OK is closed (never a 'continue anyway' Yes)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Close the warning (OK)' });
    await app.sleep(1);
    const qty = await lineQty(app, 0);
    expect(qty, `the qty above the batch stock (${closing + 1}) is not accepted on the line`).not.toBe(closing + 1);
  });

  await test.step('8. Try F10 (Save)', async () => {
    const after = os.watchToasts(app);
    for (let i = 0; i < 3; i++) {
      if (await os.seen(app, MOP)) break;
      await app.press('F10', { note: 'F10 Save' });
      await app.sleep(2.5);
    }
    // if the app went on to Mode Of Payment, the save is finished as a user would, and must still be refused
    if (await os.seen(app, MOP)) await app.clickText('SAVE', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    await app.sleep(4);
    expect(await after(), 'the bill cannot be saved with more than the batch stock').not.toMatch(/saved successfully/i);
    // QUESTION: the expected result also says 'same on modification', but the sheet has no modification step (and
    // modification is off in the QA Pharma baseline); only the new bill is checked.
  });

  await test.step('9. Esc and leave without saving', async () => {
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

/** Quantity on line `row` (the edit box when it is open, else the cell text). */
async function lineQty(app: App, row: number): Promise<number> {
  const got = await app.page.evaluate((r) => {
    const box = (document.querySelector(`#txt-unitToEnteredValue-${r}`) || document.querySelector(`#txt-quantity-${r}`)) as HTMLInputElement | null;
    if (box) return box.value;
    const cell = [...document.querySelectorAll(`[role=row][row-index="${r}"] [col-id="quantity"], [role=row][row-index="${r}"] [col-id="unitToEnteredValue"]`)]
      .map((c) => ((c as HTMLElement).innerText || '').trim()).find(Boolean);
    return cell || '';
  }, row);
  await app.note(`Qty on line ${row + 1}: ${JSON.stringify(got)}`);
  return os.num(got);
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
