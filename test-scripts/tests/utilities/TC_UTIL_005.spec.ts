// TC_UTIL_005: Offline, save the sale bill with the keyboard (F10 or the screen's save key), since the overlay does not block keys   (P2; data-sync-offline DS-05)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Data note: the sheet says "any trade" (QA Chemist, QA_Party_Debtor, QA_Item_GST12 with a batch). The script makes its
// own data on the proven Outstanding steps instead (lib/outstandingSteps.ts, live-verified FE_OS_004): company
// QA GST Billing General, a NEW Bill-By-Bill debtor per run (QA_Party_UTIL_005_<time>), QA_Item_Exempt Qty 1 at 50.
// The save keys are pressed with page.keyboard (raw): once the app is on /error there is no company header, and the
// step runner's write guard would stop an app.press there.
// Texts of /error: ai-projects pages/data_sync/maintenance_page.py (errorpage.component.ts:17-20; not seen live).
// The case ENDS THE SESSION (the sheet: own login window): the clean-up signs in again and reopens the company.
// Destructive: creates one party (kept, a fresh name); the bill is never saved (offline).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { appReady } from '../../lib/auth';
import * as os from '../../lib/outstandingSteps';

const OVERLAY_TITLE = 'No internet connection found.';
const OVERLAY = 'margerpapp-root > div.locked-screen';
const SAVE_CALL = /BillSales\/Save|TempBillHold\/Save/i;
const ERROR_ROUTE = /\/error(?:[/?#]|$)/;
const MAINTENANCE = 'Website Under Maintenance';
const APOLOGY = "We're Sorry! Web site is down for maintenance";

async function poll(page: Page, f: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (await f().catch(() => false)) return true;
    await page.waitForTimeout(250);
  }
  return f().catch(() => false);
}

/** Steps 6-7: End (F10 when End does nothing); when the save window opens, Enter on its focused "save" button. */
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

test("Offline, save the sale bill with the keyboard (F10 or the screen's save key), since the overlay does not block keys",
  { tag: ['@TC_UTIL_005', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_005', createsData: true });
  const page = app.page;
  const party = os.freshName('QA_Party_UTIL_005');
  const saves: string[] = [];
  const failed: string[] = [];
  const onRequest = (r: { url(): string }) => { if (SAVE_CALL.test(r.url())) saves.push(r.url()); };
  const onFailed = (r: { url(): string }) => { if (SAVE_CALL.test(r.url())) failed.push(r.url()); };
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
    });

    await test.step('3. In Party, type QA_Party_Debtor and press Enter to select it', async () => {
      await os.createParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('4. In the item row, type QA_Item_GST12, press Enter, pick a batch with stock, type Qty 1 and press Enter', async () => {
      await os.itemLine(app, os.RATE);      // QA_Item_Exempt Qty 1 (see the data note)
    });

    await test.step('5. In DevTools > Network set throttling to "Offline"; the overlay appears', async () => {
      page.on('request', onRequest);
      page.on('requestfailed', onFailed);
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true }), 'the overlay appears').toBeVisible({ timeout: 10000 });
    });

    await test.step('6-7. Without the mouse, press End (save key of the sale bill; F10 if End does nothing); if the save window opens, press Enter on its focused "save" button', async () => {
      if (app.failed) return;
      await keyboardSave(app);
    });

    await test.step('8. Watch the address bar and the page', async () => {
      if (app.failed) return;
      // Expected 1: the keyboard is not blocked: the save is attempted
      // QUESTION: TC_COTH_167 live (18-Nov-2026, QA Billing General): F10 offline showed only the overlay, nothing was
      // saved and no jump to /error was noted. The sheet's expected (save attempted, /error) is asserted here.
      expect(saves.length, `a BillSales/Save request was attempted (keyboard not blocked); seen: ${JSON.stringify(saves)}`).toBeGreaterThan(0);
      // Expected 2: the save fails (status 0, no response) and the app goes to /error
      await expect(page, 'the app navigates to /error').toHaveURL(ERROR_ROUTE, { timeout: 30000 });
      expect(failed.length, 'the save request failed without an answer (status 0)').toBeGreaterThan(0);
      // Expected 3: the maintenance texts
      await expect(page.getByText(MAINTENANCE).first(), '"Website Under Maintenance" is shown').toBeVisible({ timeout: 30000 });
      await expect(page.getByText(APOLOGY).first(), `"${APOLOGY}" is shown`).toBeVisible();
      await app.screenshot('TC_UTIL_005_error_page');
      // Expected 4: no message says the internet is missing. QUESTION: while the browser is offline the root overlay
      // ("No internet connection found.") still sits over every route; the check reads the error page itself, without it.
      const own = await page.evaluate((sel) => {
        const body = document.body.innerText || '';
        const ov = [...document.querySelectorAll(sel)].map((e) => (e as HTMLElement).innerText || '').join(' ');
        return ov ? body.split(ov).join(' ') : body;
      }, OVERLAY);
      expect(own, 'the error page does not say the internet is missing').not.toMatch(/internet|connection|offline|network/i);
    });
  } finally {
    page.off('request', onRequest);
    page.off('requestfailed', onFailed);
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await page.waitForTimeout(3000);
      if (ERROR_ROUTE.test(page.url()) || /\/login|accounts\./.test(page.url()) || !(await appReady(page, 4000))) {
        await app.relogin({ note: 'the case ended the session: sign in again' });
      }
      await app.useCompany(os.COMPANY);
      await os.home(app);
    });
  }
});
