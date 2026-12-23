// TC_CPUR_007: After choosing a supplier with pending orders/challans the pending window opens   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill / party / item cells from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); Purchase >
// Order / Challan lists ('Purchase Order List' / 'Purchase Challan List', F2) and the pending window ('Pending Orders of
// <party>', rows with col-id entryNo, 'Pending Challan Item') from the old scripts TC_CPUR_007 / TC_CPUR_120 (never run:
// may need fixes on the first run).
// Settings: 'Load Pending Challan' / 'Load Pending Orders' = Selection and 'Purchase Challan' = Yes (Control Room rows,
// put back by the fixture); for the sheet's expected 4 they are set to 'Not Required' at the end (also put back).
// Company: QA GST Billing General (os.COMPANY) - the sheet's QA Billing General has no GST and no live purchase data.
// Test data the script makes itself: a NEW registered supplier (QA_Supp_CPUR_007_<time>, test GSTIN), one pending
// Purchase Order (QA_Item_GST12 3 x 80) and one pending Purchase Challan (QA_Item_GST12 4 x 90) of it - so every
// pending row offered must be one of these two.
// Destructive: saves a purchase order and a purchase challan (deleted at the end); the bill is closed unsaved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const PENDING = 'xpath=(//ngb-modal-window[contains(.,"Pending")])[last()]';

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** Purchase > Order / Challan > Create: `supplier`, line 1 ITEM qty x rate, saved. Returns the document number. */
async function pendingDoc(app: App, kind: 'Order' | 'Challan', supplier: string, qty: number, rate: number): Promise<string> {
  await pur.purchaseMenu(app, kind);
  await app.waitText(`Purchase ${kind} List`);
  await app.press('F2', { note: `Create a Purchase ${kind}` });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await pur.pickParty(app, supplier);
  await pur.closePendingWindow(app);
  let no = (await app.page.locator('[formcontrolname="entryNo"]').first().inputValue().catch(() => '')).trim();
  if (!no) {
    no = os.freshName(kind === 'Order' ? 'QAPO' : 'QAPC').replace('_', '');
    await app.fill('[formcontrolname="entryNo"]', no, { note: `${kind} No. ${no}` });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('Enter', { optional: true, note: 'Date: today' });
  }
  await app.note(`Purchase ${kind} No. ${no}`);
  await pur.pickItemAt(app, 0, ITEM);
  await pur.cellAt(app, 0, 'quantity', qty);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await pur.cellAt(app, 0, 'salePurchaseRate', rate);
  await app.click('#dontStore', { optional: true, insideModal: true });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  const toasts = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  for (let t = 0; t < 20 && !/saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), `the pending Purchase ${kind} ${no} is saved`).toMatch(/saved successfully/i);
  await pur.leaveBill(app);
  return no;
}

/** A new purchase bill of `supplier` up to Invoice No. + Enter (Invoice Date Enter): the pending window may open. */
async function billToInvoiceNo(app: App, supplier: string, inv: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await pur.pickParty(app, supplier);
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { unlessText: 'Pending', note: 'Invoice Date: today' });
  await app.sleep(2.5);
}

/** Rows of the pending window: their text. */
async function pendingRows(app: App): Promise<string[]> {
  return app.page.locator(`${PENDING}//div[@role="row"][.//div[@col-id]]`).allInnerTexts().then((t) => t.map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean)).catch(() => []);
}

test('After choosing a supplier with pending orders/challans the pending window opens → new supplier with a pending order (3 x 80) and challan (4 x 90) → Purchase > Bill: supplier + Invoice No. → the pending window opens by itself, only this supplier\'s documents, each with a tick box → tick the challan, Save, Pending Challan Item Save → 4 x 90.00 loads into the grid → Not Required: no window → nothing saved',
  { tag: ['@TC_CPUR_007', '@p1', '@purchase', '@pending'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_007', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_007');
  const inv = os.freshName('QA007');
  let orderNo = ''; let challanNo = '';
  const offered: string[] = [];

  // preconditions: settings, the supplier, its pending order and challan
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Purchase Challan = Yes');
  await app.ensureSetting('Load Pending Challan = Selection');
  await app.ensureSetting('Load Pending Orders = Selection');
  await td.ensureItem(app, ITEM);
  await newRegisteredSupplier(app, supplier);
  orderNo = await pendingDoc(app, 'Order', supplier, 3, 80);
  challanNo = await pendingDoc(app, 'Challan', supplier, 4, 90);

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
    });

    await test.step('2-4. Open Purchase > Bill and click Create (F2); on Party press Enter, pick QA_Supplier_Reg in the \'Select Party\' window and press Enter; Invoice No.: type QA-CPUR-007 and press Enter', async () => {
      await billToInvoiceNo(app, supplier, inv);
    });

    await test.step("5. Look at the window that opens ('Pending Purchase Challan' / 'Pending Orders')", async () => {
      await app.waitText('Pending', { note: 'A pending window opens by itself' });
      await app.assertVisible(PENDING, { note: "'Pending Purchase Challan' / 'Pending Orders' window" });
      await app.screenshot('TC_CPUR_007_pending');
    });

    await test.step('6. Read the rows listed in it (document no., date, amount) and check each belongs to QA_Supplier_Reg', async () => {
      // the orders window may come first: its rows are read, then Esc moves on to the challans
      for (let w = 0; w < 2; w++) {
        const title = ((await app.page.locator(PENDING).first().innerText().catch(() => '')) || '').split('\n')[0];
        const rows = await pendingRows(app);
        await app.note(`Window '${title}': ${rows.join(' || ')}`);
        expect(rows.length, `'${title}' lists documents`).toBeGreaterThan(0);
        for (const r of rows) {
          expect([orderNo, challanNo].some((n) => r.includes(n)), `row '${r}' is one of this supplier's pending documents (${orderNo} / ${challanNo})`).toBe(true);
          offered.push(r);
        }
        expect(await app.page.locator(`${PENDING}//div[@role="row"][.//div[@col-id]][.//input[@type="checkbox"] or .//*[contains(@class,"checkbox")]]`).count(),
          'each row has a tick box').toBe(rows.length);
        if (rows.some((r) => r.includes(challanNo))) break;
        await app.press('Escape', { note: `Leave '${title}' (the challan is ticked in its own window)` });
        await app.sleep(2.5);
        if (!(await app.page.locator(PENDING).count())) break;
      }
      expect(offered.some((r) => r.includes(challanNo)), `the challan ${challanNo} is offered`).toBe(true);
      expect(offered.some((r) => r.includes(orderNo)), `the order ${orderNo} is offered`).toBe(true);
    });

    await test.step("7. Tick the challan row and click Save; in the 'Pending Challan Item' window click Save", async () => {
      const row = `${PENDING}//div[@role="row"][contains(.,"${challanNo}")]`;
      await app.click(`${row}//div[@col-id="entryNo"]`, { insideModal: true, note: `Challan ${challanNo}` });
      await app.press('Space', { note: 'Tick the challan' });
      await app.sleep(1);
      await app.click(`${PENDING}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save' });
      await app.waitText('Pending Challan Item');
      await app.sleep(1.5);
      await app.click('xpath=(//ngb-modal-window[contains(.,"Pending Challan Item")])[last()]//button[contains(normalize-space(),"Save")]', { insideModal: true, note: 'Pending Challan Item: Save' });
      await app.sleep(3);
    });

    await test.step('8. Look at the item grid of the bill', async () => {
      await app.screenshot('TC_CPUR_007_grid');
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")]`, { note: `The challan's item ${ITEM}` });
      await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"4")]', { note: "The challan's quantity 4" });
      await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1][contains(.,"90")]', { note: "The challan's rate 90" });
    });

    await test.step('9. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await pur.leaveBill(app);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { optional: true, note: `Search ${inv}` });
      await app.sleep(2.5);
      expect(await app.page.locator(pur.billRow(inv)).count(), 'nothing is saved when the bill is closed with Esc').toBe(0);
    });

    await test.step("Expected 4 (not in the sheet steps): with 'Not Required' no pending window appears", async () => {
      await app.setSetting('Load Pending Challan = Not Required');
      await app.setSetting('Load Pending Orders = Not Required');
      await billToInvoiceNo(app, supplier, `${inv}N`.slice(0, 16));
      await app.sleep(2);
      await app.screenshot('TC_CPUR_007_not_required');
      await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Pending")]', { note: 'No pending window with Not Required' });
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      for (const [kind, no] of [['Challan', challanNo], ['Order', orderNo]] as const) {
        if (!no) continue;
        await pur.purchaseMenu(app, kind);
        await app.waitText(`Purchase ${kind} List`);
        await pur.deleteListRow(app, no);
      }
      await os.home(app);
    });
  }
});
