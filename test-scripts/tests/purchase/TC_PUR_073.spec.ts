// TC_PUR_073: Invoice date earlier than entry date, in a previous FY, or future   (P2)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Entry Date input[id^="txtbillDate"], Invoice Date input[id^="txtisInvoiceDate"] (backend/knowledge/
// purchase.yaml + the old script); purchase bill open / party from lib/purchaseSteps.ts; toasts with os.watchToasts.
// Company: QA GST Billing General (os.COMPANY) instead of the sheet's QA GST Computer Hardware (no QA purchase data
// recorded there). In a Billing General company 'Purchase Future Date Billing' (CR 4514) defaults to Yes
// (backend/knowledge/purchase.yaml), so the sheet's refusal of a future Entry Date is made sure with the setting = No
// (put back by the fixture).
// Test data the script makes itself: a NEW registered supplier (QA_Supp_PUR_073_<time>, test GSTIN).
// Not destructive: nothing is saved (Esc + Yes); only the supplier master is created.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { render } from '../../lib/render';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ENTRY = 'input[id^="txtbillDate"]';
const INVOICE = 'input[id^="txtisInvoiceDate"]';

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** Type `date` (dd-mm-yyyy) into the date box `box` and press Enter; returns the toasts and windows that followed. */
async function typeDate(app: App, box: string, date: string): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(box, { note: 'Date box' });
  await app.press('Control+a', { target: box });
  await app.fill(box, date, { note: `Date ${date}`, fixedDate: true });
  await app.press('Enter', { target: box });
  await app.sleep(2);
  const windows = app.page.locator('ngb-modal-window:visible');
  const w = (await windows.count()) ? (await windows.last().innerText().catch(() => '')) : '';
  const said = `${await toasts()} ${w}`.replace(/\s+/g, ' ').trim();
  await app.note(`After ${date}: ${said || '(no message)'}`);
  return said;
}

test('Invoice date earlier than entry date, in a previous FY, or future → new bill: Entry Date = Invoice Date = today → Invoice Date yesterday accepted → tomorrow: "Invoice Date should be less or equal to Bill Date!" → previous FY: no crash → Entry Date tomorrow: "Future Date Billing Not Allowed" → Entry Date 01-01-2000: "Are You Sure you want Working In Current ..." → nothing saved',
  { tag: ['@TC_PUR_073', '@p2', '@purchase', '@validation'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_073', createsData: true });
  const supplier = os.freshName('QA_Supp_PUR_073');
  const yesterday = String(render('{today-1}', app.vars));
  const tomorrow = String(render('{today+1}', app.vars));

  await test.step('1. Log in and open company QA GST Computer Hardware', async () => {
    await app.useCompany(os.COMPANY);   // see the company note at the top
    await app.ensureSetting('Purchase Future Date Billing = No');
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
      await pur.closePendingWindow(app);
      await app.assertValue('[formcontrolname="ledgerName"]', supplier);
    });

    await test.step('5. Check the header: Entry Date and Invoice Date both show today', async () => {
      await app.assertValue(ENTRY, '{today}', { note: 'Entry Date = today' });
      await app.assertValue(INVOICE, '{today}', { note: 'Invoice Date = today' });
    });

    await test.step("6. In Invoice Date type yesterday's date and press Enter", async () => {
      const said = await typeDate(app, INVOICE, yesterday);
      expect(said, 'Invoice Date yesterday (earlier than Entry Date): accepted, no message').not.toMatch(/Invoice Date should|not allowed/i);
      await app.assertValue(INVOICE, yesterday, { note: 'Invoice Date kept as yesterday' });
    });

    await test.step("7. In Invoice Date type tomorrow's date and press Enter", async () => {
      const said = await typeDate(app, INVOICE, tomorrow);
      expect(said, 'Invoice Date tomorrow: warning "Invoice Date should be less or equal to Bill Date!"').toMatch(/Invoice Date should be less or equal to Bill Date!/i);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true });
    });

    await test.step('8. In Invoice Date type a date in the previous financial year (e.g. 15-03-2026) and press Enter', async () => {
      const said = await typeDate(app, INVOICE, '15-03-2026');
      const kept = await app.page.locator(INVOICE).first().inputValue().catch(() => '');
      await app.note(`Invoice Date in the previous FY: ${kept === '15-03-2026' ? 'accepted' : `not kept (box shows ${kept})`}; message: ${said || '(none)'}`);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true });
      // expected: no crash - the bill is still open with its party
      await app.assertValue('[formcontrolname="ledgerName"]', supplier, { note: 'No crash: the bill is still open' });
    });

    await test.step("9. In Entry Date type tomorrow's date and press Enter", async () => {
      const said = await typeDate(app, ENTRY, tomorrow);
      expect(said, 'Entry Date tomorrow: refused with "Future Date Billing Not Allowed"').toMatch(/Future Date Billing Not Allowed/i);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true });
    });

    await test.step('10. In Entry Date type 01-01-2000 (outside the financial year) and press Enter', async () => {
      const said = await typeDate(app, ENTRY, '01-01-2000');
      expect(said, 'Entry Date outside the FY: confirmation "Are You Sure you want Working In Current ..."').toMatch(/Are You Sure you want Working In Current/i);
      await app.click('#btnNo', { optional: true, insideModal: true, note: 'No (stay in the current year)' });
    });
  } finally {
    await test.step('11. Press Esc and answer Yes to close without saving', async () => {
      await app.cleanup(async () => {
        await pur.leaveBill(app);
      });
      if (app.failed) return;
      // expected: nothing is saved - no purchase of this supplier in the list
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', supplier, { optional: true, note: `Search ${supplier}` });
      await app.sleep(2.5);
      expect(await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName"][normalize-space()="${supplier}"]]`).count(), 'nothing is saved').toBe(0);
      await os.home(app);
    });
  }
});
