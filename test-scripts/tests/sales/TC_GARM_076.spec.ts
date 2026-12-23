// TC_GARM_076: Discount % per variant in the qty window reduces that variant's amount   (P1)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) guessed the qty window's column ids.
// Flow as seen live (sales/TC_GARM_084, TC_GARM_069, passed): Barcode cell Enter -> Select Item -> QA_Shirt Enter ->
// 'Show All Parameter' -> variant Enter -> qty window row (#txt-qty-<n>) -> Esc back to the qty window -> F10 commits.
// The qty window's Sale Rate / Disc % / Amount columns were never recorded: they are found by their header text
// (TODO live).
// Test data: QA_Shirt variants 11110005 (Black/S) and 11110006 (Red/M) of QA Garment; customer QA_Party_Debtor (created
// from Select Party when missing). The sheet's rates 500 / 600 are typed in the qty window.
// QUESTION: the QA data has M.R.P 350 (Black/S) and 399 (Red/M); a rate above M.R.P may be refused. Sheet values asserted.
// Settings: Control Room 'Discount parameter wise' = Yes (Garment default, setting 4339; put back after the test).
// Not destructive: the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';

const CO = 'QA Garment';
const PARTY = 'QA_Party_Debtor';
const SHIRT = 'QA_Shirt';
const LINES = [{ barcode: '11110005', name: 'S/Black', qty: 2, rate: 500, disc: 10 }, { barcode: '11110006', name: 'M/Red', qty: 1, rate: 600, disc: 0 }];

async function pickParty(app: App, party: string): Promise<void> {
  await app.click('[formcontrolname="ledgerName"]', { note: 'Party Name' });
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

async function qtyCol(app: App, header: string): Promise<string> {
  return String(await app.page.evaluate((h) => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    const hd = [...(m?.querySelectorAll('.ag-header-cell[col-id]') ?? [])].find((e) => ((e as HTMLElement).innerText || '').trim().toLowerCase() === h.toLowerCase());
    return hd?.getAttribute('col-id') ?? '';
  }, header).catch(() => ''));
}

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

/** Amount column of row `row` of the qty window. */
async function qtyAmount(app: App, row: number): Promise<number> {
  const col = await qtyCol(app, 'Amount');
  const t = await app.page.locator(`xpath=(//ngb-modal-window//div[@row-index="${row}"]//div[@col-id="${col}"])[last()]`).innerText().catch(() => '');
  return os.num(t);
}

test("Discount % per variant in the qty window reduces that variant's amount → QA Garment, Discount parameter wise = Yes → Sale Bill for QA_Party_Debtor → QA_Shirt S/Black Qty 2, Rate 500, Disc 10% → 900.00; M/Red Qty 1, Rate 600, Disc 0 → 600.00 → F10 → line amount 1500.00 → closed without saving",
  { tag: ['@TC_GARM_076', '@p1', '@sales', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_076', createsData: false });

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
      await app.ensureSetting('Discount parameter wise = Yes');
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
      await app.press('Enter', { note: 'Enter on the empty Barcode cell' });
      await app.waitText('Total no of items');
      await app.sleep(2);
      await app.fill('input#searchItems', SHIRT, { insideModal: true });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${SHIRT}"]`);
      await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
      await app.waitText('Show All Parameter');
      await app.sleep(2);
    });

    await test.step('5-6. Choose S/Black: Qty 2, Sale Rate 500, Disc % 10; choose M/Red: Qty 1, Sale Rate 600, Disc % 0', async () => {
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
      for (const [i, l] of LINES.entries()) {
        await qtyCell(app, i, 'Sale Rate', l.rate);
        await qtyCell(app, i, 'Disc %', l.disc);
      }
    });

    await test.step('7. Read the Amount column in the qty window', async () => {
      await app.screenshot('TC_GARM_076_qty_window');
      if (app.failed) return;
      for (const [i, l] of LINES.entries()) {
        const want = l.qty * l.rate * (1 - l.disc / 100);                  // 900.00 / 600.00
        const got = await qtyAmount(app, i);
        await app.note(`qty window ${l.name}: Amount ${got}`);
        expect.soft(got, `${l.name} Amount ${want.toFixed(2)} (${l.qty} x ${l.rate} - ${l.disc}%)`).toBeCloseTo(want, 2);
      }
      expect(test.info().errors, 'S/Black 900.00, M/Red 600.00').toHaveLength(0);
    });

    await test.step('8. Press F10 and read the QA_Shirt line amount', async () => {
      await app.press('F10', { note: 'Commit the qty window to the bill' });
      await app.sleep(2.5);
      await app.screenshot('TC_GARM_076_line');
      if (app.failed) return;
      const item = (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]').innerText().catch(() => '')).trim();
      const amount = os.num(await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="DisplayAmount"])[1]').innerText().catch(() => ''));
      const want = LINES.reduce((s, l) => s + l.qty * l.rate * (1 - l.disc / 100), 0);   // 1500
      await app.note(`Line 1: ${item} amount ${amount}`);
      expect(item, 'the line is QA_Shirt').toBe(SHIRT);
      expect(amount, `QA_Shirt line amount ${want.toFixed(2)} (taxable value before GST)`).toBeCloseTo(want, 2);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('9. Close the bill with Esc without saving', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
      });
    });
  }
});
