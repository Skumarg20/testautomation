// TC_GARM_057: Two variants of one item in a sale: line qty = sum, amount = sum, rate = amount / qty   (P1)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) only checked the line quantity, never the rate, amount, tax or
// save, and picked the variants by an unverified colour column.
// Flow as seen live (sales/TC_GARM_084 and TC_GARM_069, passed): Barcode cell Enter -> Select Item -> QA_Shirt Enter ->
// 'Show All Parameter' (variant list, BarCode / balanceQty) -> variant Enter -> qty window row (#txt-qty-<n>) -> Esc back
// to the qty window -> F10 commits one QA_Shirt line (col-ids quantity, salePurchaseRate, DisplayAmount).
// Test data: QA Garment's QA_Shirt variants (QA-SH2 rows: 11110005 Black/S 20 pcs, 11110006 Red/M 10 pcs); customer
// QA_Party_Debtor (created from Select Party when missing). The sheet's sale rates 500 / 600 are TYPED in the qty
// window's Sale Rate column (TODO live: that column is found by its header 'Sale Rate').
// QUESTION: the QA data has M.R.P 350 (Black/S) and 399 (Red/M); a rate above M.R.P is refused in other companies
// ('As Per M.R.P Allowed Upto'), so 500 / 600 may be refused here. The sheet's values are asserted as written.
// QUESTION: QA Garment is GST Unregistered (backend/framework/qa_company.py: tax is always 0 there); the sheet expects
// GST 5% = 80.00 and Invoice Value 1680.00. Asserted as the sheet says.
// Destructive: saves one sale bill in QA Garment; it is deleted at the end (GST Invoice List, steps of TC_GARM_084).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as it from '../../lib/invoiceTemplateSteps';
import * as id from '../../lib/invoiceDesign';

const CO = 'QA Garment';
const PARTY = 'QA_Party_Debtor';
const SHIRT = 'QA_Shirt';
const LINES = [{ barcode: '11110005', name: 'S/Black', qty: 2, rate: 500 }, { barcode: '11110006', name: 'M/Red', qty: 1, rate: 600 }];

/** Party from Select Party (Space on Party Name); created as a debtor when missing. */
async function pickParty(app: App, party: string): Promise<void> {
  await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
  // Space on Party Name opens Select Party (the path of lib/invoiceDesign.saveSaleBill, live-verified by TC_038)
  await app.press('Space', { unlessText: 'Select Party', note: 'Open Select Party' });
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

/** The column id of a header of the open qty window ('' when none). */
async function qtyCol(app: App, header: string): Promise<string> {
  return String(await app.page.evaluate((h) => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    const hd = [...(m?.querySelectorAll('.ag-header-cell[col-id]') ?? [])].find((e) => ((e as HTMLElement).innerText || '').trim().toLowerCase() === h.toLowerCase());
    return hd?.getAttribute('col-id') ?? '';
  }, header).catch(() => ''));
}

/** Type `value` in the column `header` of row `row` of the qty window (TODO live: column found by its header). */
async function qtyCell(app: App, row: number, header: string, value: number): Promise<void> {
  const col = (await qtyCol(app, header)) || `no-${header.replace(/\W+/g, '')}`;
  const box = `#txt-${col}-${row}`;
  await app.click(`xpath=(//ngb-modal-window//div[@row-index="${row}"]//div[@col-id="${col}"])[last()]`, { insideModal: true, note: `${header} of variant row ${row + 1}` });
  await app.sleep(0.8);
  await app.press('Control+a', { target: box });
  await app.fill(box, value, { insideModal: true, note: `${header} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.5);
}

/** A cell of bill line 1. */
const lineCell = (app: App, col: string) => app.page.locator(`xpath=(//div[@row-index="0"]//div[@col-id="${col}"])[1]`).innerText().then((t) => t.trim()).catch(() => '');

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

test('Two variants of one item in a sale → QA Garment → Sale Bill for QA_Party_Debtor → QA_Shirt S/Black qty 2 at 500 + M/Red qty 1 at 600 → F10 → one line Qty 3, Amount 1600.00, Rate 533.333 → GST 5% = 80.00, Invoice Value 1680.00 → bill saves',
  { tag: ['@TC_GARM_057', '@p1', '@sales', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_057', createsData: true });
  let billNo = '';
  let saved = false;

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
      await os.home(app);
    });

    await test.step("2. Open Sale > Bill and press Alt+N (new 'Sale Bill' tab)", async () => {
      await app.openScreen('sale_bill', { note: 'Sale > Bill, Alt+N' });
      await app.waitText('Invoice Value');
      await app.sleep(4);
    });

    await test.step("3. Party: press Enter, pick QA_Party_Debtor in 'Select Party', Enter (focus moves to Store / Barcode cell)", async () => {
      await pickParty(app, PARTY);
    });

    await test.step("4. On the empty Barcode cell press Enter - 'Select Item' opens; pick QA_Shirt and press Enter - the variant list opens", async () => {
      await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
      billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
      await app.press('Enter', { note: 'Enter on the empty Barcode cell' });
      await app.waitText('Total no of items', { note: "'Select Item' opens" });
      await app.sleep(2);
      await app.fill('input#searchItems', SHIRT, { insideModal: true });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${SHIRT}"]`);
      await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
      await app.waitText('Show All Parameter');
      await app.sleep(2);
    });

    await test.step('5-6. Choose S/Black: Qty 2 (Sale Rate 500); add M/Red: Qty 1 (Sale Rate 600)', async () => {
      for (const [i, l] of LINES.entries()) {
        await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"${l.barcode}")]`, { insideModal: true, note: `Variant ${l.name} (${l.barcode})` });
        await app.press('Enter');
        await app.sleep(1.5);
        await app.assertVisible(`#txt-qty-${i}:focus`, { note: `qty window row ${i + 1}` });
        await app.press('Control+a');
        await app.press(String(l.qty), { note: `Qty ${l.qty}` });
        await app.press('Enter');
        await app.sleep(2);
      }
      await app.press('Escape', { note: 'Close the variant list (back to the qty window)' });
      await app.sleep(1.5);
      for (const [i, l] of LINES.entries()) await qtyCell(app, i, 'Sale Rate', l.rate);
    });

    await test.step('7. Press F10 to commit the variants to the bill', async () => {
      await app.press('F10', { note: 'Commit the qty window to the bill' });
      await app.sleep(2.5);
    });

    await test.step('8. Read the QA_Shirt line: Qty, Rate, Amount; then the tax and Invoice Value', async () => {
      await app.screenshot('TC_GARM_057_line');
      if (app.failed) return;
      const line = { item: await lineCell(app, 'itemLinkID'), qty: await lineCell(app, 'quantity'), rate: await lineCell(app, 'salePurchaseRate'), amount: await lineCell(app, 'DisplayAmount') };
      const value = await it.invoiceValue(app);
      await app.note(`Line 1: ${JSON.stringify(line)}; Invoice Value ${value}`);
      const qty = LINES.reduce((s, l) => s + l.qty, 0);                     // 3
      const amount = LINES.reduce((s, l) => s + l.qty * l.rate, 0);         // 1600
      expect(line.item, 'one QA_Shirt line').toBe(SHIRT);
      expect.soft(os.num(line.qty), `Line Qty ${qty}`).toBe(qty);
      expect.soft(os.num(line.amount), `Amount ${amount.toFixed(2)}`).toBeCloseTo(amount, 2);
      expect.soft(line.rate, `Rate ${(amount / qty).toFixed(3)} (amount / qty, 3 decimals)`).toContain((amount / qty).toFixed(3));
      expect.soft(Math.round((value - amount) * 100) / 100, `GST 5% = ${(amount * 0.05).toFixed(2)}`).toBe(Math.round(amount * 5) / 100);
      expect.soft(value, `Invoice Value ${(amount * 1.05).toFixed(2)}`).toBeCloseTo(amount * 1.05, 2);
      expect(test.info().errors, 'line qty / amount / rate / tax / invoice value as the sheet').toHaveLength(0);
    });

    await test.step('9. Press F10 (or End) to save the bill; note the bill no. from the save message', async () => {
      await it.toPrintWindow(app);
      saved = !app.failed;
      await app.note(`Saved bill ${billNo}`);
      await id.closePrint(app);
      await id.leaveSaleBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await id.leaveSaleBill(app);
      if (saved && billNo) await deleteBill(app, billNo);
      await os.home(app);
    });
  }
});
