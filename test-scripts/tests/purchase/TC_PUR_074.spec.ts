// TC_PUR_074: Bill discount % and amount fields together with item discount   (P2)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill / item line cells (#txt-<col>-0) from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026);
// footer Bill Discount % / Amount input[id^="txtbillDiscountPercentage"] / input[id^="txtbillDiscountAmount"]
// (backend/knowledge/purchase.yaml, TC_ACC_060); tax rows pur.taxValue, Invoice Value pur.invoiceValue (TC_COTH_173
// passed); 'Total Item Disc.' box: same footer layout as Invoice Value (not seen live).
// Company: QA GST Billing General (os.COMPANY) instead of the sheet's QA GST Computer Hardware (no QA purchase data
// recorded there). Precondition 'Item Discount Applicable?' = Both (CR 1013) is made sure (put back by the fixture).
// Taxable values are proven through the tax rows: CGST = SGST = taxable x 6% (QA_Item_GST12, 12%).
// Test data the script makes itself: a NEW registered supplier (QA_Supp_PUR_074_<time>, test GSTIN).
// Not destructive: nothing is saved (Esc + Yes); only the supplier master is created.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const HALF = 6;                                    // CGST = SGST = 6% of the taxable value (12% item)
const PCT = 'input[id^="txtbillDiscountPercentage"] >> visible=true';
const AMT = 'input[id^="txtbillDiscountAmount"] >> visible=true';
const money = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const footer = (label: string, v: string) =>
  `xpath=//div[contains(@class,"bill-value-text")][contains(.,"${label}")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"${v}")]`;

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** Footer box `sel`: select all, type `v` ('' clears), Enter. */
async function footerBox(app: App, sel: string, v: string, what: string): Promise<void> {
  await app.click(sel, { note: what });
  await app.press('Control+a', { target: sel });
  if (v) await app.fill(sel, v, { note: `${what} ${v}` });
  else await app.press('Backspace', { target: sel, note: `clear ${what}` });
  await app.press('Enter', { target: sel });
  await app.sleep(2);
}

/** Taxable `taxable` proven by the tax rows; Invoice Value = taxable + 12%. */
async function taxedOn(app: App, taxable: number): Promise<void> {
  const half = money(taxable * HALF / 100);
  await app.assertVisible(pur.taxValue('CGST', half), { note: `CGST ${half} (taxable ${money(taxable)})` });
  await app.assertVisible(pur.taxValue('SGST', half), { note: `SGST ${half}` });
  await app.assertVisible(pur.invoiceValue(money(taxable + 2 * taxable * HALF / 100)), { note: `Invoice Value ${money(taxable * 1.12)}` });
}

test('Bill discount % and amount fields together with item discount → QA_Item_GST12 10 x 100, Disc 1 10% → Total Item Disc. 100.00, taxable 900 → Bill Discount 5%: 45.00 on 900, taxable 855, CGST 51.30 + SGST 51.30, Invoice 957.60 → Bill Discount Amount 50: taxable 850 → % and amount never both apply → nothing saved',
  { tag: ['@TC_PUR_074', '@p2', '@purchase', '@discount'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_074', createsData: true });
  const supplier = os.freshName('QA_Supp_PUR_074');
  const inv = os.freshName('QA074');

  await test.step('1. Log in and open company QA GST Computer Hardware', async () => {
    await app.useCompany(os.COMPANY);   // see the company note at the top
    await app.ensureSetting('Item Discount Applicable? = Both');
    await td.ensureItem(app, ITEM);
    await newRegisteredSupplier(app, supplier);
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

    await test.step('5. Invoice No. QA-074-1, Enter; Enter for Invoice Date = today', async () => {
      await pur.billHeader(app, inv);     // a new Invoice No. per run
    });

    await test.step('6. Line 1: Product QA_Item_GST12, Qty 10, Rate 100, Discount 1 = 10 (%), Enter', async () => {
      await pur.pickItemAt(app, 0, ITEM);
      await app.press('Enter', { target: '#txt-batchLinkID-0', optional: true, note: 'Batch: keep (only in a batch-wise company)' });
      await pur.cellAt(app, 0, 'quantity', 10);
      await pur.cellAt(app, 0, 'free', 0);
      await pur.cellAt(app, 0, 'salePurchaseRate', 100);
      await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
      await app.fill('#txtmrp', 150, { optional: true, ifText: 'Batch Details', insideModal: true });
      await app.press('Enter', { optional: true, ifText: 'Batch Details' });
      await pur.cellAt(app, 0, 'discount1', 10);
    });

    await test.step('7. Read Discount Info > Total Item Disc. and Goods Value', async () => {
      await app.screenshot('TC_PUR_074_item_disc');
      await app.assertVisible(footer('Total Item Disc.', '100.00'), { note: 'Total Item Disc. = 1000 x 10% = 100.00' });
      await taxedOn(app, 900);                     // taxable 900.00
    });

    await test.step('8. In the footer Bill Discount % field type 5 and press Enter; read Total Disc., Tax Info and Invoice Value', async () => {
      await footerBox(app, PCT, '5', 'Bill Discount %');
      await app.screenshot('TC_PUR_074_bill_pct');
      // after the item discount: 900 x 5% = 45.00 -> taxable 855.00, CGST 51.30 + SGST 51.30, Invoice Value 957.60
      await taxedOn(app, 855);
      await app.assertVisible(pur.invoiceValue('957.60'), { note: 'Invoice Value 957.60 (sheet)' });
    });

    await test.step('9. Clear Bill Discount %, type 50 in Bill Discount Amount and press Enter; read the same fields and whether Bill Discount % changes', async () => {
      await footerBox(app, PCT, '', 'Bill Discount %');
      await footerBox(app, AMT, '50', 'Bill Discount Amount');
      await app.screenshot('TC_PUR_074_bill_amt');
      await taxedOn(app, 850);                     // taxable 850.00
      const pct = os.num(await app.page.locator(PCT).first().inputValue().catch(() => ''));
      await app.note(`Bill Discount % after the amount 50: ${pct}`);
      // the matching percent of 50 on 900 is 5.56; 'cleared' is 0
      expect([0, 5.56].some((p) => Math.abs(pct - p) < 0.01), 'Bill Discount % recalculates to the matching percent (5.56) or is cleared').toBe(true);
    });

    await test.step('10. Type 5 in Bill Discount % again while the amount holds 50; note which of the two fields wins', async () => {
      await footerBox(app, PCT, '5', 'Bill Discount %');
      await app.screenshot('TC_PUR_074_both');
      const pctWins = await app.page.locator(pur.taxValue('CGST', money(855 * HALF / 100))).count();
      const amtWins = await app.page.locator(pur.taxValue('CGST', money(850 * HALF / 100))).count();
      await app.note(`With % 5 and amount 50: ${pctWins ? '% wins (taxable 855)' : amtWins ? 'amount wins (taxable 850)' : 'neither'}`);
      // the two never both apply (taxable 805 = 900 - 45 - 50 would be both), and the value never goes negative
      expect(pctWins + amtWins, 'only one of Bill Discount % / Amount applies (taxable 855 or 850, never 805)').toBeGreaterThan(0);
      await app.assertNotVisible(pur.taxValue('CGST', money(805 * HALF / 100)), { note: 'not both at once' });
    });
  } finally {
    await test.step('11. Press Esc and answer Yes to close without saving', async () => {
      await app.cleanup(async () => {
        await pur.leaveBill(app);
      });
      if (app.failed) return;
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { optional: true, note: `Search ${inv}` });
      await app.sleep(2.5);
      expect(await app.page.locator(pur.billRow(inv)).count(), 'nothing is saved').toBe(0);
      await os.home(app);
    });
  }
});
