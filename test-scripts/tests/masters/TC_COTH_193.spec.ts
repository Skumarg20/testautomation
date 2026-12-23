// TC_COTH_193: Daily flow 22: an item with transactions cannot be deleted; one without can   (P2; QA GST Billing General)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it tried to delete the shared item QA_Item_GST12 (other cases
// sell it; had the refusal failed it would have deleted shared data) and typed the tax category key by key.
// Test data the script makes itself (fresh names each run, '_' as in every QA name of the company):
//   - QA_E2E_193_<ddHHmmss> (the sheet's QA-E2E-<run>), USED in a bill: one purchase bill of 1 pc at 50, invoice QA193-<time>,
//     from the supplier QA_Supplier_Reg (created when missing, lib/testData pickOrCreateSupplier);
//   - QA_DEL_193_<ddHHmmss> (the sheet's QA-DEL-<run>), created and never used (no opening stock, no bills).
// Selectors: Create Item lookups picked from their suggestion list (masters/TC_MSTR_005, passed); Item List row Delete
// button + 'Are you sure you want to delete the selected Record?' + #btnYes (masters/TC_CMAS_063); purchase bill steps of
// lib/purchaseSteps (live 15-Dec-2026). The bill is a purchase so the item does not go below zero stock.
// QUESTION: the exact refusal text is UNVERIFIED (sheet). The KB has 'Item is being used, you can't delete!' (server) and,
// for an item that has stock, a client alert (AlertMsg.deleteProhibited) before any question; the used item has 1 pc in
// stock, so that alert may come instead of the question. Both are accepted as the 'transaction exist' type refusal.
// Destructive: creates two items and a purchase bill; the unused item is deleted by the case itself; the purchase bill is
// deleted at the end (the used item stays, fresh name).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import { pickOrCreateSupplier } from '../../lib/testData';
import { getToasts } from '../../lib/safety';

const SEARCH = 'input[placeholder="Search here.."]';
const itemRow = (name: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${name}"]]`;
const REFUSED = /transaction|being used|can.?t (be )?delete|cannot (be )?delete|prohibit/i;

const pickOption = async (app: App, box: string, typed: string, option: string) => {
  await app.click(box);
  await app.fill(box, typed, { note: `${box}: ${typed}` });
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="option"][normalize-space()="${option}"]`, { note: `Pick ${option}` });
  await app.sleep(1);
};

/** Item List (Alt+I), `search` typed in its Search box. */
async function itemList(app: App, search: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill(SEARCH, search, { note: `Search ${search}` });
  await app.sleep(3);
}

/** Create Item with the mandatory fields (PCS, HSN 12345678, GST Sale - 12%, Company Others); F10; no opening stock. */
async function createItem(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.fill('#txtProduct', name, { note: `Product ${name}` });
  await pickOption(app, '#unit', 'PCS', 'PCS');
  await pickOption(app, '#hsn', '12345678', '12345678');
  await pickOption(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
  await app.click('#txtcompName');
  await app.fill('#txtcompName', 'Others', { note: 'Company Others' });
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true });
  await app.sleep(2);
  await app.press('F10', { note: 'F10 Save' });
  await app.waitText('Record Saved Successfully');
  await app.click('#btnNo', { optional: true, insideModal: true, ifText: 'Do you want to add item Opening', note: 'No opening stock' });
  await app.sleep(2);
  await os.home(app);
}

/** Text of the open windows (alerts / confirmations). */
async function windowsText(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ')).join(' | '))
    .catch(() => '');
}
async function toastsSince(app: App, mark: number): Promise<string> {
  return (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ');
}

test('Daily flow 22: an item with transactions cannot be deleted; one without can',
  { tag: ['@TC_COTH_193', '@p2', '@masters', '@daily-flow'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_193', createsData: true });
  const used = os.freshName('QA_E2E_193');
  const unused = os.freshName('QA_DEL_193');
  const inv = os.freshName('QA193').slice(0, 16);
  let billMade = false;
  let mark = 0;
  let saidUsed = '';
  let saidUnused = '';

  try {
    await test.step(`Precondition: ${used} used in a bill (purchase of 1 pc); ${unused} created and never used`, async () => {
      await app.useCompany(os.COMPANY);
      await createItem(app, used);
      await createItem(app, unused);
      await pur.newPurchaseBill(app);
      await pickOrCreateSupplier(app, 'QA_Supplier_Reg');
      await pur.billHeader(app, inv);
      await pur.itemLine(app, 0, used, 1, 0, 50);
      await pur.savePurchaseBill(app);
      billMade = true;
      await pur.leaveBill(app);
      await pur.findBill(app, inv);   // the bill that uses the item is in the Purchase Bill List
      await os.home(app);
    });

    await test.step('1. Open Master > Inventory Master > Item (Alt+I)', async () => {
      await os.home(app);
      await app.press('Alt+i', { note: 'Alt+I' });
      await app.waitText('Item List');
      await app.sleep(2);
    });

    await test.step('2. Search QA-E2E-<run> and click its delete icon', async () => {
      await app.fill(SEARCH, used, { note: `Search ${used}` });
      await app.sleep(3);
      await app.click(`xpath=${itemRow(used)}//div[@col-id="Product"]`, { note: `Select ${used}` });
      mark = (await getToasts(app.page)).length;
      await app.click(`xpath=${itemRow(used)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: 'Delete icon (used item)' });
      await app.sleep(2);
    });

    await test.step('3. Click Yes at the question; read the message', async () => {
      // the question may not come for an item with stock (client alert instead): see the QUESTION in the header
      const asked = await windowsText(app);
      await app.click('#btnYes', { insideModal: true, optional: true, ifText: 'Are you sure you want to delete', note: 'Yes' });
      await app.sleep(3);
      saidUsed = `${asked} | ${await windowsText(app)} | ${await toastsSince(app, mark)}`;
      await app.note(`Delete of the used item: ${saidUsed}`);
      await app.screenshot('TC_COTH_193_used');
      if (!app.failed) {
        expect(saidUsed, "used item: delete is refused with a 'transaction exist' type message").toMatch(REFUSED);
        expect(saidUsed, "used item: no 'Record deleted successfully'").not.toMatch(/deleted successfully/i);
      }
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Yes"]',
        { insideModal: true, optional: true, note: 'Close the message' });
      await app.press('Escape', { optional: true, ifText: 'Alert', note: 'Close the alert' });
      await app.sleep(1);
    });

    await test.step('4. Search QA-E2E-<run> again', async () => {
      await itemList(app, used);
      const n = await app.page.locator(`xpath=${itemRow(used)}`).count();
      if (!app.failed) expect(n, 'used item: it stays in the list').toBe(1);
      await pur.findBill(app, inv);   // its bill is unchanged: still in the Purchase Bill List
      await os.home(app);
    });

    await test.step('5. Search QA-DEL-<run> and click its delete icon', async () => {
      await itemList(app, unused);
      await app.click(`xpath=${itemRow(unused)}//div[@col-id="Product"]`, { note: `Select ${unused}` });
      mark = (await getToasts(app.page)).length;
      await app.click(`xpath=${itemRow(unused)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: 'Delete icon (unused item)' });
      await app.waitText('Are you sure you want to delete the selected Record?');
    });

    await test.step('6. Click Yes; read the message', async () => {
      await app.click('#btnYes', { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      saidUnused = `${await toastsSince(app, mark)} | ${await windowsText(app)}`;
      await app.note(`Delete of the unused item: ${saidUnused}`);
      if (!app.failed) expect(saidUnused, "unused item: 'Record deleted successfully'").toMatch(/Record deleted successfully/i);
    });

    await test.step('7. Search QA-DEL-<run> again', async () => {
      await itemList(app, unused);
      const n = await app.page.locator(`xpath=${itemRow(unused)}`).count();
      if (!app.failed) expect(n, 'unused item: it disappears from the list').toBe(0);
      await app.screenshot('TC_COTH_193');
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (billMade) await pur.deleteBill(app, inv);
      await os.home(app);
    });
  }
});
