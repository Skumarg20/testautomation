// TC_CPUR_036: Bill Discount field appears only when ticked in 'Ask Bill Discount & Item Discount on Billing'   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it ran in QA GST Chemist
// and assumed Bill Discount was ticked by default).
// Company: the sheet names QA Billing General ("any QA trade company works the same way"); that company carries no GST
// (TC_CPUR_048 live note), and the 10% check below is proven through the 12% GST Invoice Value, so the company is
// QA GST Billing General (os.COMPANY).
// Test data the script makes itself: a fresh Invoice No. per run (P036-<time>); supplier QA_Supplier_Reg and item
// QA_Item_GST12 are created when missing (testData.pickOrCreateSupplier / ensureItem) and the supplier is made a
// registered dealer (testData.ensureSupplierGstin) so GST is charged.
// Selectors: the settings cog #aControlRoomSetting and 'Purchase Bill Setting' (TC_GRBI_025, passed); footer fields
// #txtbillDiscountPercentage<n> / #txtbillDiscountAmount<n> (TC_CPUR_037, passed). The Configure window's 'Bill Discount'
// check box and its Save are NOT recorded live yet (TODO live).
// Destructive: no bill is saved. The 'Bill Discount' tick is a screen setting (not put back by the fixture): the spec
// reads it first and puts it back in a finally block.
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
  // "(amount option No)": a Yes/No box for the amount next to Bill Discount, when the window has one
  if (on) await app.select(`xpath=${CFG}//*[contains(normalize-space(text()),"Amount")]/following::select[1]`, 'No', { optional: true, insideModal: true, note: 'Bill Discount amount option: No' });
  expect(await box.isChecked(), `Bill Discount is ${on ? 'ticked' : 'unticked'} in the Configure window`).toBe(on);
  await app.click(`xpath=${CFG}//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Save' });
  await app.sleep(3);
  await app.press('Escape', { optional: true, ifText: 'Purchase Bill Setting', note: 'Esc' });
  await app.sleep(3);
  await app.note(`Bill Discount tick: ${was ? 'ticked' : 'unticked'} -> ${on ? 'ticked' : 'unticked'}`);
  return was;
}

test("Bill Discount field appears only when ticked in 'Ask Bill Discount & Item Discount on Billing'",
  { tag: ['@TC_CPUR_036', '@p2', '@purchase', '@discount'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_036', createsData: false });
  const inv = os.freshName('P036').replace('_', '-');
  let original: boolean | null = null;
  let now: boolean | null = null;

  await test.step('1. Log in and open company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the company note at the top
    await registeredSupplier(app);
  });

  try {
    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party is ${SUPPLIER}` });
    });

    await test.step('4. Invoice No.: type QA-CPUR-036 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);   // a fresh number per run (see the data note)
    });

    await test.step("5-6. Click the Settings (cog) icon in the purchase bill window: the 'Purchase Bill Setting' window opens; on 'Ask Bill Discount & Item Discount on Billing' click Configure; tick 'Bill Discount' (amount option No) and click Save; press Esc", async () => {
      original = await setBillDiscountTick(app, true);
      now = true;
    });

    await test.step("7. Line 1: Product = QA_Item_GST12 (Enter), Qty 10 (Enter), Free 0 (Enter), Rate 100 (Enter); if the 'Batch Details' window opens for a new batch, type M.R.P. 150 and press Enter", async () => {
      await pur.itemLine(app, 0, ITEM, 10, 0, 100, 150);
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Goods 1,000.00 + GST 12% 120.00 = 1,120.00 before the discount' });
    });

    await test.step('8. Press Tab and look at the footer; type 10 in Bill Discount % and read the amount', async () => {
      await app.press('Tab', { note: 'Tab to the footer' });
      await app.sleep(1.5);
      await app.assertVisible(DISC_PCT, { note: 'Ticked: the Bill Discount % field is in the footer' });
      await app.click(DISC_PCT);
      await app.press('Control+a', { target: DISC_PCT });
      await app.fill(DISC_PCT, 10, { note: 'Bill Discount % = 10' });
      await app.press('Tab', { target: DISC_PCT });
      await app.sleep(2);
      await app.screenshot('TC_CPUR_036_ticked');
      // 10% of 1,000.00 = 100.00: the amount field (shown when the amount option is Yes) and the bill total both prove it
      if (await app.page.locator(`${DISC_AMT} >> visible=true`).count()) {
        await app.assertValue(DISC_AMT, '100', { note: 'Bill Disc. Amt. = 100.00 (10% of 1,000.00)' });
      }
      await app.assertVisible(pur.invoiceValue('1,008.00'), { note: '10% of 1,000.00 = 100.00 off: 900.00 + GST 12% 108.00 = 1,008.00' });
    });

    await test.step("9. Open the setting again, untick 'Bill Discount', Save, Esc; look at the footer", async () => {
      await setBillDiscountTick(app, false);
      now = false;
      await app.press('Tab', { optional: true, note: 'Tab to the footer' });
      await app.sleep(1.5);
      await app.screenshot('TC_CPUR_036_unticked');
      await app.assertNotVisible(DISC_PCT, { note: 'Unticked: no Bill Discount field' });
    });

    await test.step('10. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await pur.leaveBill(app);
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.assertNotVisible(pur.billRow(inv), { note: 'Nothing is saved: the invoice is not in the Purchase Bill List' });
    });
  } finally {
    await app.cleanup(async () => {
      if (original !== null && now !== original) {
        // the tick is put back to what it was, on a fresh unsaved bill
        await pur.newPurchaseBill(app);
        await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the supplier list' });
        await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
        await setBillDiscountTick(app, original);
      }
      await pur.leaveBill(app);
    });
  }
});
