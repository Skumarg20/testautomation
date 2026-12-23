// TC_UTIL_006: From DS-05, reconnect and reload /error   (P2; data-sync-offline DS-06)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// The start state of the sheet ("Start from TC_UTIL_005: the browser is offline and shows /error") is made here again
// with TC_UTIL_005's own steps (new bill, offline, keyboard save -> /error): the case never depends on another run.
// Data note as TC_UTIL_005: QA GST Billing General, a NEW debtor per run (QA_Party_UTIL_006_<time>), QA_Item_Exempt Qty 1.
// Selectors / texts: ai-projects pages/data_sync/maintenance_page.py (errorpage.component.ts:53-65; login.component.ts:336-343
// logs the session out). Not seen live.
// The case ENDS THE SESSION: the clean-up signs in again and reopens the company.
// Destructive: creates one party (kept, a fresh name); the bill is never saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { appReady } from '../../lib/auth';
import * as os from '../../lib/outstandingSteps';

const OVERLAY_TITLE = 'No internet connection found.';
const SAVE_CALL = /BillSales\/Save|TempBillHold\/Save/i;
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

test('From DS-05, reconnect and reload /error',
  { tag: ['@TC_UTIL_006', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_006', createsData: true });
  const page = app.page;
  const party = os.freshName('QA_Party_UTIL_006');
  const saves: string[] = [];
  const onRequest = (r: { url(): string }) => { if (SAVE_CALL.test(r.url())) saves.push(r.url()); };
  let offline = false;

  try {
    await test.step('Start (TC_UTIL_005): new sale bill with party and item, offline, End/F10 + save -> /error "Website Under Maintenance"', async () => {
      await app.useCompany(os.COMPANY);
      await os.saleBillList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Select Party');
      await app.sleep(2);
      await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No. on the new form' });
      await os.createParty(app, party);
      await os.itemLine(app, os.RATE);
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true })).toBeVisible({ timeout: 10000 });
      await keyboardSave(app);
      await expect(page, 'start state: the app is on /error').toHaveURL(ERROR_ROUTE, { timeout: 30000 });
      await expect(page.getByText(MAINTENANCE).first()).toBeVisible({ timeout: 30000 });
    });

    await test.step('1. In DevTools > Network set throttling back to "No throttling"', async () => {
      page.on('request', onRequest);       // from the reconnect on: any (retried) save is counted
      await app.network('online', { note: 'Network online' });
      offline = false;
    });

    await test.step('2. Press F5 to reload the /error page', async () => {
      await app.reload({ note: 'F5 on /error' });
    });

    await test.step('3. Watch the address bar', async () => {
      if (app.failed) return;
      // Expected 1: from /error to the login screen
      await expect(page, 'after the reload the app goes to the login screen').toHaveURL(LOGIN_ROUTE, { timeout: 60000 });
      await app.screenshot('TC_UTIL_006_login');
    });

    await test.step('4. Type the dashboard URL (/dashboard) in the address bar and press Enter', async () => {
      await app.goto('/dashboard', { note: 'open /dashboard' });
      if (app.failed) return;
      // Expected 2: signed out: /dashboard lands on the login screen again
      await expect(page, 'the user is signed out: /dashboard leads to the login screen').toHaveURL(LOGIN_ROUTE, { timeout: 60000 });
      expect(await appReady(page, 3000), 'no company / app layout is open').toBe(false);
      // Expected 3: the unsaved bill is lost: no retry and no message offering to restore it
      expect(saves, 'no BillSales/Save retry after reconnecting').toEqual([]);
      await expect(page.getByText(/restore|unsaved|recover/i), 'no message offering to restore the bill').toHaveCount(0);
    });
  } finally {
    page.off('request', onRequest);
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await page.waitForTimeout(3000);
      if (ERROR_ROUTE.test(page.url()) || LOGIN_ROUTE.test(page.url()) || !(await appReady(page, 4000))) {
        await app.relogin({ note: 'the case ended the session: sign in again' });
      }
      await app.useCompany(os.COMPANY);
      await os.home(app);
    });
  }
});
