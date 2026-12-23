// TC_CPUR_012: 'Purchase Future Date Billing' = Yes allows a future-dated purchase bill   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); Entry Date input[id^="txtbillDate"]
// (backend/knowledge/purchase.yaml); list Date Filter boxes input#fromDateFilter / input#toDateFilter / #btn-Ok as in the
// GSTR-2 filter of accounting/TC_COTH_173 (passed) - on the purchase list they are not seen live.
// Setting: Control Room 'Purchase Future Date Billing' (CR 4514) - Yes, then No (put back by the fixture).
// Company: QA GST Billing General (os.COMPANY) - 1,120.00 needs GST; the sheet's QA Billing General has none.
// Test data the script makes itself: a NEW registered supplier (QA_Supp_CPUR_012_<time>, test GSTIN); Invoice No.
// QA012_<time> (the sheet's QA-CPUR-012 repeats across runs).
// Destructive: saves a purchase bill dated tomorrow and deletes it at the end (QA company only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { render } from '../../lib/render';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const ENTRY = 'input[id^="txtbillDate"]';

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** Purchase > Bill list with a date range today..tomorrow, searched for `inv`. */
async function listToTomorrow(app: App, inv: string): Promise<void> {
  await pur.purchaseBillList(app);
  await app.press('Alt+d', { note: 'Date Filter' });
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true, note: 'From today' });
  await app.fill('input#toDateFilter', '{today+1}', { insideModal: true, note: 'To tomorrow' });
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Ok" or normalize-space()="Apply" or normalize-space()="Ok" or normalize-space()="OK"]', { insideModal: true, note: 'Apply' });
  await app.sleep(3);
  await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { note: `Search ${inv}` });
  await app.sleep(2.5);
}

/** Entry Date: type `date`, Enter; returns the toasts / windows that followed. */
async function entryDate(app: App, date: string): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(ENTRY, { note: 'Entry Date' });
  await app.press('Control+a', { target: ENTRY });
  await app.fill(ENTRY, date, { note: `Entry Date ${date}` });
  await app.press('Enter', { target: ENTRY });
  await app.sleep(2);
  const w = app.page.locator('ngb-modal-window:visible');
  return `${await toasts()} ${(await w.count()) ? await w.last().innerText().catch(() => '') : ''}`.replace(/\s+/g, ' ').trim();
}

test("'Purchase Future Date Billing' = Yes allows a future-dated purchase bill → setting Yes → new supplier → Invoice No. → Entry Date tomorrow → QA_Item_GST12 10 x 100 → F10: no 'Future Date Billing Not Allowed', saved → list: Bill Date tomorrow, Amount 1,120.00 → setting No: tomorrow refused with 'Future Date Billing Not Allowed', date not kept",
  { tag: ['@TC_CPUR_012', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_012', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_012');
  const inv = os.freshName('QA012');
  const tomorrow = String(render('{today+1}', app.vars));
  let saved = false;

  try {
    await test.step("1. Log in, open Control Room, search 'Purchase Future Date Billing', set Yes and save (F10)", async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await td.ensureItem(app, ITEM);
      await newRegisteredSupplier(app, supplier);
      await app.setSetting('Purchase Future Date Billing = Yes');
    });

    await test.step("2. Open Purchase > Bill and click Create (F2), or press Alt+P: a new Purchase Bill opens with the 'Select Party' window", async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. In Select Party pick QA_Supplier_Reg and press Enter (if 'How would you like to create your purchase bill?' appears, click 'Start Manual Entry'; close any pending order / challan window with Esc)", async () => {
      await pur.pickParty(app, supplier);
      await pur.closePendingWindow(app);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    });

    await test.step('4. Invoice No.: type QA-CPUR-012 and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step("5. Click in Entry Date (bill date) and type tomorrow's date, press Enter", async () => {
      const said = await entryDate(app, tomorrow);
      expect(said, "with Yes: no 'Future Date Billing Not Allowed' message").not.toMatch(/Future Date Billing Not Allowed/i);
      await app.assertValue(ENTRY, tomorrow, { note: 'Entry Date kept as tomorrow' });
    });

    await test.step("6. Line 1: Product = QA_Item_GST12 (Enter), Qty 10 (Enter), Free 0 (Enter), Rate 100 (Enter); if the 'Batch Details' window opens for a new batch, type M.R.P. 150 and press Enter", async () => {
      await pur.itemLine(app, 0, ITEM, 10, 0, 100, 150);
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Invoice Value 1,120.00 (1,000 + 12% GST)' });
    });

    await test.step('7. Press F10 / End to save; if a confirmation window shows, click Save', async () => {
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      saved = /Purchase Bill saved successfully/i.test(await toasts());
      expect(await toasts(), "the bill saves with 'Purchase Bill saved successfully!' and no future-date refusal").toMatch(/Purchase Bill saved successfully!/i);
      expect(await toasts()).not.toMatch(/Future Date Billing Not Allowed/i);
      await pur.leaveBill(app);
    });

    await test.step('8. Open Purchase > Bill, set a date range that includes tomorrow and search QA-CPUR-012', async () => {
      await listToTomorrow(app, inv);
      await app.screenshot('TC_CPUR_012_list');
      await app.assertVisible(`${pur.billRow(inv)}[contains(.,"${tomorrow}")]`, { note: `Bill Date = tomorrow (${tomorrow})` });
      await app.assertVisible(`${pur.billRow(inv)}[.//div[@col-id="totaliteminvoice"][contains(.,"1,120.00")]]`, { note: 'Amount 1,120.00' });
    });

    await test.step('9. Set the setting back to No and repeat the bill up to the Entry Date step; note the message, then close with Esc + Yes', async () => {
      await app.setSetting('Purchase Future Date Billing = No');
      await pur.newPurchaseBill(app);
      await pur.pickParty(app, supplier);
      await pur.closePendingWindow(app);
      await pur.billHeader(app, `${inv}N`.slice(0, 16));
      const said = await entryDate(app, tomorrow);
      await app.screenshot('TC_CPUR_012_no');
      expect(said, "with No: 'Future Date Billing Not Allowed'").toMatch(/Future Date Billing Not Allowed/i);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true });
      const kept = await app.page.locator(ENTRY).first().inputValue().catch(() => '');
      expect(kept, 'with No: the future date is not kept').not.toBe(tomorrow);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) {
        await listToTomorrow(app, inv);
        await pur.deleteListRow(app, inv, 'partyBillNo');
      }
      await os.home(app);
    });
  }
});
