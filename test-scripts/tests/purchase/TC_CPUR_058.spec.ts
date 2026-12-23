// TC_CPUR_058: Manual round off 0.53 added through Additional Details   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY): 1,063.47 needs the 12% GST (QA Billing General carries none).
// Test data the script makes itself: a fresh Invoice No. per run (P058-<time>); supplier QA_Supplier_Reg (sheet:
// "QA_Supplier (or QA_Supplier_Reg)") / item QA_Item_GST12 created when missing and the supplier made a registered
// dealer (testData). 'Round Off' is the company's default ledger (sheet precondition).
// Amounts derived from the sheet's own data: Qty 1 x 949.53 = 949.53; CGST 6% 56.97 + SGST 6% 56.97 = 113.94;
// Invoice Value 1,063.47; + Round Off 0.53 = 1,064.00. M.R.P. 1,200 is typed in Batch Details when asked (the rate
// 949.53 must not be above the M.R.P.).
// Setting: Control Room 'Round Off Required in Purchase?' = No (the fixture puts it back).
// List Amount column: col-id totaliteminvoice (sheet refs, e2e purchase.md 'Live facts').
// Destructive: saves one purchase bill and deletes it in clean-up.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const ROUND_ROW = 'xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID"][contains(.,"Round Off")]]';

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

/** Amount of the Round Off row of the open bill's Additional Details. */
async function roundOffAmount(app: App): Promise<number> {
  return os.num(await app.page.locator(`${ROUND_ROW}//div[@col-id="amount"]`).first().innerText().catch(() => ''));
}

test('Manual round off 0.53 added through Additional Details',
  { tag: ['@TC_CPUR_058', '@p2', '@purchase', '@roundoff'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_058', createsData: true });
  const inv = os.freshName('P058').replace('_', '-');

  try {
    await test.step('1. Log in and open the QA company', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Round Off Required in Purchase? = No');   // precondition
      await registeredSupplier(app);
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

    await test.step('6-7. On line 1 in Item type QA_Item_GST12 and press Enter to pick it from the Select Item list; enter Qty and Rate so the Invoice Value at the bottom right reads 1,063.47 (e.g. Qty 1, Rate 949.53 at 12%)', async () => {
      await pur.itemLine(app, 0, ITEM, 1, 0, '949.53', 1200);
      await app.assertVisible(pur.invoiceValue('1,063.47'), { note: 'Invoice Value 1,063.47 (949.53 + 113.94)' });
    });

    await test.step("8-10. Press Tab until the cursor is in 'Additional Details'; on the blank row press Spacebar, select 'Round Off' and press Enter; type 0.53 in Amount and press Enter", async () => {
      await app.press('Tab', { note: 'Tab: Additional Details' });
      await app.sleep(1.5);
      await pur.additionalLedger(app, 2, 'Round Off', { amount: '0.53' });
    });

    await test.step('11. Look at the Invoice Value at the bottom right', async () => {
      await app.screenshot('TC_CPUR_058_before_save');
      expect(await roundOffAmount(app), 'Additional Details shows a Round Off row of 0.53').toBe(0.53);
      await app.assertVisible(pur.invoiceValue('1,064.00'), { note: 'Invoice Value changes from 1,063.47 to 1,064.00 before saving' });
    });

    await test.step("12-13. Press F10 (or End) to save and press Enter on the Bill Value confirmation; in the 'Bill Adjustment' window click Save (amount goes to New Ref); click Proceed if asked", async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      await pur.leaveBill(app);
    });

    await test.step('14-16. Open Purchase > Bill (the Purchase Bill List); use the Date Filter so the test bill\'s date is included and click Apply; type the bill\'s Invoice No. in the search box to find the row', async () => {
      await pur.findBill(app, inv);
      const amount = os.num(await app.page.locator(`${pur.billRow(inv)}//div[@col-id="totaliteminvoice"]`).first().innerText().catch(() => ''));
      await app.note(`List Amount of ${inv}: ${amount}`);
      expect(amount, 'After save the list Amount shows 1,064.00').toBe(1064);
    });

    await test.step('17. Press Enter on the bill and look at Additional Details and Invoice Value', async () => {
      await pur.openBill(app, inv);
      await app.screenshot('TC_CPUR_058_reopened');
      await app.assertVisible(pur.invoiceValue('1,064.00'), { note: 'The reopened bill shows 1,064.00' });
      expect(await roundOffAmount(app), 'The Round Off row still shows 0.53').toBe(0.53);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.deleteBill(app, inv);   // every delete step is optional
    });
  }
});
