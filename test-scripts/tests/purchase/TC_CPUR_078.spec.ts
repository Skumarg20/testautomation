// TC_CPUR_078: Modify purchase quantity 10 -> 6 lowers stock by 4 and the supplier credit   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill entry / list / Date Filter / search / save from lib/purchaseSteps.ts (TC_CPUR_061); Edit icon
// (pencil, Grideditbtn) of the purchase list from lib/outstandingMoreSteps.openPurchaseBill (live 14-Dec-2026).
// Test data the script makes itself: a NEW registered supplier per run (QA_Sup_CPUR_078_<time>, GSTIN from
// td.ensureSupplierGstin with a fresh PAN) and its purchase bill QA_Item_GST12 10 x 100 = 1,120.00, Invoice No. QA078_<time>.
// Data notes: company QA GST Billing General (os.COMPANY; needs GST). Expected values are derived: 6 x 100 + 12% = 672.00.
// Destructive: creates a supplier and a purchase bill, modifies the bill, deletes it at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const QTY = 10;
const NEW_QTY = 6;
const RATE = 100;
const GST = 0.12;
const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const freshPan = () => `AAACQ${String(Date.now()).slice(-4)}R`;

async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await omore.createSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, 'QA_Supplier', freshPan());
}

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

test('Modify purchase quantity 10 -> 6 lowers stock by 4 and the supplier credit → new registered supplier → purchase QA_Item_GST12 10 x 100 (1,120.00) → list, Date Filter, search, Edit → Qty 6 → F10, Bill Value, Bill Adjustment Save → stock -4, supplier credit 672.00, list Amount 672.00',
  { tag: ['@TC_CPUR_078', '@p1', '@purchase', '@modify'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_078', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_078');
  const inv = os.freshName('QA078');
  // rounded to paise: 6 * 100 * 1.12 is 672.0000000000001 in floating point (live 18-Dec-2026 run 1 failed on that alone)
  const newValue = Math.round(NEW_QTY * RATE * (1 + GST) * 100) / 100;     // 672.00

  // Preconditions: the bill of qty 10 rate 100 (1,120.00), nothing sold; note stock and supplier balance
  await app.useCompany(os.COMPANY);
  await td.ensureItem(app, ITEM);
  await newRegisteredSupplier(app, supplier);
  await purchaseBill(app, supplier, inv, QTY, RATE);
  const stockBill = await td.itemStock(app, ITEM);
  expect(stockBill, `stock of ${ITEM} is read from the Item List`).not.toBeNull();
  const balBill = await omore.ledgerBalance(app, supplier);
  expect(os.num(balBill), `supplier balance before = ${money(QTY * RATE * (1 + GST))}`).toBe(QTY * RATE * (1 + GST));

  await test.step('1. Open Purchase > Bill (the Purchase Bill List)', async () => {
    await pur.purchaseBillList(app);
  });

  await test.step("2-3. Use the Date Filter so the test bill's date is included and click Apply; type the bill's Invoice No. in the search box to find the row", async () => {
    await pur.findBill(app, inv);
  });

  await test.step('4. Click the Edit icon (or Enter + F3) to modify the bill', async () => {
    await app.click(`xpath=${pur.listRow(inv, 'partyBillNo')}//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit")]`, { note: `Edit icon of ${inv}` });
    await app.sleep(5);
    await os.okAlerts(app);
    await app.assertValue('input[id^="txtentryNo"]', inv, { note: `Bill ${inv} is open for modify` });
  });

  await test.step('5. On line 1 change Qty 10 to 6 and press Enter', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity" or @col-id="unitToEnteredValue"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
    await pur.cellAt(app, 0, 'quantity', NEW_QTY);
    await app.assertVisible(pur.invoiceValue(money(newValue)), { note: `Invoice Value ${money(newValue)}` });
  });

  await test.step('6. Press F10, confirm Bill Value, save the Bill Adjustment window', async () => {
    const toasts = os.watchToasts(app);
    await pur.savePurchaseBill(app);
    for (let t = 0; t < 20 && !/Updated Successfully|saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
    expect(await toasts(), 'the modified bill is saved').toMatch(/Purchase Bill Updated Successfully|Purchase Bill saved successfully/i);
    await pur.leaveBill(app);
  });

  await test.step("7. Check the item's stock and the supplier ledger", async () => {
    expect(await td.itemStock(app, ITEM), `stock of ${ITEM} falls by ${QTY - NEW_QTY}`).toBe((stockBill as number) - (QTY - NEW_QTY));
    const bal = await omore.ledgerBalance(app, supplier);
    expect(os.num(bal), `supplier credit becomes ${money(newValue)} (6 x 100 + 12%)`).toBe(newValue);
    expect(bal, 'the supplier balance is a credit').toMatch(/Cr/i);
    await pur.findBill(app, inv);
    const rowText = await app.page.locator(pur.billRow(inv)).first().innerText();
    expect(rowText, `list Amount = ${money(newValue)}`).toContain(money(newValue));
  });

  // clean-up: delete the test bill
  await pur.deleteBill(app, inv);
  await os.home(app);
});
