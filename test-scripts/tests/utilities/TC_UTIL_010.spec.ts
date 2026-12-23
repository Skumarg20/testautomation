// TC_UTIL_010: Offline on Sale list: Email, Upload Bills, WhatsApp   (P2; data-sync-offline DS-10)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Data note: the sheet needs "at least one saved sale bill" in QA Chemist ("any trade"). The script saves its own bill on
// the proven Outstanding steps (lib/outstandingSteps.ts, live-verified FE_OS_004): QA GST Billing General, a NEW debtor
// per run (QA_Party_UTIL_010_<time>), QA_Item_Exempt Qty 1 = 50.00. The ticked bill is that bill (the sheet: the first
// bill; any ticked bill serves the check), deleted at the end.
// Selectors: ai-projects pages/data_sync/sale_list_sends.py (row check box .ag-selection-checkbox, button "Upload",
// Alt+E / Alt+W) + offline_guards.py (overlay, send endpoints). From the Angular source, not seen live.
// Safety: nothing can be sent: the browser is offline while the three are tried, and every e-mail / WhatsApp / upload
// endpoint is aborted for the whole test (each attempt is still counted for expected 3).
// Destructive: one party (kept) and one sale bill (deleted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { appReady } from '../../lib/auth';
import * as os from '../../lib/outstandingSteps';

const OVERLAY_TITLE = 'No internet connection found.';
const OVERLAY = 'margerpapp-root > div.locked-screen';
const INTERNET_REQUIRED = 'Internet Required for this option!';
const SENDS = /whatsapp\.margbooks\.com|BillSales\/SalesInvoiceUpload|Reports\/InvoiceExportOfflineWhatsapp|Template\/SendEmailPdfExcel|Notification\/SendWhatsapp|Whatsapp\/sendMessage/i;
const ERROR_ROUTE = /\/error(?:[/?#]|$)/;
const listRow = (no: string) => `//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]]`;

async function closeWarning(page: Page): Promise<void> {
  const ok = page.locator('ngb-modal-window #btnYes:visible, ngb-modal-window button:visible').filter({ hasText: /^\s*(ok|yes|close)\s*$/i });
  if (await ok.count()) await ok.first().click().catch(() => undefined);
  else await page.keyboard.press('Escape');
  await expect(page.getByText(INTERNET_REQUIRED)).toHaveCount(0, { timeout: 5000 }).catch(() => undefined);
}

/** The warning after one action; also says whether the app jumped to /error instead (sheet expected 4: record it). */
async function expectWarning(page: Page, what: string): Promise<void> {
  const shown = page.getByText(INTERNET_REQUIRED).first();
  await expect(shown.or(page.getByText('Website Under Maintenance').first()), `${what}: a reaction`).toBeVisible({ timeout: 15000 });
  expect(page.url(), `${what}: the app jumped to /error "Website Under Maintenance" instead of the warning (sheet: record it)`).not.toMatch(ERROR_ROUTE);
  await expect(shown, `${what}: "Internet Required for this option!"`).toBeVisible();
}

test('Offline on Sale list: Email, Upload Bills, WhatsApp',
  { tag: ['@TC_UTIL_010', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_010', createsData: true });
  const page = app.page;
  const context = page.context();
  const party = os.freshName('QA_Party_UTIL_010');
  const sent: string[] = [];
  const block = async (route: Route) => { sent.push(route.request().url()); await route.abort(); };
  let offline = false;
  let billNo = '';

  await context.route(SENDS, block);
  try {
    await test.step('Precondition: one saved sale bill in the list (made by the script)', async () => {
      await app.useCompany(os.COMPANY);
      billNo = await os.saleBill(app, party, os.RATE, { create: true });
      if (!app.failed) expect(billNo, 'the bill was saved with a number').toBeTruthy();
    });

    await test.step('1. Open Sale > Bill (sale bill list) while online', async () => {
      await os.saleBillList(app);
      await app.assertVisible(`xpath=${listRow(billNo)}`, { note: `bill ${billNo} is in the list` });
    });

    await test.step('2. Tick the check box of the first bill in the grid', async () => {
      await app.click(`xpath=(${listRow(billNo)}//*[contains(@class,"ag-selection-checkbox")])[1]`, { note: `tick bill ${billNo}` });
      await app.sleep(1);
    });

    await test.step('3. In DevTools > Network set throttling to "Offline"; then In DevTools > Elements find div.locked-screen (child of margerpapp-root) and set style display:none (test-only tweak; the browser stays offline)', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true })).toBeVisible({ timeout: 10000 });
      await page.evaluate((sel) => document.querySelectorAll(sel).forEach((e) => { (e as HTMLElement).style.display = 'none'; }), OVERLAY);
      await expect(page.locator(OVERLAY).first()).toBeHidden();
    });

    await test.step('4. Click the "Upload" button (Upload Bills)', async () => {
      if (app.failed) return;
      await page.getByRole('button', { name: /^\s*Upload\s*$/ }).first().click();
      // Expected 1
      await expectWarning(page, 'Upload');
      await app.screenshot('TC_UTIL_010_upload');
    });

    await test.step('5. Close the warning and press Alt+E (Email) with the bill still ticked', async () => {
      if (app.failed) return;
      await closeWarning(page);
      await page.keyboard.press('Alt+E');
      // Expected 2 (Email)
      await expectWarning(page, 'Email (Alt+E)');
      await app.screenshot('TC_UTIL_010_email');
    });

    await test.step('6. Close the warning and press Alt+W (WhatsApp)', async () => {
      if (app.failed) return;
      await closeWarning(page);
      await page.keyboard.press('Alt+W');
      // Expected 2 (WhatsApp)
      await expectWarning(page, 'WhatsApp (Alt+W)');
      await app.screenshot('TC_UTIL_010_whatsapp');
      await closeWarning(page);
      // Expected 3: no e-mail, WhatsApp or upload request
      expect(sent, 'no e-mail, WhatsApp or upload request was sent').toEqual([]);
    });

    await test.step('7. Set throttling back to "No throttling"', async () => {
      await app.network('online', { note: 'Network online' });
      offline = false;
      await page.waitForTimeout(3000);
      if (!app.failed) expect(sent, 'still nothing sent after reconnecting').toEqual([]);
    });
  } finally {
    if (offline) await context.setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await page.waitForTimeout(2000);
      if (ERROR_ROUTE.test(page.url()) || /\/login|accounts\./.test(page.url()) || !(await appReady(page, 4000))) {
        await app.relogin({ note: 'the app had left for /error: sign in again' });
      } else {
        await app.reload({ note: 'reload: the hidden overlay element comes back' });
      }
      await app.useCompany(os.COMPANY);
      if (billNo) await os.deleteBill(app, billNo);
      await os.home(app);
    });
    await context.unroute(SENDS, block).catch(() => undefined);
  }
});
