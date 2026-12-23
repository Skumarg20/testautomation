// TC_CPUR_059: Auto Round Off in purchase bill rounds the bill value to the rupee   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it ran in QA GST Chemist).
// Company: QA GST Billing General (os.COMPANY): 1,063.47 needs the 12% GST (QA Billing General carries none).
// Test data the script makes itself: two fresh Invoice Nos. per run (P059-<time>, P059N-<time>); supplier
// QA_Supplier_Reg (sheet: "QA_Supplier (or QA_Supplier_Reg)") / item QA_Item_GST12 created when missing and the supplier
// made a registered dealer (testData). M.R.P. 1,200 is typed in Batch Details when asked (the rate 949.53 must not
// be above the M.R.P.).
// Amounts derived from the sheet's own data: Qty 1 x 949.53 = 949.53; CGST 56.97 + SGST 56.97 = 113.94; 1,063.47; to the
// rupee 1,063.00 with Round Off -0.47 (the sheet's expected value; its note says the rounding rule is UNVERIFIED).
// Setting: Control Room 'Round Off Required in Purchase?' = Yes, then No (app.setSetting reloads the page as the sheet
// says; the fixture puts the setting back).
// Screen facts NOT recorded live (TODO live): where the footer shows the Round Off amount; the spec reads the text next
// to the words 'Round Off' on the bill (outside windows).
// Destructive: saves two purchase bills and deletes them in clean-up.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const SETTING = 'Round Off Required in Purchase?';

async function registeredSupplier(app: App): Promise<void> {
  await td.ensureItem(app, ITEM);
  await pur.openLedgerList(app, SUPPLIER);
  const there = await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${SUPPLIER}"]]`).count();
  if (!there) {
    await pur.newPurchaseBill(app);
    await td.pickOrCreateSupplier(app, SUPPLIER);
    await pur.leaveBill(app);
  }
  await td.ensureSupplierGstin(app, SUPPLIER);
}

/** The text shown with the words 'Round Off' on the open bill (outside windows); '' when none. */
async function roundOffText(app: App): Promise<string> {
  const t = await app.page.evaluate(() => {
    const out: string[] = [];
    document.querySelectorAll('body *').forEach((e) => {
      const el = e as HTMLElement;
      if (el.closest('ngb-modal-window') || !el.getClientRects().length) return;
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent || '').join(' ');
      if (/round\s*off/i.test(own)) out.push(((el.parentElement || el).innerText || '').replace(/\s+/g, ' ').trim());
    });
    return out.join(' | ');
  });
  await app.note(`Round Off shown: ${t || '(none)'}`);
  return t;
}

/** Steps 2-7 of the sheet: new bill, supplier, Invoice No., QA_Item_GST12 Qty 1 Rate 949.53. */
async function bill(app: App, inv: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, inv);
  await pur.itemLine(app, 0, ITEM, 1, 0, '949.53', 1200);
}

test('Auto Round Off in purchase bill rounds the bill value to the rupee',
  { tag: ['@TC_CPUR_059', '@p2', '@purchase', '@roundoff'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_059', createsData: true });
  const inv = os.freshName('P059').replace('_', '-');
  const inv2 = os.freshName('P059N').replace('_', '-');

  try {
    await test.step("1. Set 'Round Off Required in Purchase?' = Yes as in Before you start and let the page refresh", async () => {
      await app.useCompany(os.COMPANY);
      await registeredSupplier(app);
      await app.setSetting(`${SETTING} = Yes`);
    });

    await test.step('2. Press Alt+P (or Purchase > Bill, then Create / F2) to open a new Purchase Bill', async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3-4. In the Select Party list type QA_Supplier in the search box and press Enter; in 'How would you like to create your purchase bill?' click 'Start Manual Entry'", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step('5. In Invoice No. type a new supplier invoice no. (e.g. QA-2411-01) and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('6-7. On line 1 in Item type QA_Item_GST12 and press Enter to pick it from the Select Item list; enter Qty and Rate so goods + GST = 1,063.47 (e.g. Qty 1, Rate 949.53 at 12%)', async () => {
      await pur.itemLine(app, 0, ITEM, 1, 0, '949.53', 1200);
      await app.assertVisible(pur.taxValue('CGST', '56.97'), { note: 'CGST 6% of 949.53' });
      await app.assertVisible(pur.taxValue('SGST', '56.97'), { note: 'SGST 6% of 949.53' });
    });

    await test.step('8. Press Tab to the footer and look at Invoice Value and the Round Off line', async () => {
      await app.press('Tab', { note: 'Tab to the footer' });
      await app.sleep(1.5);
      await app.screenshot('TC_CPUR_059_yes');
      await app.assertVisible(pur.invoiceValue('1,063.00'), { note: 'With Yes: Invoice Value shows 1,063.00' });
      expect(await roundOffText(app), 'With Yes: Round Off -0.47 is shown in the footer').toMatch(/-\s*0\.47\b/);
    });

    await test.step("9-10. Press F10 (or End) to save and press Enter on the Bill Value confirmation; in the 'Bill Adjustment' window click Save (amount goes to New Ref); click Proceed if asked", async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      await pur.leaveBill(app);
    });

    await test.step('11. Note the Amount of the bill in Purchase > Bill list', async () => {
      await pur.findBill(app, inv);
      const amount = os.num(await app.page.locator(`${pur.billRow(inv)}//div[@col-id="totaliteminvoice"]`).first().innerText().catch(() => ''));
      await app.note(`List Amount of ${inv}: ${amount}`);
      expect(amount, 'Saved bill Amount in the list is 1,063.00').toBe(1063);
    });

    await test.step("12. Set 'Round Off Required in Purchase?' = No, refresh, and create the same bill again with a new Invoice No.", async () => {
      await app.setSetting(`${SETTING} = No`);
      await bill(app, inv2);
      await app.press('Tab', { note: 'Tab to the footer' });
      await app.sleep(1.5);
      await app.screenshot('TC_CPUR_059_no');
      await app.assertVisible(pur.invoiceValue('1,063.47'), { note: 'With No: Invoice Value stays 1,063.47' });
      expect(await roundOffText(app), 'With No: no round off amount is added').not.toMatch(/0\.(47|53)\b/);
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      for (const i of [inv, inv2]) await pur.deleteBill(app, i);   // every delete step is optional
    });
  }
});
