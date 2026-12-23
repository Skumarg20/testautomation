// TC_CPUR_038: Setting bill discount % back to 0 while modifying a purchase bill clears the discount amount   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it used a fixed
// invoice QA-CP038 that an earlier run may have left).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); that company carries no GST
// (TC_CPUR_048 live note) and the sheet expects GST 120.00, so the company is QA GST Billing General (os.COMPANY).
// Test data the script makes itself: the precondition bill (QA_Item_GST12 Qty 10 Rate 100, Bill Discount 5%) with a fresh
// Invoice No. per run (P038-<time>); supplier QA_Supplier_Reg / item QA_Item_GST12 created when missing and the supplier
// made a registered dealer (testData). 'Bill Discount' is ticked in the bill's settings (TC_CPUR_036) when it is not,
// on a throwaway bill, and put back in the finally block; the precondition bill is then opened fresh (19-Dec-2026 fix).
// Selectors: footer #txtbillDiscountPercentage<n> / #txtbillDiscountAmount<n>, CGST / SGST rows, Invoice Value (TC_CPUR_037,
// passed); list row pencil (purchaseSteps.openBill).
// Destructive: saves, modifies and finally deletes its own bill (QA company only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const ROW = 'Ask Bill Discount & Item Discount on Billing';
const DISC_PCT = 'input[id^="txtbillDiscountPercentage"]';
const DISC_AMT = 'input[id^="txtbillDiscountAmount"]';
const CFG = '(//ngb-modal-window)[last()]';
const TICK = `${CFG}//*[normalize-space(text())="Bill Discount"]/ancestor::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"]`;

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

/** Settings cog -> Configure on ROW -> 'Bill Discount' ticked (`on`) or not -> Save -> Esc. Returns the tick it had before. */
async function setBillDiscountTick(app: App, on: boolean): Promise<boolean> {
  await app.click('#aControlRoomSetting', { note: 'Settings (cog) icon' });
  await app.waitText('Purchase Bill Setting');
  await app.sleep(1.5);
  await app.click(`xpath=//*[normalize-space(text())="${ROW}"]/following::button[normalize-space()="Configure"][1]`, { note: `${ROW}: Configure` });
  await app.sleep(1.5);
  const box = app.page.locator(`xpath=${TICK}`).first();
  await box.waitFor({ state: 'attached', timeout: 8000 });
  const was = await box.isChecked();
  if (was !== on) await app.click(`xpath=(${TICK}/ancestor::label[1] | ${TICK})[1]`, { insideModal: true, note: `${on ? 'Tick' : 'Untick'} Bill Discount` });
  expect(await box.isChecked(), `Bill Discount is ${on ? 'ticked' : 'unticked'}`).toBe(on);
  await app.click(`xpath=${CFG}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save' });
  await app.sleep(3);
  await app.press('Escape', { optional: true, ifText: 'Purchase Bill Setting', note: 'Esc' });
  await app.sleep(3);
  return was;
}

test('Setting bill discount % back to 0 while modifying a purchase bill clears the discount amount',
  { tag: ['@TC_CPUR_038', '@p2', '@purchase', '@discount'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_038', createsData: true });
  const inv = os.freshName('P038').replace('_', '-');
  let original: boolean | null = null;
  let saved = false;

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // QA GST Billing General: see the company note at the top
      await registeredSupplier(app);
      // Precondition: a saved purchase bill QA_Item_GST12, Qty 10, Rate 100, Bill Discount 5% (made here, fresh number)
      // 'Bill Discount' tick first, on a throwaway bill that is left unsaved. Then a FRESH bill is opened: the purchase
      // form enables #txtbillDiscountPercentage only when profilerItemModel.purchaseBillDiscount (CR 4030 'Ask Bill
      // Discount on Billing -Purchase', the Configure card's 'Bill Discount' tick) is on
      // (code-kb: transactionin.component.ts enableDisableAmountPercentageField:2268). Run 1 (19-Dec-2026) ticked it
      // in the middle of the bill and the box stayed disabled, so 5% was never typed.
      await pur.newPurchaseBill(app);
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the supplier list' });
      await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
      original = await setBillDiscountTick(app, true);
      await pur.leaveBill(app);
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, ITEM, 10, 0, 100);
      // The box must be open for typing: otherwise the app library leaves a locked box as it is and 5% is not typed
      const isOpen = () => app.page.locator(DISC_PCT).first().evaluate((e) => !(e as HTMLInputElement).disabled && !(e as HTMLInputElement).readOnly).catch(() => false);
      let open = await isOpen();
      if (!open) {
        // the footer box opens when the bill's first F10 / End moves the focus to Bill Discount (as TC_ACC_062)
        await app.press('F10', { note: 'F10 / End: the focus goes to the footer Bill Discount' });
        await app.sleep(2);
        open = await isOpen();
      }
      expect(open, 'Bill Discount % box is enabled (Bill Discount ticked in Ask Bill Discount & Item Discount on Billing)').toBe(true);
      await app.click(DISC_PCT, { note: 'Bill Discount %' });
      await app.press('Control+a', { target: DISC_PCT });
      await app.fill(DISC_PCT, 5, { note: 'Bill Discount 5%' });
      await app.press('Tab', { target: DISC_PCT });
      await app.sleep(2);
      await app.assertVisible(pur.invoiceValue('1,064.00'), { note: 'Precondition bill: 950.00 + GST 12% 114.00 = 1,064.00' });
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully');
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('2. Open Purchase > Bill, search QA-CPUR-038 and click the Edit icon', async () => {
      await pur.findBill(app, inv);
      await app.click(`${pur.billRow(inv)}//div[@col-id="tmp_LedgerName"]`, { note: `Focus row ${inv}` });
      await app.click(`${pur.billRow(inv)}//button[contains(@class,"edit")]`, { note: 'Edit icon' });
      await app.sleep(5);
      await app.assertValue('input[id^="txtentryNo"]', inv, { note: `Bill ${inv} is open` });
    });

    await test.step('3. Read Bill Discount % (5) and amount (50.00)', async () => {
      await app.assertValue(DISC_PCT, '5', { note: 'Bill Discount % = 5' });
      await app.assertValue(DISC_AMT, '50', { note: 'Bill Discount amount = 50.00 (5% of 1,000.00)' });
    });

    await test.step('4. Set Bill Discount % = 0 and press Enter', async () => {
      await app.click(DISC_PCT, { note: 'Bill Discount %' });
      await app.press('Control+a', { target: DISC_PCT });
      await app.fill(DISC_PCT, 0, { note: 'Bill Discount % = 0' });
      await app.press('Enter', { target: DISC_PCT });
      await app.sleep(2);
    });

    await test.step('5. Read the Bill Discount amount and Invoice Value', async () => {
      await app.screenshot('TC_CPUR_038_zero');
      await app.assertValue(DISC_AMT, '0', { note: 'Bill discount amount becomes 0.00 (the old 50.00 does not stay)' });
      // Goods Value 1,000.00 (no discount any more): 12% of it is CGST 60.00 + SGST 60.00 = GST 120.00
      await app.assertVisible(pur.taxValue('CGST', '60.00'), { note: 'CGST 6% of 1,000.00' });
      await app.assertVisible(pur.taxValue('SGST', '60.00'), { note: 'SGST 6% of 1,000.00' });
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value 1,120.00' });
    });

    await test.step('6. Press F10 / End to save', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Updated Successfully');
      await pur.leaveBill(app);
    });

    await test.step('7. Re-open the bill and read the same fields', async () => {
      await pur.findBill(app, inv);
      await pur.openBill(app, inv);
      await app.screenshot('TC_CPUR_038_reopened');
      await app.assertValue(DISC_PCT, '0', { note: 'The re-opened bill shows 0 %' });
      await app.assertValue(DISC_AMT, '0', { note: 'The re-opened bill shows 0.00' });
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value stays 1,120.00' });
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await pur.deleteBill(app, inv);
      if (original === false) {
        // Bill Discount was unticked before the test: put it back on a fresh, unsaved bill
        await pur.newPurchaseBill(app);
        await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the supplier list' });
        await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
        await setBillDiscountTick(app, false);
        await pur.leaveBill(app);
      }
    });
  }
});
