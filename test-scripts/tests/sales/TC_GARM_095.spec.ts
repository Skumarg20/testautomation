// TC_GARM_095: Sale return of a variant with zero current stock is not blocked by a stock check (MBC-16211)   (P1)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) assumed M/Red was already at 0.
// Flow as seen live (sales/TC_GARM_084, TC_GARM_069, TC_GARM_086, passed): Barcode cell Enter -> Select Item -> QA_Shirt
// Enter -> 'Show All Parameter' (variant list: BarCode / balanceQty) -> variant Enter -> qty window row (#txt-qty-<n>) ->
// Esc back to the qty window -> F10 commits one QA_Shirt line. The sale-return form of QA Garment was never recorded: it
// is assumed to have the same Barcode / variant flow, and its 'Returns of Bills' window is closed for a manual return as
// in lib/outstandingSteps.saleReturn (TODO live).
// Variant stock is read in that variant window (sum of every row with the colour and size, e.g. 11110001 + 11110005 for
// Black/S): the sheet's 'Report > Stock Summary Parameter wise' window was never recorded (reports/TC_GARM_114 fixme).
// Test data the script makes itself: the precondition 'M/Red sold out to QA_Party_Debtor (stock 0)' - one sale bill
// sells every M/Red variant row's whole stock to QA_Party_Debtor (a NEW debtor per run, QA_Party_GARM095_<time>, made from Select Party; the sheet names QA_Party_Debtor). That bill is
// deleted at the end (GST Invoice List, the clean-up steps of sales/TC_GARM_084), so the other tests get M/Red back.
// Settings: Control Room 'Negative stock allowed' = No (put back after the test by the fixture).
// Destructive: saves one sale return in QA Garment (kept, the sheet notes its number) and one sell-out bill (deleted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as it from '../../lib/invoiceTemplateSteps';
import * as id from '../../lib/invoiceDesign';
import * as bs from '../../lib/barcodeSteps';

const CO = 'QA Garment';
const SHIRT = 'QA_Shirt';
type VRow = { barcode: string; cells: string[]; stock: number };
type Line = { barcode: string; qty: number };

/** Text of every open window. */
async function windows(app: App): Promise<string> {
  return (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
}

/**
 * Every variant row of QA_Shirt with its stock, read in a new sale bill's variant window (the steps of
 * lib/barcodeSteps.variantStock: Barcode cell Enter -> Select Item -> QA_Shirt Enter -> 'Show All Parameter', columns
 * BarCode / balanceQty, as in the passing sales/TC_GARM_069); the bill is left without saving.
 */
async function variants(app: App): Promise<VRow[]> {
  if (app.failed) return [];
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill (only to read the variant stock)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list' });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell' });
  await app.press('Enter');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', SHIRT, { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { note: 'QA_Shirt: variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  const raw = (await app.page.evaluate(() => {
    const by: Record<string, Record<string, string>> = {};
    document.querySelectorAll('ngb-modal-window [role=row][row-index]').forEach((r) => {
      const k = r.getAttribute('row-index') || '';
      by[k] = by[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => {
        const t = ((c as HTMLElement).innerText || '').trim();
        if (t) by[k][c.getAttribute('col-id') || ''] = t;
      });
    });
    return Object.values(by).filter((r) => r.BarCode).map((r) => ({ barcode: r.BarCode, cells: Object.values(r), stock: r.balanceQty || '0' }));
  }).catch(() => [])) as { barcode: string; cells: string[]; stock: string }[];
  await app.press('Escape', { note: 'Close the variant list' });
  await id.leaveSaleBill(app);
  const rows = raw.map((r) => ({ barcode: r.barcode, cells: r.cells, stock: os.num(r.stock) }));
  await app.note(`QA_Shirt variant stock: ${JSON.stringify(rows.map((r) => [r.barcode, r.cells.join('/'), r.stock]))}`);
  return rows;
}

/** Total stock of the variant `color` / `size` (every variant row with both values, e.g. Black + S). */
const stockOf = (rows: VRow[], color: string, size: string) =>
  rows.filter((r) => r.cells.includes(color) && r.cells.includes(size)).reduce((s, r) => s + r.stock, 0);

/** Party from Select Party (Space on Party Name, or the list the document opened itself); created when missing. */
async function pickParty(app: App, party: string): Promise<void> {
  if (!(await app.page.getByText('Select Party').first().isVisible().catch(() => false))) {
    await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
    await app.press('Space', { unlessText: 'Select Party', note: 'Open Select Party' });
  }
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  if (!app.failed && !(await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`).count())) {
    await app.note(`TEST DATA: ${party} is missing: creating it`);
    await os.createParty(app, party);
  } else {
    await os.pickParty(app, party);
  }
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party ${party}` });
}

/** Line 1: QA_Shirt from its variant list, one qty-window row per variant (by barcode), committed with F10. */
async function shirtLine(app: App, lines: Line[]): Promise<void> {
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Product / Barcode cell of line 1' });
  await app.press('Enter', { note: 'Enter on the empty Barcode cell: Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', SHIRT, { insideModal: true });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${SHIRT}"]`);
  await app.press('Enter', { note: 'QA_Shirt: the variant window opens' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  for (const [i, l] of lines.entries()) {
    await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"${l.barcode}")]`, { insideModal: true, note: `Variant ${l.barcode}` });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.assertVisible(`#txt-qty-${i}:focus`, { note: `qty window row ${i + 1}` });
    await app.press('Control+a');
    for (const ch of String(l.qty)) await app.press(ch, { note: `Qty ${l.qty}` });
    await app.press('Enter');
    await app.sleep(2);
  }
  await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
  await app.sleep(1.5);
  await app.press('F10', { note: 'OK (F10): commit the variants to the document' });
  await app.sleep(2.5);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and normalize-space()="${SHIRT}"]`, { note: 'Line 1 is QA_Shirt' });
}

/** Sale > Bill for `party` with the QA_Shirt variants `lines`, saved (Mode Of Payment SAVE). Returns the Bill No. */
async function saleBill(app: App, party: string, lines: Line[]): Promise<string> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill, Alt+N' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await pickParty(app, party);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await shirtLine(app, lines);
  await it.toPrintWindow(app);
  await id.closePrint(app);
  await id.leaveSaleBill(app);
  return no;
}

/** Sale > Return > Create for `party`; 'Returns of Bills' closed (manual return, as lib/outstandingSteps.saleReturn). */
async function openReturn(app: App, party: string): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_return', { note: 'Sale > Return > Create' });
  await app.sleep(3);
  await pickParty(app, party);
  await app.waitText('Returns of Bills', { optional: true, timeoutMs: 6000 });
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, optional: true, ifText: 'Returns of Bills', note: 'Close Returns of Bills: manual return' });
  await app.sleep(2);
}

/** F10 on the open return until it is saved: 'Allow Without Bill No.?' Yes, Mode Of Payment SAVE. Stops at any other
 *  window (a stock / quantity message) so the caller can read it. Returns what the app said. */
async function saveReturn(app: App): Promise<string> {
  const since = await bs.mark(app);
  for (let i = 0; i < 6 && !app.failed; i++) {
    if (/Saved Successfully/i.test(await bs.said(app, since))) break;
    const win = await windows(app);
    if (/Allow Without Bill No/i.test(win)) await app.click('#btnYes', { insideModal: true, note: 'Allow Without Bill No.? Yes' });
    else if (/Mode Of Payment|total amount you need to collect/i.test(win)) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE" or normalize-space()="Save"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    else if (/Bill Adjustment/i.test(win)) await app.press('F10', { note: 'Bill Adjustment: F10' });
    else if (/Select Format/i.test(win)) break;
    else if (win.trim()) break;
    else await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  return bs.said(app, since);
}

/** '1,000.00 Dr' -> 1000, '200.00 Cr' -> -200 */
const signed = (s: string) => (/\bCr\b/i.test(s) ? -1 : 1) * os.num(s);

// the sheet's customer is QA_Party_Debtor; a NEW one per run keeps its sales, returns and balance to this test only
const PARTY = os.freshName('QA_Party_GARM095');
const RED_M = '11110006';

/** GST Invoice List -> three dots of the bill -> Delete -> Yes (the clean-up of sales/TC_GARM_084, passed). */
async function deleteBill(app: App, no: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+m', { note: 'Sale Bill list' });
  await app.sleep(4);
  const row = `//div[@role="row"][.//div[@col-id][normalize-space()="${no}"]]`;
  await app.click(`xpath=${row}//div[@col-id][normalize-space()="${no}"]`, { note: `Bill ${no}` });
  await app.click(`xpath=${row}//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Three dots' });
  await app.sleep(1);
  await app.click(`xpath=${row}//*[contains(@class,"dropdown-item") and normalize-space()="Delete"]`, { note: 'Delete' });
  await app.waitText('Do you want to delete this');
  await app.click('#btnYes', { insideModal: true, note: 'Yes, delete' });
  await app.sleep(3);
  await os.home(app);
}

test('Sale return of a variant with zero current stock is not blocked by a stock check (MBC-16211) → QA Garment, negative stock not allowed → M/Red sold out to QA_Party_Debtor (stock 0) → Sale Return, QA_Shirt M/Red Qty 1 → no stock warning → saves → M/Red stock 1',
  { tag: ['@TC_GARM_095', '@p1', '@sales', '@garment', '@sale-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_095', createsData: true });
  let sellOut = '';
  let said = '';

  await app.useCompany(CO);
  await app.ensureSetting('Negative stock allowed = No');
  // precondition data (sheet): M/Red sold out to QA_Party_Debtor (stock 0) - every M/Red row with stock is sold in one bill
  const now = await variants(app);
  const red = now.filter((r) => r.cells.includes('Red') && r.cells.includes('M') && r.stock > 0);
  if (red.length) sellOut = await saleBill(app, PARTY, red.map((r) => ({ barcode: r.barcode, qty: r.stock })));
  const before = await variants(app);

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      if (!app.failed) expect(stockOf(before, 'Red', 'M'), 'precondition: M/Red stock 0').toBe(0);
      await os.home(app);
    });

    await test.step('2-3. Open Sale > Return and create a new return; Party: pick QA_Party_Debtor', async () => {
      await openReturn(app, PARTY);
    });

    await test.step('4. Pick QA_Shirt; variant window: M/Red Qty 1; OK', async () => {
      const since = await bs.mark(app);
      await shirtLine(app, [{ barcode: RED_M, qty: 1 }]);
      said = await bs.said(app, since);
    });

    await test.step('5. Press F10 (or End) to save the bill; note the bill no. from the save message', async () => {
      const crNo = await app.readValue('[formcontrolname="entryNo"]', 'crNo', { note: 'Return (Cr. Note) No.' });
      const saved = await saveReturn(app);
      said = `${said} | ${saved}`;
      await app.note(`Return ${crNo}: ${saved}`);
      if (app.failed) return;
      expect(said, "No stock warning / 'stock not available' message during entry or save").not.toMatch(/stock (is )?not (available|sufficient)|negative stock|insufficient|no stock/i);
      expect(saved, 'Return saves').toMatch(/Saved Successfully/i);
      await id.closePrint(app);
      await id.leaveSaleBill(app);
    });

    await test.step('6. Open Report > Stock Summary Parameter wise: read M/Red', async () => {
      // read in the variant window (balanceQty, live-verified): the report's window was never recorded (reports/TC_GARM_114)
      const after = await variants(app);
      if (app.failed) return;
      expect(stockOf(after, 'Red', 'M'), 'M/Red stock becomes 1').toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await id.leaveSaleBill(app);
      // the sell-out bill was only test data: deleting it gives the M/Red stock back to the other tests
      if (sellOut) await deleteBill(app, sellOut);
      await os.home(app);
    });
  }
});
