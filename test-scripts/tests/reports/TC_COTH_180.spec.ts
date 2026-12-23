// TC_COTH_180: Daily flow 9: profit shown on the sale bill equals that bill in the Gross Profit report   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (the TC_COTH_174 bill, made here so the case stands alone): a NEW item
// QA_Item_COTH_180_<time> (testData.ensureItem: PCS, first HSN, a GST category, Company Others), bought 4 at 100 from a NEW
// supplier QA_Supplier_COTH_180_<time> (cost 100), and sold 4 x 150 to a NEW debtor QA_Party_COTH_180_<time>.
// Expected values derived from that data: profit 4 x (150 - 100) = 200.00, Sales 600.00, Cost 400.00.
// Data notes: company QA GST Billing General (os.COMPANY). Calculation Type in Sale = Exclusive via ensureSetting (put back by
// the fixture). Alt+F10 profit window 'Net Profit' (sales/TC_CSAL_146, passed live). Gross Profit report: Report > Management
// Report > Gross Profit, filter window 'Gross Profit/Loss' (Calculation, Report Type Summary/Detailed, Date) - careportal
// 303109, backend/knowledge/inventory.yaml.
// QUESTION: the drill-down from the Gross Profit summary to the bill-wise view is UNVERIFIED in the sheet (Enter on the
// bill-date row); the filter's selects are found by their captions.
// Destructive: creates an item, a supplier, a party, a purchase bill and a sale bill in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as rs from '../../lib/outstandingReportSteps';

// ---- item, purchase and sale steps for a NEW item (local: the lib sale steps are fixed to QA_Item_Exempt at rate 50).
// Purchase: lib/purchaseSteps.ts + lib/testData.ts (as testData.buyBatch, live 15-Dec-2026); sale: the steps of
// os.saleBill / os.itemLine (live 11-Dec-2026) with the item and the rate typed.

/** Purchase bill of `qty` x `item` at `rate` from `supplier` (created when missing); Invoice No. `inv`. */
async function buy(app: App, supplier: string, inv: string, item: string, qty: number, rate: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, supplier);
  await pur.billHeader(app, inv);
  const ready = async () => await app.page.locator('#txt-itemLinkID-0').first().isVisible().catch(() => false)
    || await app.page.getByText('Select Item').first().isVisible().catch(() => false);
  if (!(await ready()) && !app.failed) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Line 1: Product cell' });
    await app.sleep(1.5);
  }
  await pur.itemLine(app, 0, item, qty, 0, rate, 200);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
}

/** In the open bill / return: line 1 = `qty` x `item` at `rate` (typed). */
async function itemLineAt(app: App, item: string, qty: number, rate: number): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.press('Enter', { optional: true, ifText: 'Closing Qty.', note: 'Take the batch (batch-wise company only)' });
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  await setQtyRate(app, qty, rate);
}

/** Qty and Rate of line 1 (select all, type, Enter); Disc empty; a loss alert answered Yes. */
async function setQtyRate(app: App, qty: number, rate: number): Promise<void> {
  if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', rate, { note: `Rate ${rate}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc 1 % empty' });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, ifText: 'Loss', note: 'Loss alert: Yes (when shown)' });
}

/** Credit sale bill of `qty` x `item` at `rate` for `party` (`create`: the party is made first). Returns the Bill No. */
async function sell(app: App, party: string, create: boolean, item: string, qty: number, rate: number): Promise<string> {
  await os.newSaleBill(app);
  if (create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await itemLineAt(app, item, qty, rate);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await os.saveBill(app);
  return no;
}
// ---- end of item, purchase and sale steps

const LAST = '(//ngb-modal-window)[last()]';
/** The amount written after `label` in `text` (e.g. 'Net Profit 200.00'). */
const after = (text: string, label: RegExp) => { const m = text.match(new RegExp(label.source + '\\D{0,20}?(-?[\\d,]+(?:\\.\\d+)?)', 'i')); return m ? os.num(m[1]) : NaN; };

/** Choose in the select captioned `label` of the open window the option starting with `want`. */
async function pick(app: App, label: string, want: string): Promise<void> {
  const sel = `xpath=(${LAST}//*[starts-with(normalize-space(text()),"${label}")]/following::select[1])[1]`;
  const opt = await app.page.locator(sel).first().evaluate((e, w) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())
    .find((t) => t.toLowerCase().startsWith(String(w).toLowerCase())) || '', want).catch(() => '');
  await app.select(sel, opt || want, { insideModal: true, note: `${label}: ${opt || want}` });
  await app.sleep(1);
}

test('Daily flow 9: profit shown on the sale bill equals that bill in the Gross Profit report',
  { tag: ['@TC_COTH_180', '@p2', '@reports', '@e2e'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_180', createsData: true });
  const item = os.freshName('QA_Item_COTH_180');
  const supplier = os.freshName('QA_Supplier_COTH_180');
  const party = os.freshName('QA_Party_COTH_180');
  const inv = os.freshName('QA180').replace('_', '');
  let bill = '';
  let netProfit = NaN;

  await test.step('Precondition: Calculation Type in Sale = Exclusive; the TC_COTH_174 bill (4 x 150, cost 100)', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Calculation Type in Sale = Exclusive');
    await td.ensureItem(app, item);
    await buy(app, supplier, inv, item, 4, 100);
    bill = await sell(app, party, true, item, 4, 150);
    expect(bill, 'the bill is saved with a number').toBeTruthy();
  });

  await test.step('1. Press Alt+M (Sale > Bill list), find the TC_COTH_174 bill and open it with the pencil (Edit)', async () => {
    await os.openBill(app, bill);
  });

  await test.step('2. Click the item line and press Alt+F10: the profit window opens', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Item line' });
    await app.press('Alt+F10', { note: 'Alt+F10 profit window' });
    await app.waitText('Net Profit');
    await app.sleep(1.5);
  });

  await test.step('3. Read Cost, Net Profit and Profit %; press Esc; close the bill without saving (Esc, Yes)', async () => {
    const text = (await app.page.locator(`xpath=${LAST}`).innerText().catch(() => '')).replace(/\s+/g, ' ');
    await app.note(`Profit window: ${text.slice(0, 400)}`);
    await app.screenshot('TC_COTH_180_altf10');
    netProfit = after(text, /Net Profit/);
    expect(netProfit, 'Alt+F10 profit of the bill = 200.00 (4 x (150 - 100))').toBe(200);
    await app.press('Escape', { note: 'Close the profit window' });
    await app.sleep(1);
    await app.press('Escape', { note: 'Close the bill' });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving: Yes' });
    await app.sleep(2);
    await os.home(app);
  });

  await test.step("4. Open Report > Management Report > 'Gross Profit'; Date Range = the bill date, Report Type = Detail", async () => {
    await app.openScreen('report');
    await app.clickText('Management Report', { note: 'Management Report tab' });
    await app.sleep(1.5);
    await app.clickText('Gross Profit', { note: 'Gross Profit' });
    await app.waitText('Gross Profit');
    await app.sleep(2);
    await pick(app, 'Date', 'Today');          // the bill date is today
    await pick(app, 'Report Type', 'Detail');
    await app.click(`xpath=(${LAST}//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btn-OK" or @id="btn-Ok"])[1]`, { insideModal: true, note: 'OK' });
    await app.sleep(5);
  });

  await test.step('5. Drill down to the bill date (Enter) to reach the bill-wise view', async () => {
    const day = os.todayDash();
    const cell = `xpath=(//div[@role="row"]//div[@col-id][contains(normalize-space(),"${day}") or contains(normalize-space(),"${day.replace(/-/g, '/')}")])[1]`;
    if (!(await app.page.locator(`xpath=//div[@role="row"]//div[@col-id][normalize-space()="${bill}"]`).count())) {
      await app.click(cell, { note: `Bill date ${day}` });
      await app.press('Enter', { target: cell, note: 'Enter: bill-wise view' });
      await app.sleep(4);
    }
  });

  await test.step('6. Find the row with the same Bill No. and read Sales, Cost, Gross Profit, Profit %', async () => {
    const g = await rs.readGrid(app);
    await app.screenshot('TC_COTH_180_gp');
    const row = g.rows.find((r) => Object.values(r).some((v) => v.split(/\s+/)[0] === bill));
    expect(row, `bill ${bill} has a row in the bill-wise view`).toBeTruthy();
    const get = (re: RegExp) => { const k = Object.keys(row!).find((h) => !h.startsWith('col:') && re.test(h)); return k ? os.num(row![k]) : NaN; };
    const sales = get(/^\W*sales?/i);
    const cost = get(/^\W*cost/i);
    const gp = get(/gross\s*profit/i);
    await app.note(`Gross Profit row: Sales ${sales}, Cost ${cost}, Gross Profit ${gp}, Profit % ${get(/%/)}`);
    expect(sales, 'Sales 600.00').toBe(600);
    expect(cost, 'Cost 400.00').toBe(400);
    expect(gp, 'Gross Profit 200.00').toBe(200);
    expect(gp, 'the same profit as Alt+F10').toBe(netProfit);
  });

  await os.home(app);
});
