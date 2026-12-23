// TC_CPUR_075: Delete an unsold purchase bill removes its stock and the supplier credit   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill entry, list, Date Filter, search and row menu from lib/purchaseSteps.ts (TC_CPUR_061) and
// lib/outstandingMoreSteps.ts (deletePurchaseBill / ledgerBalance / outstandingPayable, live 14-Dec-2026, FE_OS_041).
// Test data the script makes itself: a NEW registered supplier per run (QA_Sup_CPUR_075_<time>, GSTIN given by
// td.ensureSupplierGstin with a fresh PAN, so 12% GST is charged) and its purchase bill QA_Item_GST12 qty 10 x 100
// = 1,000 + 12% = 1,120.00, Invoice No. QA075_<time>.
// Data notes: company QA GST Billing General (os.COMPANY; the case is common to all trades and needs GST). A new
// supplier starts at 0, so its balance / outstanding are exactly this bill. Nothing of the bill is sold.
// Destructive: creates a supplier and a purchase bill, the bill is deleted by the case itself.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const QTY = 10;
const RATE = 100;
const GST = 0.12;
const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const freshPan = () => `AAACQ${String(Date.now()).slice(-4)}R`;

/** A NEW registered supplier: created from the Select Party window of a purchase bill left unsaved, then given a GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await omore.createSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, 'QA_Supplier', freshPan());
}

/** Purchase bill of `qty` x `rate` of QA_Item_GST12 for `supplier`, Invoice No. `inv`; checks the Invoice Value and the save toast. */
async function purchaseBill(app: App, supplier: string, inv: string, qty: number, rate: number): Promise<void> {
  await pur.newPurchaseBill(app);
  await pur.pickParty(app, supplier);
  await pur.billHeader(app, inv);
  await pur.itemLine(app, 0, ITEM, qty, 0, rate);
  await app.assertVisible(pur.invoiceValue(money(qty * rate * (1 + GST))), { note: `Invoice Value ${money(qty * rate * (1 + GST))}` });
  const toasts = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), 'the purchase bill is saved').toMatch(/Purchase Bill saved successfully/i);
  await pur.leaveBill(app);
}

test('Delete an unsold purchase bill removes its stock and the supplier credit → new registered supplier → purchase QA_Item_GST12 10 x 100 = 1,120.00 → Purchase > Bill, Date Filter, search, ⋮ Delete, Yes → bill gone, stock -10, supplier balance and outstanding -1,120.00',
  { tag: ['@TC_CPUR_075', '@p1', '@purchase', '@delete'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_075', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_075');
  const inv = os.freshName('QA075');
  const value = QTY * RATE * (1 + GST);            // 1,120.00
  let stockBill = 0;
  let toasts: () => Promise<string> = async () => '';

  // Preconditions: QA company, the supplier and item, and the bill of qty 10 rate 100 (1,120.00); note stock and balance
  await app.useCompany(os.COMPANY);
  await td.ensureItem(app, ITEM);
  await newRegisteredSupplier(app, supplier);
  const stockBefore = await td.itemStock(app, ITEM);
  expect(stockBefore, `stock of ${ITEM} is read from the Item List`).not.toBeNull();
  await purchaseBill(app, supplier, inv, QTY, RATE);
  stockBill = (await td.itemStock(app, ITEM)) as number;
  expect(stockBill, `the bill added ${QTY} to the stock`).toBe((stockBefore as number) + QTY);
  const balBill = await omore.ledgerBalance(app, supplier);
  expect(os.num(balBill), `supplier balance = this bill ${money(value)}`).toBe(value);
  const osBill = await omore.outstandingPayable(app, supplier, 'TC_CPUR_075_before');
  expect(osBill.rows.filter((r) => r.text.includes(inv)).reduce((s, r) => s + r.Outstanding, 0), `outstanding of ${inv} = ${money(value)}`).toBe(value);

  await test.step('1. Open Purchase > Bill (the Purchase Bill List)', async () => {
    await pur.purchaseBillList(app);
  });

  await test.step("2-3. Use the Date Filter so the test bill's date is included and click Apply; type the bill's Invoice No. in the search box to find the row", async () => {
    await pur.findBill(app, inv);                   // Date Filter (Alt+D) Apply, #SearchBox, the row is there
  });

  await test.step('4. Click the three vertical dots on the row and click Delete', async () => {
    const row = pur.listRow(inv, 'partyBillNo');
    await app.click(`xpath=${row}//div[@col-id="tmp_LedgerName"]`, { note: `Focus row ${inv}` });
    await app.click(`xpath=${row}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Three vertical dots' });
    await app.sleep(1.5);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
    await app.waitText('Do you want to delete');
  });

  await test.step('5. Click Yes', async () => {
    toasts = os.watchToasts(app);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: 'Yes' });
    for (let t = 0; t < 20 && !(await toasts()); t++) await app.sleep(0.5);
    await app.note(`Delete said: ${await toasts()}`);
    expect(await toasts(), 'the delete is not refused').not.toMatch(/can'?t|cannot|not allowed/i);
  });

  await test.step("6. Check the item's stock and the supplier ledger / outstanding", async () => {
    // expected 1: the bill is no longer in the list
    await pur.purchaseBillList(app);
    await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
    await app.sleep(2.5);
    expect(await app.page.locator(pur.billRow(inv)).count(), 'the bill is no longer in the list').toBe(0);
    // expected 2: item stock falls by 10
    expect(await td.itemStock(app, ITEM), `stock of ${ITEM} falls by ${QTY}`).toBe(stockBill - QTY);
    // expected 3: supplier balance and outstanding fall by 1,120.00 (new supplier: from 1,120.00 to 0)
    const bal = await omore.ledgerBalance(app, supplier);
    expect(os.num(bal), `supplier balance falls by ${money(value)} (to 0)`).toBe(os.num(balBill) - value);
    const after = await omore.outstandingPayable(app, supplier, 'TC_CPUR_075_after');
    expect(after.rows.filter((r) => r.text.includes(inv)).length, `no outstanding row of ${inv}`).toBe(0);
    expect(after.rows.reduce((s, r) => s + r.Outstanding, 0), `supplier outstanding falls by ${money(value)} (to 0)`).toBe(0);
  });

  await os.home(app);
});
