// TC_PUR_079: Edit or delete a saved purchase, ITC and payable follow   (P2)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); list find / open (pur.findBill,
// pur.openBill), delete with its 'Stock going in negative' / 'Do you want to delete' windows (omore.deletePurchaseBill,
// FE_OS_041/043 live 14-Dec-2026); supplier balance from the Ledger list (omore.ledgerBalance); input tax from GSTR-2
// B2B Invoices, column TotalTaxCentralTax (accounting/TC_COTH_173, passed 19-Nov-2026).
// QUESTION: the sheet says GSTR-3B input tax; the GSTR-3B screen was never recorded, so the ITC is read from GSTR-2
// B2B (CGST column, the half of the 12% that the recorded spec proves); the SGST column id is not known.
// Company: QA GST Billing General (os.COMPANY) instead of the sheet's QA GST Computer Hardware (no QA purchase data
// recorded there). Precondition 'Allow Modifications and Deletion in Purchase' = Yes (CR 4375) made sure (put back).
// QUESTION: expected 4 ('with field 4375 = No record whether Edit/Delete is refused') has no expected outcome and is
// not run (the sheet says run with Yes).
// Test data the script makes itself: a NEW registered supplier (QA_Supp_PUR_079_<time>, test GSTIN) - its balance
// starts at 0, so the payable is the bill alone; Invoice No. QA079_<time> (the sheet's QA-079-1 repeats across runs).
// Destructive: saves, modifies and deletes a purchase bill (QA company only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as orep from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
/** '1,120.00 Cr' -> 1120 (payable); '' -> 0 */
const cr = (s: string) => (/Dr/i.test(s) ? -os.num(s) : os.num(s));

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** GSTR-2 for today: CGST of the 'B2B Invoices' row (route and selectors of TC_COTH_173). */
async function gstr2Cgst(app: App): Promise<number> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Item list (a screen with the side menu)' });
  await app.waitText('Item List');
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Side menu: Report' });
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-2', { exact: true });
  await app.waitText('Taxable Purchases');
  await app.press('Alt+D', { note: 'Period' });
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // live 19-Dec-2026 (run 1, fail_step_169 screenshot): the grid draws only the columns on screen; with the Shortcut Keys
  // panel open the 'Total' group shows Integrated Tax only and Central Tax (TotalTaxCentralTax) is not drawn, so a plain
  // locator times out. The whole grid is read with a horizontal scroll (lib/outstandingReportSteps.readGrid).
  const g = await orep.readGrid(app);
  const b2b = g.rows.find((r) => /^B2B Invoices/.test((r['col:Particulars'] || '').replace(/\s+/g, ' ').trim()));
  const v = b2b?.['col:TotalTaxCentralTax'];
  await app.note(`GSTR-2 B2B CGST (input tax) of today: ${v ?? '(not read)'}`);
  if (v === undefined && !app.failed) {
    throw new Error(`GSTR-2: no 'B2B Invoices' row with a Central Tax (TotalTaxCentralTax) cell; headers ${JSON.stringify(g.heads)}, `
      + `row ${JSON.stringify(b2b ?? null)}`);
  }
  await os.home(app);
  return os.num(v);
}

test('Edit or delete a saved purchase, ITC and payable follow → new registered supplier → QA_Item_GST12 10 x 100 = 1,120.00 saved: payable +1,120, ITC +120 → edit Qty 5: Amount 560.00, payable +560, ITC +60 → Delete: row gone, payable / ITC / stock back to the start',
  { tag: ['@TC_PUR_079', '@p2', '@purchase', '@gst'] }, async ({ app }) => {
  // live 21-Dec-2026: ~470 steps (bills, return, GSTR-2 report); with a slow server it passed the queue's 25-min limit
  test.setTimeout(45 * 60 * 1000);
  app.meta({ id: 'TC_PUR_079', createsData: true });
  const supplier = os.freshName('QA_Supp_PUR_079');
  const inv = os.freshName('QA079');
  let deleted = false;
  let bal0 = 0; let cgst0 = 0; let stock0: number | null = null;

  await test.step('1. Log in and open company QA GST Computer Hardware', async () => {
    await app.useCompany(os.COMPANY);   // see the company note at the top
    await app.ensureSetting('Allow Modifications and Deletion in Purchase = Yes');
    await td.ensureItem(app, ITEM);
    await newRegisteredSupplier(app, supplier);
    // precondition: note the supplier balance, the input tax and the stock before
    bal0 = cr(await omore.ledgerBalance(app, supplier));
    cgst0 = await gstr2Cgst(app);
    stock0 = await td.itemStock(app, ITEM);
    expect(stock0, `stock of ${ITEM} is read before the bill`).not.toBeNull();
  });

  try {
    await test.step('2. Press Alt+P (or Purchase > Bill > Create/F2): a new purchase bill opens with the "Select Party" window', async () => {
      await pur.home(app);
      await app.press('Alt+p', { note: 'Alt+P' });
      await app.waitText('Select Party');
      await app.sleep(2);
    });

    await test.step('3-4. In Select Party pick QA_Supplier and press Enter; in "How would you like to create your purchase bill?" click "Start Manual Entry"', async () => {
      await pur.pickParty(app, supplier);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    });

    await test.step('5. Invoice No. QA-079-1, Invoice Date today; line QA_Item_GST12, Qty 10, Rate 100 (taxable 1000, CGST 60 + SGST 60, Invoice Value 1120)', async () => {
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, ITEM, 10, 0, 100);
      await app.assertVisible(pur.taxValue('CGST', '60.00'), { note: 'CGST 60.00' });
      await app.assertVisible(pur.taxValue('SGST', '60.00'), { note: 'SGST 60.00' });
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value 1,120.00' });
    });

    await test.step('6. Press F10 / End until the bill saves ("Purchase Bill saved successfully!")', async () => {
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      expect(await toasts(), 'Purchase Bill saved successfully!').toMatch(/Purchase Bill saved successfully!/i);
      await pur.leaveBill(app);
    });

    await test.step('7. Open Purchase > Bill, set the date filter to This Week and search QA-079-1; check Amount 1120.00', async () => {
      await pur.findBill(app, inv);
      await app.assertVisible(`${pur.billRow(inv)}[.//div[@col-id="tmp_LedgerName"][normalize-space()="${supplier}"]]`, { note: `Party ${supplier}` });
      await app.assertVisible(`${pur.billRow(inv)}[.//div[@col-id="totaliteminvoice"][contains(.,"1,120.00")]]`, { note: 'Amount 1,120.00' });
      // expected 1: payable up by 1,120.00, ITC up by 120.00 (CGST 60 + SGST 60)
      expect(cr(await omore.ledgerBalance(app, supplier)), 'supplier payable up by 1,120.00').toBeCloseTo(bal0 + 1120, 2);
      expect(await gstr2Cgst(app), 'input tax up by CGST 60 (of the 120 ITC)').toBeCloseTo(cgst0 + 60, 2);
    });

    await test.step('8. Click the row and press Enter (or the Edit icon) to open it; change Qty to 5 and save (F10)', async () => {
      await pur.findBill(app, inv);
      await pur.openBill(app, inv);
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
      await app.sleep(1);
      await pur.cellAt(app, 0, 'quantity', 5);
      await app.assertVisible(pur.invoiceValue('560.00'), { note: 'Invoice Value 560.00 (5 x 100 + 12%)' });
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let t = 0; t < 20 && !/Purchase Bill (Updated|saved) successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      expect(await toasts(), 'the modified bill is saved').toMatch(/Purchase Bill (Updated|saved) successfully/i);
      await pur.leaveBill(app);
    });

    await test.step('9. Back in the list check the Amount, then check the supplier balance and GSTR-3B input tax', async () => {
      await pur.findBill(app, inv);
      await app.assertVisible(`${pur.billRow(inv)}[.//div[@col-id="totaliteminvoice"][contains(.,"560.00")]]`, { note: 'Amount 560.00' });
      expect(cr(await omore.ledgerBalance(app, supplier)), 'payable = start + 560.00 (not the old 1,120.00)').toBeCloseTo(bal0 + 560, 2);
      expect(await gstr2Cgst(app), 'input tax = start + CGST 30 (ITC 60, not the old 120)').toBeCloseTo(cgst0 + 30, 2);
    });

    await test.step("10. In the list open the row's Action menu and choose Delete; the prompt names the bill: click Yes", async () => {
      const r = await omore.deletePurchaseBill(app, inv);
      deleted = !r.stillListed;
      expect(r.said, 'success toast of the delete').toMatch(/delete/i);
      expect(app.log.join('\n'), 'the delete prompt names the bill').toMatch(new RegExp(`Do you want to delete[^\\n]*${inv.slice(0, 16)}`, 'i'));
    });

    await test.step('11. Search QA-079-1 again; then check the supplier balance and GSTR-3B input tax once more', async () => {
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { optional: true, note: `Search ${inv}` });
      await app.sleep(2.5);
      expect(await app.page.locator(pur.billRow(inv)).count(), 'the row is gone from the list').toBe(0);
      expect(cr(await omore.ledgerBalance(app, supplier)), 'supplier balance back to the start').toBeCloseTo(bal0, 2);
      expect(await gstr2Cgst(app), 'input tax back to the start').toBeCloseTo(cgst0, 2);
      expect(await td.itemStock(app, ITEM), `stock of ${ITEM} back to the start`).toBe(stock0);
    });
  } finally {
    await app.cleanup(async () => {
      if (!deleted) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
