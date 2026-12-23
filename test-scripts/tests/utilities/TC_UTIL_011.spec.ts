// TC_UTIL_011: Offline: WhatsApp send from a saved bill   (P2; data-sync-offline DS-11)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Data note as TC_UTIL_005: QA GST Billing General, a NEW debtor per run (QA_Party_UTIL_011_<time>), QA_Item_Exempt Qty 1
// at 50 (the sheet's QA Chemist / QA_Party_Debtor / QA_Item_GST12 batch: "any trade"). The bill is saved ONLINE with
// F10 > Mode Of Payment SAVE (the proven save of os.saveBill); then the print window (trxn-print / 'Select Format').
// Selectors: ai-projects pages/data_sync/saved_bill_print.py (print window trxn-print, button "Whatsapp",
// trxnprint.component.html:81) + offline_guards.py. From the Angular source, not seen live.
// Safety: no WhatsApp can go out: the browser is offline at the click, and every WhatsApp endpoint is aborted for the
// whole test (each attempt is still counted for expected 2).
// Destructive: one party (kept) and one sale bill (deleted at the end, sheet step 9).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { appReady } from '../../lib/auth';
import * as os from '../../lib/outstandingSteps';

const OVERLAY_TITLE = 'No internet connection found.';
const OVERLAY = 'margerpapp-root > div.locked-screen';
const INTERNET_REQUIRED = 'Internet Required for this option!';
const WHATSAPP = /whatsapp\.margbooks\.com|Reports\/InvoiceExportOfflineWhatsapp|Notification\/SendWhatsapp|Whatsapp\/sendMessage/i;
const ERROR_ROUTE = /\/error(?:[/?#]|$)/;

async function poll(page: Page, f: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (await f().catch(() => false)) return true;
    await page.waitForTimeout(250);
  }
  return f().catch(() => false);
}

test('Offline: WhatsApp send from a saved bill',
  { tag: ['@TC_UTIL_011', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_011', createsData: true });
  const page = app.page;
  const context = page.context();
  const party = os.freshName('QA_Party_UTIL_011');
  const sent: string[] = [];
  const block = async (route: Route) => { sent.push(route.request().url()); await route.abort(); };
  const printWindow = page.locator('trxn-print').or(page.locator('ngb-modal-window').filter({ hasText: 'Select Format' }));
  let offline = false;
  let billNo = '';
  let saved = false;

  await context.route(WHATSAPP, block);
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

    await test.step('5. Press End and confirm "save" in the save window while ONLINE; the print window opens', async () => {
      if (app.failed) return;
      // F10 until the save window (Mode Of Payment) opens, then its SAVE (as os.saveBill, live-verified)
      for (let i = 0; i < 3 && !(await page.locator('ngb-modal-window:visible').count()); i++) {
        await app.press('F10', { note: 'F10 Save' });
        await poll(page, async () => (await page.locator('ngb-modal-window:visible').count()) > 0, 3000);
      }
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, optional: true, note: 'Mode Of Payment: SAVE (credit bill)' });
      await app.waitText('Sale Bill Saved Successfully');
      saved = !app.failed;
      if (app.failed) return;
      await expect(printWindow.first(), 'the print window opens').toBeVisible({ timeout: 60000 });
    });

    await test.step('6. In DevTools > Network set throttling to "Offline"; then In DevTools > Elements find div.locked-screen (child of margerpapp-root) and set style display:none (test-only tweak; the browser stays offline)', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true })).toBeVisible({ timeout: 10000 });
      await page.evaluate((sel) => document.querySelectorAll(sel).forEach((e) => { (e as HTMLElement).style.display = 'none'; }), OVERLAY);
      await expect(page.locator(OVERLAY).first()).toBeHidden();
    });

    await test.step('7. In the print window click "Whatsapp"', async () => {
      if (app.failed) return;
      await printWindow.first().getByRole('button', { name: /^\s*Whatsapp\s*$/i }).first().click();
      const warn = page.getByText(INTERNET_REQUIRED).first();
      await expect(warn.or(page.getByText('Website Under Maintenance').first()), 'a reaction to Whatsapp').toBeVisible({ timeout: 15000 });
      // Expected 3: record it if the app jumps to /error instead (the WhatsApp usage lookup may run before the guard)
      expect(page.url(), 'the app jumped to /error instead of the warning (sheet: record it)').not.toMatch(ERROR_ROUTE);
      // Expected 1
      await expect(warn, '"Internet Required for this option!"').toBeVisible();
      await app.screenshot('TC_UTIL_011_whatsapp');
      // Expected 2: no WhatsApp message (no call to the WhatsApp host)
      expect(sent, 'no call to the WhatsApp host').toEqual([]);
    });

    await test.step('8. Set throttling back to "No throttling"', async () => {
      await app.network('online', { note: 'Network online' });
      offline = false;
      await page.waitForTimeout(3000);
      if (!app.failed) expect(sent, 'still no WhatsApp call after reconnecting').toEqual([]);
    });

    await test.step('9. Close the print window (Esc), find the bill in Sale > Bill and delete it', async () => {
      await app.reload({ note: 'reload: the hidden overlay element comes back' });
      await os.home(app);
      if (saved) {
        const said = await os.deleteBill(app, billNo);
        await app.note(`delete of ${billNo}: ${said}`);
        saved = false;
        await os.saleBillList(app);
        if (!app.failed) expect(await os.inList(app, billNo), `bill ${billNo} is deleted`).toBe(false);
      }
    });
  } finally {
    if (offline) await context.setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await page.waitForTimeout(2000);
      if (ERROR_ROUTE.test(page.url()) || /\/login|accounts\./.test(page.url()) || !(await appReady(page, 4000))) {
        await app.relogin({ note: 'the app had left for /error: sign in again' });
        await app.useCompany(os.COMPANY);
      }
      if (saved) await os.deleteBill(app, billNo);
      await os.home(app);
    });
    await context.unroute(WHATSAPP, block).catch(() => undefined);
  }
});
