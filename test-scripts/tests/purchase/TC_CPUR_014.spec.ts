// TC_CPUR_014: Edit a saved purchase and move its date earlier while back-date billing is No   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill, list find / open for modify (pur.findBill / pur.openBill) from lib/purchaseSteps.ts
// (TC_CPUR_061 / TC_CPUR_014 pencil, live 15-Dec-2026); Entry Date input[id^="txtbillDate"] (backend/knowledge/purchase.yaml).
// Setting: Control Room 'Purchase BackDate BIlling' (CR 4201) = No (put back by the fixture).
// Company: QA GST Billing General (os.COMPANY) - the sheet's QA Billing General has no GST and no live purchase data.
// Test data the script makes itself: a NEW registered supplier (QA_Supp_CPUR_014_<time>, test GSTIN) and its purchase
// bill QA014_<time> saved today (QA_Item_GST12 10 x 100) - the sheet's QA-CPUR-014.
// Destructive: saves and modifies a purchase bill, deleted at the end (QA company only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { render } from '../../lib/render';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const ITEM = 'QA_Item_GST12';
const ENTRY = 'input[id^="txtbillDate"]';
const BACK = /Back Date Billing Not Allowed/i;

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** Text of the open windows now. */
async function windows(app: App): Promise<string> {
  const w = app.page.locator('ngb-modal-window:visible');
  return (await w.count()) ? (await w.last().innerText().catch(() => '')).replace(/\s+/g, ' ') : '';
}

test('Edit a saved purchase and move its date earlier while back-date billing is No → Purchase BackDate BIlling = No → saved bill of today → Edit → Entry Date yesterday → F10 → "Back Date Billing Not Allowed" → the list and the re-opened bill still show today → keeping today the bill saves normally',
  { tag: ['@TC_CPUR_014', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_014', createsData: true });
  const supplier = os.freshName('QA_Supp_CPUR_014');
  const inv = os.freshName('QA014');
  const today = String(render('{today}', app.vars));
  const yesterday = String(render('{today-1}', app.vars));
  let said = '';

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);   // see the company note at the top
      await app.ensureSetting('Purchase BackDate BIlling = No');
      await td.ensureItem(app, ITEM);
      await newRegisteredSupplier(app, supplier);
      // precondition: the purchase bill saved today
      await pur.newPurchaseBill(app);
      await pur.pickParty(app, supplier);
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, ITEM, 10, 0, 100);
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      expect(await toasts(), `precondition bill ${inv} is saved today`).toMatch(/Purchase Bill saved successfully/i);
      await pur.leaveBill(app);
    });

    await test.step('2. Open Purchase > Bill; set the filter to Today and search QA-CPUR-014', async () => {
      await pur.findBill(app, inv);
    });

    await test.step('3. Select the row and click the Edit icon (or press Enter) to open it for modify', async () => {
      await pur.openBill(app, inv);
      // live 19-Dec-2026 (run 1): opened from the list the bill can be in VIEW mode (TC_CHEM_151: F3 Modify button showing,
      // cells not editable) and Entry Date was read-only, so the earlier date was never typed. Put it in Modify first.
      await app.click('xpath=//button[contains(normalize-space(),"Modify")] >> visible=true', { optional: true, note: 'F3 Modify (when the bill opened in view mode)' });
      await app.sleep(2);
      const editable = await app.page.locator(`${ENTRY} >> visible=true`).first().isEditable().catch(() => false);
      await app.note(`Entry Date box editable in Modify: ${editable}`);
      await app.assertValue(ENTRY, today, { note: 'Entry Date is today' });
    });

    await test.step("4. Click in Entry Date and type yesterday's date, press Enter", async () => {
      const toasts = os.watchToasts(app);
      await app.click(ENTRY, { note: 'Entry Date' });
      await app.press('Control+a', { target: ENTRY });
      await app.fill(ENTRY, yesterday, { note: `Entry Date ${yesterday}` });
      await app.press('Enter', { target: ENTRY });
      await app.sleep(2);
      said = `${await toasts()} ${await windows(app)}`;
      await app.note(`After the earlier date: ${said.trim() || '(no message)'}`);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true });
    });

    await test.step('5. Press F10 / End to save', async () => {
      const toasts = os.watchToasts(app);
      await app.press('F10', { note: 'F10 / End' });
      await app.sleep(2.5);
      await app.press('F10', { optional: true, unlessText: 'Back Date', note: 'F10 again (Bill Discount / Bill Value)' });
      await app.sleep(2.5);
      said = `${said} ${await toasts()} ${await windows(app)}`;
    });

    await test.step('6. Note the message; if the bill stays open press Esc and answer Yes', async () => {
      await app.note(`Messages: ${said.trim() || '(none)'}`);
      await app.screenshot('TC_CPUR_014_message');
      expect(said, "alert 'Back Date Billing Not Allowed' when the earlier date is typed or saved").toMatch(BACK);
      expect(said, 'the bill is not saved with the earlier date').not.toMatch(/Purchase Bill (Updated|saved) successfully/i);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true });
      await pur.leaveBill(app);
    });

    await test.step('7. Re-open the bill from the list and read Entry Date', async () => {
      await pur.findBill(app, inv);
      // live 20-Dec-2026 (run 2, fail_step_357): the list shows the date as '20 Dec 2026', not '20-12-2026'
      const [dd, mm, yy] = today.split('-');
      const listDate = `${dd} ${new Date(Number(yy), Number(mm) - 1, 1).toLocaleString('en-US', { month: 'short' })} ${yy}`;
      await app.assertVisible(`${pur.billRow(inv)}[contains(.,"${listDate}") or contains(.,"${today}")]`, { note: `The list still shows today's date (${listDate})` });
      await pur.openBill(app, inv);
      await app.assertValue(ENTRY, today, { note: 'The re-opened bill still shows today' });
    });

    await test.step("Expected 3: keeping today's date the bill saves normally", async () => {
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      for (let t = 0; t < 20 && !/Purchase Bill (Updated|saved) successfully/i.test(await toasts()); t++) await app.sleep(0.5);
      expect(await toasts(), 'with today kept the bill saves').toMatch(/Purchase Bill (Updated|saved) successfully/i);
      expect(await toasts()).not.toMatch(BACK);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.deleteBill(app, inv);
    });
  }
});
