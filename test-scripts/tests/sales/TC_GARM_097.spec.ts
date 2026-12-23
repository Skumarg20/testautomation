// TC_GARM_097: Sale return quantity of a variant above the quantity sold to that party   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used QA_Party_Debtor, whose earlier sales make 'sold 2' untrue.
// Flow as seen live (sales/TC_GARM_084, TC_GARM_069, TC_GARM_086, passed): Barcode cell Enter -> Select Item -> QA_Shirt
// Enter -> 'Show All Parameter' (variant list: BarCode / balanceQty) -> variant Enter -> qty window row (#txt-qty-<n>) ->
// Esc back to the qty window -> F10 commits one QA_Shirt line. The sale-return form of QA Garment was never recorded: it
// is assumed to have the same Barcode / variant flow, and its 'Returns of Bills' window is closed for a manual return as
// in lib/outstandingSteps.saleReturn (TODO live).
// Variant stock is read in that variant window (sum of every row with the colour and size, e.g. 11110001 + 11110005 for
// Black/S): the sheet's 'Report > Stock Summary Parameter wise' window was never recorded (reports/TC_GARM_114 fixme).
// Test data the script makes itself: a NEW customer per run (QA_Party_GARM097_<time>, created from Select Party) and
// its only sale: QA_Shirt S/Black (11110005) x2.
// QUESTION: the sheet's expected result is a record ('record whether Qty 3 is refused'; 'if accepted ... record as a
// gap'), with no KB rule (MBC-14377 / MBC-15917 only removed the stock cap). The spec asserts the refusal (accepting is
// called a gap by the sheet); the refusal message text is not defined.
// Destructive: saves one sale bill (kept); the return is saved only if the app accepts it (then it is the gap).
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

const BLACK_S = '11110005';

test('Sale return quantity of a variant above the quantity sold to that party → QA Garment → new party bought QA_Shirt S/Black x2 (its only sale) → Sale Return, S/Black Qty 3 → refused with a message, not saved',
  { tag: ['@TC_GARM_097', '@p2', '@sales', '@garment', '@sale-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_097', createsData: true });
  const party = os.freshName('QA_Party_GARM097');   // a party whose ONLY sale is the one below
  let said = '';
  let saved = '';

  // precondition data (sheet): the party bought S/Black x2 (only sale to this party)
  await app.useCompany(CO);
  const billNo = await saleBill(app, party, [{ barcode: BLACK_S, qty: 2 }]);
  await app.note(`Precondition sale to ${party}: bill ${billNo}`);
  const before = await variants(app);

  await test.step('1. Log in and open company QA Garment', async () => {
    await os.home(app);
  });

  await test.step('2-3. Open Sale > Return and create a new return; Party: pick the party', async () => {
    await openReturn(app, party);
  });

  await test.step('4-5. Pick QA_Shirt; variant window: S/Black Qty 3; OK; read any message', async () => {
    const since = await bs.mark(app);
    await shirtLine(app, [{ barcode: BLACK_S, qty: 3 }]);
    said = await bs.said(app, since);
    await app.note(`S/Black Qty 3 (2 sold): ${said || '(nothing shown)'}`);
  });

  await test.step('6-7. Press F10 to save and read the message; if it saved, note the return no.; otherwise close with Esc', async () => {
    const crNo = await app.readValue('[formcontrolname="entryNo"]', 'crNo', { note: 'Return (Cr. Note) No.' });
    saved = await saveReturn(app);
    await app.note(`Return ${crNo} save: ${saved || '(nothing shown)'}`);
    await app.screenshot('TC_GARM_097_save');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    const after = await variants(app);
    if (app.failed) return;
    const gap = stockOf(after, 'Black', 'S') - stockOf(before, 'Black', 'S');
    await app.note(`S/Black stock change: ${gap} (3 = the return was accepted: a gap)`);
    // QUESTION: the sheet only says "record whether Qty 3 (> 2 sold) is refused"; accepting it is called a gap, so the
    // refusal is asserted. The message text is not defined (no KB rule) - any refusal message is accepted.
    expect(saved, 'Qty 3 (> 2 sold) is refused: the return is not saved').not.toMatch(/Saved Successfully/i);
    expect(`${said} | ${saved}`.replace(/\|/g, '').trim(), 'the refusal shows a message').not.toBe('');
    expect(gap, 'S/Black stock does not go up by 3').not.toBe(3);
  });
});
