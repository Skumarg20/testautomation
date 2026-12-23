// TC_CPUR_060: Round off is still shown when a purchase bill is opened without modifying it   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it used a fixed invoice
// QA-CP060 that an earlier case was supposed to leave).
// Company: QA GST Billing General (os.COMPANY), the company of TC_CPUR_058.
// Test data the script makes itself (the sheet's "a purchase bill already saved with a round off, e.g. from TC_CPUR_058"):
// a bill of QA_Item_GST12 Qty 1 x 949.53 (1,063.47 with 12% GST) with a manual Round Off of 0.53 in Additional Details,
// saved as 1,064.00, with a fresh Invoice No. (P060-<time>); Control Room 'Round Off Required in Purchase?' = No while it
// is made (the fixture puts it back). Supplier QA_Supplier_Reg / item QA_Item_GST12 created when missing, the supplier
// made a registered dealer (testData). M.R.P. 1,200 is typed in Batch Details when asked.
// 19-Dec-2026 run 1: no Control Room row is labelled 'Round Off Required in Purchase?' (the row has no readable label);
// the setting is now set by its control id ddl4000 = None.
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

const listAmount = async (app: App, inv: string) =>
  os.num(await app.page.locator(`${pur.billRow(inv)}//div[@col-id="totaliteminvoice"]`).first().innerText().catch(() => ''));

const invoiceValueNow = async (app: App) => os.num(await app.page.locator(
  'xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")]')
  .first().innerText().catch(() => ''));

test('Round off is still shown when a purchase bill is opened without modifying it',
  { tag: ['@TC_CPUR_060', '@p3', '@purchase', '@roundoff'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_060', createsData: true });
  const inv = os.freshName('P060').replace('_', '-');
  let before = 0;

  try {
    await test.step('Precondition: a purchase bill saved with a round off (Round Off 0.53, Amount 1,064.00)', async () => {
      await app.useCompany(os.COMPANY);
      // 'Round off Required in Purchase?' is CR 4033 (code-kb registry:setting:4033, design bindCode 4000): the Control Room
      // shows that row with a number for its label ('143' / '144', backend/config/control_room.json), so it is named by its
      // control id select#ddl4000; its values are Auto / Upper / Lower / None (0 None = the sheet's 'No').
      await app.setSetting('ddl4000 = None');
      await registeredSupplier(app);
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, ITEM, 1, 0, '949.53', 1200);
      await app.assertVisible(pur.invoiceValue('1,063.47'), { note: 'Invoice Value 1,063.47 (949.53 + 113.94)' });
      await app.press('Tab', { note: 'Tab: Additional Details' });
      await app.sleep(1.5);
      await pur.additionalLedger(app, 2, 'Round Off', { amount: '0.53' });
      await app.assertVisible(pur.invoiceValue('1,064.00'), { note: 'Invoice Value 1,064.00 with the round off' });
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      await pur.leaveBill(app);
    });

    await test.step('1-3. Open Purchase > Bill (the Purchase Bill List); use the Date Filter so the test bill\'s date is included and click Apply; type the bill\'s Invoice No. in the search box to find the row', async () => {
      await pur.findBill(app, inv);
      before = await listAmount(app, inv);
      await app.note(`List Amount of ${inv}: ${before}`);
      expect(before, 'the noted Amount of the saved bill is 1,064.00').toBe(1064);
    });

    await test.step('4. Press Enter on the row (or the view icon / F3) to open the bill', async () => {
      await pur.openBill(app, inv);
    });

    await test.step('5. Do not change anything; press Tab to the footer and look at Round Off / Additional Details and Invoice Value', async () => {
      await app.press('Tab', { note: 'Tab to the footer' });
      await app.sleep(1.5);
      await app.screenshot('TC_CPUR_060_opened');
      const ro = os.num(await app.page.locator(`${ROUND_ROW}//div[@col-id="amount"]`).first().innerText().catch(() => ''));
      expect(ro, 'Round Off is shown with the saved value 0.53, not blank or 0.00').toBe(0.53);
      expect(await invoiceValueNow(app), 'Invoice Value inside the bill equals the Amount in the list').toBe(before);
    });

    await test.step('6. Press Esc and answer Yes if asked to exit without saving', async () => {
      await pur.leaveBill(app);
    });

    await test.step("7. Look at the bill's Amount in the list again", async () => {
      await pur.findBill(app, inv);
      expect(await listAmount(app, inv), 'The list Amount is unchanged after closing the bill').toBe(before);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.deleteBill(app, inv);   // every delete step is optional
    });
  }
});
