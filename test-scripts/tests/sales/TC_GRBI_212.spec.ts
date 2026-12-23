// TC_GRBI_212: Counter Sale (multi customers): lines for customer 1 and customer 2 are kept separately   (P1; sales, trade Supermarket / Billing)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run); its selectors were reused only where a live spec proves them.
// Expected (sheet): After reopening, item A is still under customer 1 and items B, C under customer 2 | Customer-wise totals are unchanged
// Test data the script makes itself: this run's own customer numbers (custNo(1), custNo(2): 4 digits from the clock) for the sheet's customer no. 1 and 2; items A, B, C = QA_Item_GST12, QA_Item_GST5, QA_Item_Exempt (created by testData.ensureItem when missing).
// Data notes:
//   Counter Sale lines are written at once and stay pending per user until converted (pos-counter-sale.md 7.1), so
//   fixed numbers 1 / 2 would mix with lines other runs left. Clean-up (not a sheet step): the lines are converted to
//   one Sale Bill on Cash and that bill is deleted (live-proven conversion and delete).
//   QUESTION: an item created by ensureItem has no stock; Counter Sale may refuse it (then restock it in QA Grocery).
// Destructive: yes - creates data / changes settings, only in the QA company; cleaned up / put back as noted.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as more from '../../lib/outstandingMoreSteps';
import * as data from '../../lib/testData';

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

// ------------------------------------------------------------------------------------------------ Sale Bill (local)
const PARTY_WIN = 'xpath=//ngb-modal-window[.//*[contains(normalize-space(text()),"Select Party")]]';

/** Is the party ledger window ('Select Party') open within `ms`? (polled; app.waitText would open it itself) */
async function partyWindow(app: App, ms: number): Promise<boolean> {
  const win = app.page.locator(PARTY_WIN);
  for (let t = 0; t <= ms; t += 250) {
    if (await win.first().isVisible().catch(() => false)) return true;
    await app.page.waitForTimeout(250);
  }
  return false;
}

/** Lines of the open Sale Bill: product and quantity. */
async function billLines(app: App): Promise<{ item: string; qty: number }[]> {
  const raw = await app.page.evaluate(() => {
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
    return Object.values(by).map((v) => ({ item: v.itemLinkID || '', qty: v.quantity || v.unitToEnteredValue || '' }));
  });
  const lines = raw.filter((r) => r.item.trim()).map((r) => ({ item: r.item.trim(), qty: os.num(r.qty) }));
  await app.note(`Sale Bill lines: ${JSON.stringify(lines)}`);
  return lines;
}

/** Invoice Value of the open bill (the bill-value-text box, as os.setQty checks it). */
async function invoiceValue(app: App): Promise<number> {
  const t = await app.page.locator('xpath=//div[contains(@class,"bill-value-text")]').first().innerText().catch(() => '');
  await app.note(`Invoice Value: ${t.trim()}`);
  return os.num(t);
}

/** The converted Sale Bill: Enter on the party field and take the Cash ledger (a Supermarket company asks the party). */
async function cashLedger(app: App): Promise<void> {
  if (!(await partyWindow(app, 4000))) {
    await app.press('Enter', { target: '[formcontrolname="ledgerName"]', note: 'Enter on the party field' });
    await app.sleep(2);
  }
  if (await partyWindow(app, 2000)) await os.pickParty(app, 'Cash Account');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'The bill is on the Cash ledger' });
}

/** Save the open Sale Bill (F10; Mode Of Payment, when asked, gets the whole Invoice Value in cash). Returns the Bill No. */
async function saveSaleBill(app: App): Promise<string> {
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const value = await invoiceValue(app);
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 5; i++) {
    if (/Saved Successfully/i.test(await toasts())) break;
    if (await os.seen(app, 'Mode Of Payment')) {
      await more.mopCash(app, value);
      await more.mopSave(app);
      break;
    }
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  await app.waitText('Sale Bill Saved Successfully');
  await os.home(app);
  return no;
}

/** Clean-up (not a sheet step): this run's pending lines of `custs` are merged into the first, converted to a Sale Bill on
 *  Cash and saved, and that bill is deleted (stock comes back), with the live-proven conversion and bill delete. */
async function clearLines(app: App, custs: string[]): Promise<void> {
  await openCounterSale(app);
  const left = (await csRows(app)).filter((r) => custs.includes(r.cust));
  if (!left.length) { await os.home(app); return; }
  const to = left[0].cust;
  for (const c of [...new Set(left.map((r) => r.cust))]) if (c !== to) await merge(app, c, to);
  await convertWindow(app, to);
  await app.click('#btn-Save', { insideModal: true, note: 'Save (F10)' });
  await app.waitText('Sale Bill');
  await app.sleep(4);
  await cashLedger(app);
  const no = await saveSaleBill(app);
  await os.deleteBill(app, no);
  await os.home(app);
}

test("Counter Sale (multi customers): lines for customer 1 and customer 2 are kept separately", { tag: ["@TC_GRBI_212", "@p1", "@sales", "@counter-sale"] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_212', createsData: true });

  const c1 = custNo(1);
  const c2 = custNo(2);
  const [A, B, C] = ['QA_Item_GST12', 'QA_Item_GST5', 'QA_Item_Exempt'];
  let before: Record<string, number> = {};
  const totals = (rows: CsRow[]) => ({ [c1]: linesOf(rows, c1).reduce((s, r) => s + r.amount, 0), [c2]: linesOf(rows, c2).reduce((s, r) => s + r.amount, 0) });

  await test.step('0. Preconditions (not sheet steps): QA Grocery, Control Room Counter Sale = Yes, items A, B, C with stock', async () => {
    await app.useCompany('QA Grocery');
    await app.setSetting('Counter Sale = Yes');
    for (const it of [A, B, C]) await data.ensureItem(app, it);
    await app.reload();
  });

  await test.step("1. Press Alt+A (or open Sale > Counter Sale) - the Counter Sale window opens", async () => {
    await openCounterSale(app);
  });

  await test.step("2-3. In the customer field press Enter, type customer no. 1 and press Enter; In the Items window pick item A, pick the batch if asked, type Qty 2 and press Enter", async () => {
    await addLine(app, c1, A, 2);
    const l = linesOf(await csRows(app), c1);
    expect(l.map((r) => [r.item, r.qty]), `customer ${c1}: item A, Qty 2`).toEqual([[A, 2]]);
  });

  await test.step("4-5. In the customer field press Enter, type customer no. 2 and press Enter; In the Items window pick item B, pick the batch if asked, type Qty 1 and press Enter", async () => {
    await addLine(app, c2, B, 1);
  });

  await test.step("6. In the Items window pick item C, Qty 1, press Enter", async () => {
    await addLine(app, c2, C, 1);
    await stay(app);
    const l = linesOf(await csRows(app), c2);
    expect(l.map((r) => [r.item, r.qty]), `customer ${c2}: items B and C, Qty 1 each`).toEqual([[B, 1], [C, 1]]);
  });

  await test.step("7. Read the customer-wise totals", async () => {
    before = totals(await csRows(app));
    expect(before[c1], `customer ${c1} total`).toBeGreaterThan(0);
    expect(before[c2], `customer ${c2} total`).toBeGreaterThan(0);
    await app.screenshot('TC_GRBI_212_before');
  });

  await test.step("8. Close Counter Sale (Esc) and press Alt+A again", async () => {
    await os.home(app);                 // Esc / close Counter Sale
    await openCounterSale(app);         // Alt+A again
    const rows = await csRows(app);
    // After reopening, item A is still under customer 1 and items B, C under customer 2
    expect(linesOf(rows, c1).map((r) => [r.item, r.qty]), `item A still under customer ${c1}`).toEqual([[A, 2]]);
    expect(linesOf(rows, c2).map((r) => [r.item, r.qty]), `items B, C still under customer ${c2}`).toEqual([[B, 1], [C, 1]]);
    // Customer-wise totals are unchanged
    expect(totals(rows), 'customer-wise totals unchanged').toEqual(before);
    await app.screenshot('TC_GRBI_212_after');
  });

  await test.step('Clean-up (not a sheet step): convert this run\'s lines to a Sale Bill and delete it', async () => {
    await clearLines(app, [c1, c2]);
  });
});
