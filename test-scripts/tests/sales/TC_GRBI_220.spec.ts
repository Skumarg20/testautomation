// TC_GRBI_220: Ask Party/Cash on Bill Conversion from Counter Sale: Billing defaults to Cash, Supermarket asks party   (P2; sales, trade Supermarket / Billing)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run); its selectors were reused only where a live spec proves them.
// Expected (sheet): Billing [General]: default Cash; the converted bill is on Cash without a party prompt | Supermarket: default ask party; the party ledger list opens on conversion
// Test data the script makes itself: one counter sale line (QA_Item_GST5) for this run's customer number custNo(1) in each company; both converted bills are saved on Cash and deleted.
// Data notes:
//   Registry 287 (6th index 0 = ask party, 1 = cash; types 3 and 5 = 1). QUESTION: the Control Room label 'Ask Party/Cash
//   on Bill Conversion from Counter Sale' and its option words ('Cash' / 'Ask Party') were never seen live.
//   Counter Sale is set Yes in each company and put back to the value read before (the fixture puts back only in the
//   last company).
// Destructive: yes - creates data / changes settings, only in the QA company; cleaned up / put back as noted.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as more from '../../lib/outstandingMoreSteps';
import * as data from '../../lib/testData';
import * as cr from '../../lib/controlRoom';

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

test("Ask Party/Cash on Bill Conversion from Counter Sale: Billing defaults to Cash, Supermarket asks party", { tag: ["@TC_GRBI_220", "@p2", "@sales", "@counter-sale"] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_220', createsData: true });

  const c1 = custNo(1);
  const bills: Record<string, string> = {};

  /** Counter Sale = Yes in the open company; returns the value it had. */
  async function counterSaleOn(): Promise<string> {
    const was = (await cr.readSetting(app.page, 'Counter Sale')).value;
    await app.setSetting('Counter Sale = Yes');
    await app.reload();
    return was;
  }

  /** Steps 2-3 in the open company: a counter sale line, Convert to Bill, customer id, Save. */
  async function convertOne(): Promise<void> {
    await openCounterSale(app);
    await addLine(app, c1, 'QA_Item_GST5', 1);
    await stay(app);
    await convertWindow(app, c1);
    await app.click('#btn-Save', { insideModal: true, note: 'Save' });
    await app.waitText('Sale Bill');
  }

  let was = '';
  await test.step("1. In QA Billing General open Settings > Control Room > Configure > Counter Sale tab and read 'Ask Party/Cash on Bill Conversion from Counter Sale'", async () => {
    await app.useCompany('QA Billing General');
    await data.ensureItem(app, 'QA_Item_GST5');
    was = await counterSaleOn();
    // Billing [General]: default Cash
    await app.assertSetting('Ask Party/Cash on Bill Conversion from Counter Sale = Cash', { note: 'QA Billing General: Cash' });
  });

  await test.step("2. Press Alt+A, add a counter sale line, click 'Convert to Bill', type the customer id, Save", async () => {
    await convertOne();
  });

  await test.step("3. Watch the ledger step of the Sale Bill", async () => {
    // Billing [General]: the converted bill is on Cash without a party prompt
    expect(await partyWindow(app, 5000), 'no party prompt (Billing [General])').toBe(false);
    await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'the converted bill is on Cash' });
    await app.screenshot('TC_GRBI_220_billing');
    bills['QA Billing General'] = await saveSaleBill(app);
    await os.deleteBill(app, bills['QA Billing General']);
    await app.setSetting(`Counter Sale = ${was}`, { note: 'Counter Sale back in QA Billing General' });
  });

  await test.step("4. Repeat steps 1-3 in QA Grocery", async () => {
    await app.useCompany('QA Grocery');
    await data.ensureItem(app, 'QA_Item_GST5');
    was = await counterSaleOn();
    // Supermarket: default ask party
    await app.assertSetting('Ask Party/Cash on Bill Conversion from Counter Sale = Ask Party', { note: 'QA Grocery: ask party' });
    await convertOne();
    // Supermarket: the party ledger list opens on conversion
    expect(await partyWindow(app, 8000), 'the party ledger list opens (Supermarket)').toBe(true);
    await app.screenshot('TC_GRBI_220_grocery');
    await os.pickParty(app, 'Cash Account');
    bills['QA Grocery'] = await saveSaleBill(app);
    await os.deleteBill(app, bills['QA Grocery']);
    await app.setSetting(`Counter Sale = ${was}`, { note: 'Counter Sale back in QA Grocery' });
    await os.home(app);
  });
});
