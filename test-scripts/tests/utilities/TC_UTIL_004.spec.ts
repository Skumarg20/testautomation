// TC_UTIL_004: Offline, try to click Save on an open sale bill   (P2; data-sync-offline DS-04)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Data note: the sheet says "any trade" (QA Chemist, QA_Party_Debtor, QA_Item_GST12 with a batch). The script makes its
// own data on the proven Outstanding steps instead (lib/outstandingSteps.ts, live-verified FE_OS_004): company
// QA GST Billing General, a NEW Bill-By-Bill debtor per run (QA_Party_UTIL_004_<time>, saved from Select Party), item
// QA_Item_Exempt (no batch) Qty 1 at its rate 50.
// The mouse click is a real pointer click at the Save button's place (page.mouse.click): whatever lies on top takes it,
// as for a user (Playwright's locator.click would refuse because the overlay intercepts it).
// "Save" request watched: BillSales/Save and TempBillHold/Save (sheet; ai-projects pages/data_sync/offline_bill.py).
// Destructive: creates one party (kept, a fresh name); the bill is never saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const OVERLAY_TITLE = 'No internet connection found.';
const SAVE_CALL = /BillSales\/Save|TempBillHold\/Save/i;

test('Offline, try to click Save on an open sale bill',
  { tag: ['@TC_UTIL_004', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_004', createsData: true });
  const page = app.page;
  const party = os.freshName('QA_Party_UTIL_004');
  const saves: string[] = [];
  const onRequest = (r: { url(): string }) => { if (SAVE_CALL.test(r.url())) saves.push(r.url()); };
  let offline = false;
  let billNo = '';

  try {
    await test.step('1. Open Sale > Bill (the sale bill list opens)', async () => {
      await app.useCompany(os.COMPANY);
      await os.saleBillList(app);
    });

    await test.step('2. Press F2 (Create/F2) to open a new sale bill; note the Bill No. shown on the form', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Select Party');
      await app.sleep(2);
      billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. on the new form' });
      if (!app.failed) expect(billNo, 'the new bill shows a Bill No.').toBeTruthy();
    });

    await test.step('3. In Party, type QA_Party_Debtor and press Enter to select it', async () => {
      await os.createParty(app, party);     // the case's own new debtor (see the data note)
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('4. In the item row, type QA_Item_GST12, press Enter, pick a batch with stock, type Qty 1 and press Enter', async () => {
      await os.itemLine(app, os.RATE);      // QA_Item_Exempt, Qty 1 x 50 (no batch item: see the data note)
    });

    await test.step('5. Do not save. In DevTools > Network set throttling to "Offline"; the overlay appears', async () => {
      page.on('request', onRequest);
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true }), 'the overlay appears').toBeVisible({ timeout: 10000 });
    });

    await test.step('6. Click with the mouse on "Save" in the bill footer (the click lands on the overlay)', async () => {
      if (app.failed) return;
      const save = page.locator('button').filter({ hasText: /save/i }).filter({ hasNotText: /print/i }).last();
      const box = await save.boundingBox();
      expect(box, 'the footer Save button is on the page (behind the overlay)').not.toBeNull();
      const top = await page.evaluate(([x, y]) => {
        const t = document.elementFromPoint(x, y);
        return t ? !!t.closest('div.locked-screen') : false;
      }, [box!.x + box!.width / 2, box!.y + box!.height / 2]);
      // Expected 1: the overlay takes the click
      expect(top, 'the overlay is what lies on top of Save').toBe(true);
      await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
      await app.sleep(3);
      await app.screenshot('TC_UTIL_004_offline_click');
    });

    await test.step('7. Set throttling back to "No throttling"; the overlay disappears', async () => {
      await app.network('online', { note: 'Network online' });
      offline = false;
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true }), 'the overlay disappears').toBeHidden({ timeout: 10000 });
      // Expected 3: the unsaved form is still open with the party and the item
      await app.assertValue('[formcontrolname="entryNo"]', billNo, { note: 'the same unsaved bill is still open' });
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: 'party still entered' });
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${os.ITEM}")]`, { note: 'item still entered' });
    });

    await test.step('8. Check the Network log for a BillSales/Save request, then press Esc to close the bill without saving (answer No if asked to save)', async () => {
      await app.sleep(2);
      page.off('request', onRequest);
      // Expected 2: no save request at all
      if (!app.failed) expect(saves, 'no BillSales/Save or TempBillHold/Save request was sent').toEqual([]);
      await os.home(app);                   // Esc; "close? data will be lost" -> close without saving
    });

    await test.step('9. In the Sale > Bill list, look for a bill with the Bill No. noted in step 2', async () => {
      await os.saleBillList(app);
      // Expected 4: no bill with the noted number
      if (!app.failed) expect(await os.inList(app, billNo), `no bill ${billNo} in the sale list`).toBe(false);
    });
  } finally {
    page.off('request', onRequest);
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await os.home(app);
    });
  }
});
