// TC_COTH_192: Daily flow 21: item-wise sale quantity equals the quantity billed during the day   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (flows 3, 14 and 17, made here so the case stands alone): a NEW item
// QA_Item_COTH_192_<time> (testData.ensureItem), bought 10 at 50 from a NEW supplier, then today: a sale of 4 at 60 to a
// NEW debtor (flow 3), the bill modified 4 -> 3 (flow 14) and a sale return of 1 (flow 17, manual return).
// Expected values derived from those flows: sold 3 (the modified bill counts once), returned 1, net 3 - 1 = 2.
// Data notes: company QA GST Billing General (os.COMPANY). Calculation Type in Sale = Exclusive via ensureSetting (put back
// by the fixture). Bill edit as os.openBill / os.modifyBill, return as os.saleReturn (live), with the new item.
// QUESTION: the Sales Analysis filter window (Date Range, Product Type, Template, Report Type, item filter) and whether the
// item-wise template nets returns are UNVERIFIED in the sheet; fields are found by their captions, columns by header words.
// Destructive: creates an item, a supplier, a party, a purchase, a sale bill (modified) and a sale return (left there).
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

/** Choose in the select captioned `label` (window or page) the option starting with `want`; optional when absent. */
async function pick(app: App, label: string, want: string, optional = false): Promise<void> {
  const sel = `xpath=(//*[starts-with(normalize-space(text()),"${label}")]/following::select[1])[1]`;
  const opt = await app.page.locator(sel).first().evaluate((e, w) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())
    .find((t) => t.toLowerCase().includes(String(w).toLowerCase())) || '', want).catch(() => '');
  await app.select(sel, opt || want, { optional, note: `${label}: ${opt || want}` });
  await app.sleep(1);
}

/** Manual sale return (Sale > Return): `qty` x `item` at `rate` for `party`, saved (steps of os.saleReturn). */
async function saleReturn(app: App, party: string, item: string, qty: number, rate: number): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_return', { note: 'Sale > Return > + (new Credit Note)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await os.pickParty(app, party);
  await app.waitText('Returns of Bills');
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, note: 'Close Bill Details: manual return' });
  await app.sleep(3);
  await itemLineAt(app, item, qty, rate);
  for (let i = 0; i < 3 && !(await app.page.locator('ngb-modal-window:visible').count()); i++) {
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Allow Without Bill No', note: 'Allow Without Bill No.? Yes' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true, ifText: 'Mode Of Payment', note: 'Mode Of Payment: SAVE, nothing paid' });
  await app.waitText('Sale Return Credit Note Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

test('Daily flow 21: item-wise sale quantity equals the quantity billed during the day',
  { tag: ['@TC_COTH_192', '@p2', '@reports', '@e2e'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_192', createsData: true });
  const item = os.freshName('QA_Item_COTH_192');
  const supplier = os.freshName('QA_Supplier_COTH_192');
  const party = os.freshName('QA_Party_COTH_192');
  const inv = os.freshName('QA192').replace('_', '');
  let row: rs.GridRow | undefined;

  await test.step('Precondition: flows 3 (sale 4), 14 (modify 4 -> 3) and 17 (sale return 1) done on the test item; note the quantities booked', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Calculation Type in Sale = Exclusive');
    await td.ensureItem(app, item);
    await buy(app, supplier, inv, item, 10, 50);
    const bill = await sell(app, party, true, item, 4, 60);
    // flow 14: modify the bill 4 -> 3
    await os.openBill(app, bill);
    await setQtyRate(app, 3, 60);
    await os.saveBill(app, { updated: true });
    // flow 17: sale return of 1
    await saleReturn(app, party, item, 1, 60);
  });

  await test.step("1. Click Report: 'Combined Report' opens; click the 'Inventory Report' tab", async () => {
    await os.home(app);
    await app.openScreen('report');
    await app.clickText('Inventory Report', { note: 'Inventory Report tab' });
    await app.sleep(1.5);
  });

  await test.step("2. Click 'Sales Analysis'", async () => {
    await app.clickText('Sales Analysis', { note: 'Sales Analysis' });
    await app.sleep(3);
  });

  await test.step('3. Date Range = the test day; Product Type Goods; Template item-wise; Report Type Summary', async () => {
    await pick(app, 'Date', 'Today');
    await pick(app, 'Product Type', 'Goods');
    await pick(app, 'Template', 'Item');
    await pick(app, 'Report Type', 'Summary');
  });

  await test.step('4. Select the test item if an item filter is offered; open the report', async () => {
    const box = app.page.locator(`xpath=(//*[starts-with(normalize-space(text()),"Item")]/following::input[1])[1]`).first();
    if (await box.isVisible().catch(() => false)) {
      await app.fill(`xpath=(//*[starts-with(normalize-space(text()),"Item")]/following::input[1])[1]`, item, { optional: true, note: `Item filter ${item}` });
      await app.sleep(2);
      await app.click(`xpath=(//*[@role="option" or @role="gridcell" or self::li][normalize-space()="${item}"])[1]`, { optional: true, note: `Pick ${item}` });
    }
    await app.click(`xpath=(${LAST}//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Show" or @id="btn-OK" or @id="btn-Ok"] | //button[normalize-space()="Show" or normalize-space()="OK"])[1]`, { note: 'Open the report' });
    await app.sleep(5);
  });

  await test.step('5. Read the quantity sold, the return quantity and the net quantity of the item', async () => {
    const g = await rs.readGrid(app);
    await app.screenshot('TC_COTH_192');
    await app.note(`Sales Analysis columns: ${JSON.stringify(g.heads)}`);
    row = g.rows.find((r) => Object.values(r).some((v) => v.trim() === item));
    expect(row, `the test item ${item} has a row`).toBeTruthy();
    const get = (re: RegExp) => { const k = Object.keys(row!).find((h) => !h.startsWith('col:') && re.test(h)); return k ? os.num(row![k]) : NaN; };
    const sold = get(/^(sale|sold)?\s*q(ty|uantity)|sale\s*q/i);
    const ret = get(/ret(urn)?\.?\s*q(ty|uantity)?/i);
    const net = get(/net\s*q(ty|uantity)?/i);
    await app.note(`Sold ${sold}, returned ${ret}, net ${net}`);
    expect(sold, 'the modified bill counts once (3, not 4 + 3)').toBe(3);
    expect(ret, 'return quantity 1').toBe(1);
    expect(net, 'net quantity sold = billed - returned = 3 - 1 = 2').toBe(2);
  });

  await os.home(app);
});
