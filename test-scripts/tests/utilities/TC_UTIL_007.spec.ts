// TC_UTIL_007: After DS-05/06, log in again and search for the bill   (P2; data-sync-offline DS-07)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Step 1 (TC_UTIL_005 + TC_UTIL_006) is done here with their own steps: the case never depends on another run.
// Data note as TC_UTIL_005: QA GST Billing General, a NEW debtor per run (QA_Party_UTIL_007_<time>), QA_Item_Exempt Qty 1.
// Expected 3 (number not consumed) is UNVERIFIED in the sheet: another session saving a sale bill in the same company
// meanwhile would move the number on (sheet precondition: ideally nobody else saves sale bills during the test).
// The case ENDS THE SESSION and signs in again (step 3, app.relogin).
// Destructive: creates one party (kept, a fresh name); no bill is saved (the new form of step 5 is closed unsaved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { appReady } from '../../lib/auth';
import * as os from '../../lib/outstandingSteps';

const OVERLAY_TITLE = 'No internet connection found.';
const SAVE_CALL = /BillSales\/Save/i;   // the sheet's "BillSales/Save" (a TempBillHold draft of the new form in step 5 is not a retry)
const ERROR_ROUTE = /\/error(?:[/?#]|$)/;
const LOGIN_ROUTE = /\/login(?:[/?#]|$)|accounts\./;
const MAINTENANCE = 'Website Under Maintenance';

async function poll(page: Page, f: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (await f().catch(() => false)) return true;
    await page.waitForTimeout(250);
  }
  return f().catch(() => false);
}

/** TC_UTIL_005 steps 6-7: End (F10 when End does nothing); Enter on the save window's focused "save" button. */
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
      await app.note('the save window opened: Enter on its focused "save" button');
      await poll(page, async () => onError(), 8000);
    } else {
      await page.keyboard.press('F10');
      await app.note('End did nothing visible: F10');
    }
  }
}

test('After DS-05/06, log in again and search for the bill',
  { tag: ['@TC_UTIL_007', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_007', createsData: true });
  const page = app.page;
  const party = os.freshName('QA_Party_UTIL_007');
  const saves: string[] = [];
  const onRequest = (r: { url(): string }) => { if (SAVE_CALL.test(r.url())) saves.push(r.url()); };
  let offline = false;
  let billNo = '';

  try {
    await test.step('1. Do TC_UTIL_005 and TC_UTIL_006 (offline keyboard save -> /error -> reconnect -> /login)', async () => {
      await app.useCompany(os.COMPANY);
      await os.saleBillList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Select Party');
      await app.sleep(2);
      billNo = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. noted before the offline save' });
      await os.createParty(app, party);
      await os.itemLine(app, os.RATE);
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true })).toBeVisible({ timeout: 10000 });
      await keyboardSave(app);
      await expect(page, 'TC_UTIL_005: the app is on /error').toHaveURL(ERROR_ROUTE, { timeout: 30000 });
      await expect(page.getByText(MAINTENANCE).first()).toBeVisible({ timeout: 30000 });
    });

    await test.step('2. Keep DevTools > Network with "Preserve log" on and filter "Save" from the moment you reconnect', async () => {
      page.on('request', onRequest);
      await app.network('online', { note: 'Network online (reconnect)' });
      offline = false;
      await app.reload({ note: 'TC_UTIL_006: F5 on /error' });
      if (app.failed) return;
      await expect(page, 'TC_UTIL_006: the app goes to the login screen').toHaveURL(LOGIN_ROUTE, { timeout: 60000 });
    });

    await test.step('3. Log in again and open QA Chemist', async () => {
      await app.relogin({ note: 'Log in again' });
      await app.useCompany(os.COMPANY);   // the company of the bill (see the data note)
    });

    await test.step('4. Open Sale > Bill and look for the Bill No. noted before', async () => {
      await os.saleBillList(app);
      // Expected 1: the offline save created nothing
      if (!app.failed) expect(await os.inList(app, billNo), `no bill ${billNo} in the sale list`).toBe(false);
    });

    await test.step('5. Press F2 to open a new sale bill and read its Bill No.; press Esc without saving', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Select Party');
      await app.sleep(2);
      const now = await app.readValue('[formcontrolname="entryNo"]', 'billNoAgain', { note: 'Bill No. of the new form' });
      await app.screenshot('TC_UTIL_007_new_form');
      await os.home(app);                 // Esc, close without saving
      if (app.failed) return;
      // Expected 2: no silent background retry after reconnecting
      expect(saves, 'no BillSales/Save request after reconnecting').toEqual([]);
      // Expected 3: the number was not used up
      expect(now, 'the new bill form shows the same Bill No. as noted before (number not consumed)').toBe(billNo);
    });
  } finally {
    page.off('request', onRequest);
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await page.waitForTimeout(3000);
      if (ERROR_ROUTE.test(page.url()) || LOGIN_ROUTE.test(page.url()) || !(await appReady(page, 4000))) {
        await app.relogin({ note: 'sign in again' });
      }
      await app.useCompany(os.COMPANY);
      await os.home(app);
    });
  }
});
