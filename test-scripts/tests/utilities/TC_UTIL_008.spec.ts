// TC_UTIL_008: Network drops mid-save: abort the save response with page.route after the request is sent, then reconnect   (P2; data-sync-offline DS-08)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Step 5 "arrange that the BillSales/Save response is dropped" = page.route on BillSales/Save: the request is sent on to
// the server (route.fetch), then failed in the browser as a dropped connection (route.abort('internetdisconnected')),
// as ai-projects pages/data_sync/lost_save.py DroppedSaveAnswer does. The route is removed right after.
// Data note as TC_UTIL_005: QA GST Billing General, a NEW debtor per run (QA_Party_UTIL_008_<time>), QA_Item_Exempt Qty 1
// at 50 (the sheet's QA Chemist / QA_Party_Debtor / QA_Item_GST12 batch: "any trade").
// Server-side idempotency of BillSales/Save is UNVERIFIED in every source (sheet ref).
// The case ENDS THE SESSION (/error -> /login) and signs in again.
// Destructive: creates one party (kept, a fresh name) and one or two sale bills, all deleted at the end (sheet expected 3).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { appReady } from '../../lib/auth';
import * as os from '../../lib/outstandingSteps';

const SAVE_CALL = /BillSales\/Save/i;
const ERROR_ROUTE = /\/error(?:[/?#]|$)/;
const LOGIN_ROUTE = /\/login(?:[/?#]|$)|accounts\./;
const MAINTENANCE = 'Website Under Maintenance';
const listRow = (no: string) => `//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]]`;

async function poll(page: Page, f: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (await f().catch(() => false)) return true;
    await page.waitForTimeout(250);
  }
  return f().catch(() => false);
}

/** End (F10 when End does nothing); Enter on the save window's focused "save" button; until the app leaves for /error. */
async function keyboardSave(app: App): Promise<void> {
  const page = app.page;
  const onError = () => ERROR_ROUTE.test(page.url());
  const saveBtn = page.locator('ngb-modal-window button:visible, .frameModal button:visible').filter({ hasText: /^\s*save\s*$/i });
  await page.keyboard.press('End');
  await app.note('End pressed (save key of the sale bill)');
  for (let i = 0; i < 4 && !onError(); i++) {
    await poll(page, async () => onError() || (await saveBtn.count()) > 0, 4000);
    if (onError()) break;
    if (await saveBtn.count()) {
      await saveBtn.last().focus();
      await page.keyboard.press('Enter');
      await app.note('the save window: Enter on its focused "save" button');
      await poll(page, async () => onError(), 8000);
    } else {
      await page.keyboard.press('F10');
      await app.note('End did nothing visible: F10');
    }
  }
}

/** Rows of the Sale Bill list (opened now) that carry Bill No. `no`. */
async function billsNumbered(app: App, no: string): Promise<number> {
  await os.saleBillList(app);
  if (app.failed) return -1;
  const n = await app.page.locator(`xpath=${listRow(no)}`).count();
  await app.note(`Sale Bill list: ${n} row(s) with Bill No. ${no}`);
  return n;
}

test('Network drops mid-save: abort the save response with page.route after the request is sent, then reconnect',
  { tag: ['@TC_UTIL_008', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_008', createsData: true });
  const page = app.page;
  const party = os.freshName('QA_Party_UTIL_008');
  const serverAnswers: number[] = [];
  const drop = async (route: Route) => {
    const answer = await route.fetch();          // the request reaches the server
    serverAnswers.push(answer.status());
    await route.abort('internetdisconnected');   // ...and its answer never reaches the browser
  };
  let routed = false;
  let billNo = '';
  let billNo2 = '';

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
    });

    await test.step('3. In Party, type QA_Party_Debtor and press Enter to select it', async () => {
      await os.createParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('4. In the item row, type QA_Item_GST12, press Enter, pick a batch with stock, type Qty 1 and press Enter', async () => {
      await os.itemLine(app, os.RATE);
    });

    await test.step('5. Arrange that the BillSales/Save response is dropped (connection cut right after the request is sent)', async () => {
      if (app.failed) return;
      await page.route(SAVE_CALL, drop);
      routed = true;
    });

    await test.step('6. Press End and confirm "save" in the save window', async () => {
      if (app.failed) return;
      await keyboardSave(app);
      expect(serverAnswers.length, 'the save request was sent on to the server').toBeGreaterThan(0);
      await app.note(`the server answered the dropped save(s) with HTTP ${JSON.stringify(serverAnswers)} (never seen by the app)`);
    });

    await test.step('7. The app goes to /error ("Website Under Maintenance"); reconnect and let it go to /login', async () => {
      if (app.failed) return;
      await expect(page, 'the app goes to /error').toHaveURL(ERROR_ROUTE, { timeout: 30000 });
      await expect(page.getByText(MAINTENANCE).first()).toBeVisible({ timeout: 30000 });
      await page.unroute(SAVE_CALL, drop);
      routed = false;
      await expect(page, 'the app goes on to the login screen').toHaveURL(LOGIN_ROUTE, { timeout: 60000 });
    });

    let first = -1;
    await test.step('8. Log in again, open Sale > Bill and search by the Bill No. noted in step 2', async () => {
      await app.relogin({ note: 'Log in again' });
      await app.useCompany(os.COMPANY);
      first = await billsNumbered(app, billNo);
      // Expected 1: at most ONE bill with the noted number
      if (!app.failed) expect(first, `at most one bill numbered ${billNo} after the dropped answer`).toBeLessThanOrEqual(1);
      await app.screenshot('TC_UTIL_008_after_drop');
    });

    await test.step('9. If no bill exists, create the same bill again (steps 2-4) and save it online with End > save', async () => {
      if (app.failed || first !== 0) {
        await app.note(`bill ${billNo} exists (${first}): the server saved the dropped save; no second bill is made`);
        return;
      }
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Select Party');
      await app.sleep(2);
      billNo2 = await app.readValue('[formcontrolname="entryNo"]', 'billNo2', { note: 'Bill No. of the bill made again' });
      await os.pickParty(app, party);
      await os.itemLine(app, os.RATE);
      await os.saveBill(app);              // online save (F10 > Mode Of Payment SAVE); "Sale Bill Saved Successfully"
    });

    await test.step('10. Search the sale list again for the first Bill No.', async () => {
      const again = await billsNumbered(app, billNo);
      if (app.failed) return;
      // Expected 2: saving again does not make two bills with the same Bill No.
      expect(again, `no two bills numbered ${billNo}`).toBeLessThanOrEqual(1);
      if (billNo2) {
        expect(await page.locator(`xpath=${listRow(billNo2)}`).count(), `exactly one bill numbered ${billNo2}`).toBe(1);
      }
      await app.screenshot('TC_UTIL_008_after_resave');
    });
  } finally {
    if (routed) await page.unroute(SAVE_CALL, drop).catch(() => undefined);
    await app.cleanup(async () => {
      await page.waitForTimeout(2000);
      if (ERROR_ROUTE.test(page.url()) || LOGIN_ROUTE.test(page.url()) || !(await appReady(page, 4000))) {
        await app.relogin({ note: 'sign in again' });
      }
      await app.useCompany(os.COMPANY);
      // Expected 3: delete the test bill(s) at the end (every row with either number)
      for (const no of [...new Set([billNo, billNo2].filter(Boolean))]) {
        await os.saleBillList(app);
        const n = await page.locator(`xpath=${listRow(no)}`).count();
        const ours = await page.locator(`xpath=${listRow(no)}[.//*[normalize-space()="${party}"]]`).count();
        // only this case's own bills: every row with the number must be of this run's party (never another session's bill)
        if (n && ours === n) for (let i = 0; i < n; i++) await os.deleteBill(app, no);
        else if (n) await app.note(`NOT deleted: ${n} row(s) numbered ${no}, ${ours} of them of ${party}`);
      }
      await os.home(app);
    });
  }
});
