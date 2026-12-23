// TC_GRBI_217: Bill Conversion for a customer id with no lines shows 'Customer Id <id> not found!'   (P2; sales, trade Supermarket / Billing)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run); its selectors were reused only where a live spec proves them.
// Expected (sheet): Message 'Customer Id 7 not found!' | No Sale Bill opens
// Test data the script makes itself: none (customer id 7 must have no pending lines; checked first).
// Data notes:
//   Live TC_CSAL_114 (QA Grocery): an unknown id gives 'Customer Id 99 not found!' and no Sale Bill opens. The sheet
//   precondition 'lines only for customer 1' only matters for id 7 having none; that is checked before the steps.
//   The sheet says 'Press F10' in the Bill Conversion window (live clicked its Save button; F10 is its host key, KB 7.2).
// Destructive: yes - creates data / changes settings, only in the QA company; cleaned up / put back as noted.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ------------------------------------------------------------------------------------------------ Counter Sale (local)
// Live-verified (TC_CSAL_114/115, TC_SALE_159, Nov-2026): Alt+A opens 'Counter Sale [Multi Customers]'; the line's
// customer box #txt-Customer-<n>; Enter on it, Enter again opens the Items window ('Total no of items', input#searchItems,
// row col-id Product); grid columns Customer / itemLinkID / Amount; F10 = Convert to Bill ('Bill Conversion', #fromCustId,
// #btn-Save -> 'Sale Bill'); F8 = Merge ('Merge Customer Number', #fromCustId, #toCustId, #btn-Save).
// NOT seen live: the Qty / Rate / Disc. columns (found by their heading), the Delete control of a line.
const CS = 'Counter Sale [Multi Customers]';
type CsRow = { idx: number; cust: string; item: string; qty: number; rate: number; amount: number };

/** Customer numbers of this run (4 digits; the Bill Conversion / Merge boxes take 4). Counter Sale lines stay pending per
 *  user until converted, so the sheet's customer no. 1 / 2 / 3 are this run's own numbers: other runs' lines never mix in. */
const BASE = 1000 + (Math.floor(Date.now() / 1000) % 8000);
const custNo = (k: number) => String(BASE + k);

/** Sale > Counter Sale (Alt+A): the Counter Sale window is open. */
async function openCounterSale(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+A', { note: 'Counter Sale (Alt+A)' });
  await app.waitText(CS);
  await app.sleep(3);
}

/** The lines of the Counter Sale grid (pending lines of every customer). */
async function csRows(app: App): Promise<CsRow[]> {
  const raw = await app.page.evaluate(() => {
    const heads = ([...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).filter((h) => !h.closest('ngb-modal-window'));
    const colOf = (re: RegExp, dflt: string) => heads.find((h) => re.test((h.innerText || '').trim()))?.getAttribute('col-id') || dflt;
    const qtyId = colOf(/^qty/i, 'Qty');
    const rateId = colOf(/^rate/i, 'Rate');
    const by: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const k = r.getAttribute('row-index') || '';
      by[k] = by[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => {
        const inp = c.querySelector('input') as HTMLInputElement | null;
        const t = ((c as HTMLElement).innerText || '').trim() || (inp ? inp.value.trim() : '');
        if (t) by[k][c.getAttribute('col-id') || ''] = t;
      });
    });
    return Object.entries(by).map(([k, v]) => ({ idx: Number(k), cust: v.Customer || '', item: v.itemLinkID || '',
      qty: v[qtyId] || '', rate: v[rateId] || '', amount: v.Amount || '' }));
  });
  const rows = raw.filter((r) => r.item.trim()).map((r) => ({ idx: r.idx, cust: r.cust.trim(), item: r.item.trim(),
    qty: os.num(r.qty), rate: os.num(r.rate), amount: os.num(r.amount) }));
  await app.note(`Counter Sale lines: ${JSON.stringify(rows)}`);
  return rows;
}
const linesOf = (rows: CsRow[], cust: string) => rows.filter((r) => r.cust === cust);

/** Column id of the Counter Sale grid whose heading matches `re` (Qty, Rate, Disc.: never seen live). */
async function csCol(app: App, re: RegExp, dflt: string): Promise<string> {
  const id = await app.page.evaluate((src) => {
    const rx = new RegExp(src, 'i');
    const h = ([...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[])
      .filter((e) => !e.closest('ngb-modal-window')).find((e) => rx.test((e.innerText || '').trim()));
    return h ? h.getAttribute('col-id') : null;
  }, re.source);
  return id || dflt;
}

/** Type `value` into the grid cell `col` of line `row` (the cell's box #txt-<col>-<row> opens on the cell). */
async function csCell(app: App, row: number, col: string, value: number | string, note: string): Promise<void> {
  const box = `#txt-${col}-${row}`;
  await app.press('Control+A', { target: box, note });
  for (const ch of String(value)) await app.press(ch, { target: box });
  await app.press('Enter', { target: box, note: `${note}: ${value}` });
  await app.sleep(2);
}

/** On the empty line: customer no. `cust` (Enter), the Items window, `item` (batch if asked), Qty `qty` (Enter). */
async function addLine(app: App, cust: string, item: string, qty: number): Promise<void> {
  const rows = await csRows(app);
  const n = rows.length ? Math.max(...rows.map((r) => r.idx)) + 1 : 0;   // the empty line below the pending ones
  const box = `#txt-Customer-${n}`;
  await app.press('Control+A', { target: box, note: `Customer field of line ${n + 1}` });
  for (const ch of cust) await app.press(ch, { target: box });
  await app.press('Enter', { target: box, note: `Customer no. ${cust}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Enter opens the Items window' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${item}"]`, { insideModal: true, note: `Item ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  if (await os.seen(app, 'Closing Qty.')) {
    await app.press('Enter', { note: 'Pick the batch (asked)' });
    await app.sleep(2);
  }
  if (qty !== 1) await csCell(app, n, await csCol(app, /^qty/i, 'Qty'), qty, `Qty of line ${n + 1}`);
}

/** Esc on the empty next line: the app asks to leave; No keeps Counter Sale open (the lines are stored already). */
async function stay(app: App): Promise<void> {
  await app.press('Escape', { note: 'Leave the empty next line' });
  await app.clickText('No', { insideModal: true, optional: true, note: 'No: stay in Counter Sale' });
  await app.sleep(1);
}

/** Merge (F8): Enter Customer Id `from`, Replace with CustId `to`, Save. */
async function merge(app: App, from: string, to: string): Promise<void> {
  await app.press('F8', { note: 'Merge (F8)' });
  await app.waitText('Merge Customer Number');
  await app.fill('#fromCustId', from, { insideModal: true, note: `Enter Customer Id ${from}` });
  await app.fill('#toCustId', to, { insideModal: true, note: `Replace with CustId ${to}` });
  await app.click('#btn-Save', { insideModal: true, note: 'F10 Save' });
  await app.sleep(3);
}

/** Convert to Bill (F10 in Counter Sale, live) -> 'Bill Conversion' -> customer id `cust` typed (not saved yet). */
async function convertWindow(app: App, cust: string): Promise<void> {
  await app.press('F10', { note: 'Convert to Bill (F10)' });
  await app.waitText('Bill Conversion');
  await app.sleep(1);
  await app.fill('#fromCustId', cust, { insideModal: true, note: `Customer id ${cust}` });
}

test("Bill Conversion for a customer id with no lines shows 'Customer Id <id> not found!'", { tag: ["@TC_GRBI_217", "@p2", "@sales", "@counter-sale"] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_217', createsData: true });

  await test.step('0. Preconditions (not sheet steps): QA Grocery, Counter Sale = Yes, no counter sale line of customer 7', async () => {
    await app.useCompany('QA Grocery');
    await app.setSetting('Counter Sale = Yes');
    await app.reload();
    await openCounterSale(app);
    expect(linesOf(await csRows(app), '7'), 'customer 7 has no pending lines').toEqual([]);
  });

  await test.step("1. Press Alt+A (or open Sale > Counter Sale) - the Counter Sale window opens", async () => {
    await openCounterSale(app);
  });

  await test.step("2. Click 'Convert to Bill'", async () => {
    await app.press('F10', { note: "'Convert to Bill' (F10)" });
    await app.waitText('Bill Conversion');
  });

  await test.step("3. Type customer id 7", async () => {
    await app.fill('#fromCustId', '7', { insideModal: true, note: 'customer id 7' });
  });

  await test.step("4. Press F10", async () => {
    await app.press('F10', { target: '#fromCustId', note: 'F10' });
    // Message 'Customer Id 7 not found!'
    await app.waitText('Customer Id 7 not found!');
    await app.screenshot('TC_GRBI_217');
    await app.sleep(2);
    // No Sale Bill opens
    await app.assertNoText('Sale Bill 1');
    await app.assertNotVisible('[formcontrolname="ledgerName"]', { note: 'no Sale Bill form' });
  });

  await os.home(app);
});
