// TC_GARM_098: Sale challan / sale order of a parameter item carries variants into the bill   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Flow as seen live (sales/TC_GARM_084, TC_GARM_069, TC_GARM_086, passed): Barcode cell Enter -> Select Item -> QA_Shirt
// Enter -> 'Show All Parameter' (variant list: BarCode / balanceQty) -> variant Enter -> qty window row (#txt-qty-<n>) ->
// Esc back to the qty window -> F10 commits one QA_Shirt line. The challan form of QA Garment (Alt+C, lib screen key
// 'sale_challan') is assumed to have the same Barcode / variant flow; the sale bill's pending-challan window
// ('Load Pending Challan' = Selection) was never recorded (TODO live).
// Variant stock is read in the variant window (sum of every row with the colour and size): the sheet's 'Report > Stock
// Summary Parameter wise' window was never recorded (reports/TC_GARM_114 fixme).
// Test data: QA_Shirt variants 11110005 (Black/S) and 11110006 (Red/M); customer: a NEW debtor per run (QA_Party_GARM098_<time>, made from
// Select Party; the sheet names QA_Party_Debtor).
// Settings: Control Room 'Sale Challan' = Yes and 'Load Pending Challan' = Selection (put back after the test).
// QUESTION: the sheet's expected is 'reduced only once in total (by challan or by bill, per settings)': the spec asserts
// the total change from before the challan to after the bill is -1 per variant.
// Destructive: saves one sale challan and one sale bill in QA Garment (the sheet keeps them: it notes their numbers).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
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
const PARTY = os.freshName('QA_Party_GARM098');
const BLACK_S = '11110005';
const RED_M = '11110006';

test('Sale challan of a parameter item carries variants into the bill → QA Garment → Sale Challan for QA_Party_Debtor: QA_Shirt S/Black 1 + M/Red 1 → saved → Sale Bill for QA_Party_Debtor pulls the pending challan → line keeps S/Black 1 and M/Red 1 → saved → stock of each variant reduced once (-1), not twice',
  { tag: ['@TC_GARM_098', '@p2', '@sales', '@garment', '@challan'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_098', createsData: true });
  let before: VRow[] = [];
  let afterChallan: VRow[] = [];
  let challanNo = '';
  let billNo = '';

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(CO);
    await app.ensureSetting('Sale Challan = Yes');
    await app.ensureSetting('Load Pending Challan = Selection');
    before = await variants(app);
  });

  await test.step('2. Open Sale > Challan (or Sale > Order), create new, party QA_Party_Debtor', async () => {
    await os.home(app);
    await app.openScreen('sale_challan', { note: 'Sale > Challan > Create (Alt+C)' });
    await app.sleep(4);
    await pickParty(app, PARTY);
    challanNo = await app.readValue('[formcontrolname="entryNo"]', 'challanNo', { note: 'Challan No.' });
  });

  await test.step('3. Add QA_Shirt: S/Black Qty 1, M/Red Qty 1; F10 in the variant window', async () => {
    await shirtLine(app, [{ barcode: BLACK_S, qty: 1 }, { barcode: RED_M, qty: 1 }]);
  });

  await test.step('4. Save the challan with F10; note its number', async () => {
    const said = await saveReturn(app);     // the F10 save loop (Mode Of Payment / questions answered), any document
    await app.note(`Challan ${challanNo}: ${said}`);
    if (!app.failed) expect(said, 'the challan is saved').toMatch(/Saved Successfully/i);
    await id.closePrint(app);
    await id.leaveSaleBill(app);
  });

  await test.step('5. Open Report > Stock Summary Parameter wise: note S/Black and M/Red', async () => {
    afterChallan = await variants(app);
    await app.note(`After the challan: S/Black ${stockOf(afterChallan, 'Black', 'S')}, M/Red ${stockOf(afterChallan, 'Red', 'M')} (before: ${stockOf(before, 'Black', 'S')}, ${stockOf(before, 'Red', 'M')})`);
  });

  await test.step('6. Open Sale > Bill, Alt+N, party QA_Party_Debtor, pull the pending challan / order into the bill', async () => {
    await os.home(app);
    await app.openScreen('sale_bill', { note: 'Sale > Bill, Alt+N' });
    await app.waitText('Invoice Value');
    await app.sleep(4);
    await pickParty(app, PARTY);
    billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    // TODO live: the pending-challan window of a sale bill (Load Pending Challan = Selection) was never recorded
    await app.waitText('Pending', { note: 'the pending challans of the party are offered' });
    await app.click(`xpath=(//ngb-modal-window//div[@role="row"][@row-index][contains(normalize-space(.),"${challanNo}")])[1]`, { insideModal: true, note: `Challan ${challanNo}` });
    await app.press('Space', { optional: true, note: 'Select the challan' });
    await app.press('Enter', { note: 'Load it' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Load")]', { insideModal: true, optional: true, note: 'OK / Load (when the window has one)' });
    await app.sleep(3);
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and normalize-space()="${SHIRT}"]`, { note: 'the bill has the QA_Shirt line of the challan' });
  });

  await test.step("7. Open the QA_Shirt line's variant window and look at the variants", async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'QA_Shirt line' });
    await app.sleep(1.5);
    await app.screenshot('TC_GARM_098_line');
    if (app.failed) return;
    const qty = os.num(await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]').innerText().catch(() => ''));
    // Parameter Info panel (side-screen, one <p> per value, as in sales/TC_GARM_086)
    const info = (await app.page.locator('side-screen').allInnerTexts().catch(() => [] as string[])).join(' ').replace(/\s+/g, ' ');
    await app.note(`Line 1 qty ${qty}; Parameter Info: ${info}`);
    expect(qty, 'the bill line has both variants: qty 2').toBe(2);
    for (const v of ['Black', 'S', 'Red', 'M']) expect(info.split(' '), `Bill line keeps the variant value ${v}`).toContain(v);
  });

  await test.step('8. Press F10 (or End) to save the bill; note the bill no. from the save message', async () => {
    await it.toPrintWindow(app);
    await app.note(`Saved bill ${billNo} from challan ${challanNo}`);
    await id.closePrint(app);
    await id.leaveSaleBill(app);
  });

  await test.step('9. Read Stock Summary Parameter wise again', async () => {
    const after = await variants(app);
    if (app.failed) return;
    await app.note(`Stock S/Black ${stockOf(before, 'Black', 'S')} -> ${stockOf(afterChallan, 'Black', 'S')} -> ${stockOf(after, 'Black', 'S')}; M/Red ${stockOf(before, 'Red', 'M')} -> ${stockOf(afterChallan, 'Red', 'M')} -> ${stockOf(after, 'Red', 'M')}`);
    expect(stockOf(after, 'Black', 'S'), 'S/Black stock reduced only once in total (-1), not twice').toBe(stockOf(before, 'Black', 'S') - 1);
    expect(stockOf(after, 'Red', 'M'), 'M/Red stock reduced only once in total (-1), not twice').toBe(stockOf(before, 'Red', 'M') - 1);
  });
});
