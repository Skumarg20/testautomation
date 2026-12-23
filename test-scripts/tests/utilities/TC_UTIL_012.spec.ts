// TC_UTIL_012: Offline: fetch ledger details by GSTIN in Account Master   (P2; data-sync-offline DS-12)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: Master > Ledger = Ledger Master list (Alt+L, as lib/purchaseSteps.openLedgerList); Create/F2 opens the ledger
// form (#txtlegername, as lib/outstandingSteps.createParty). GST Verification window: ai-projects
// pages/data_sync/gst_verification.py (form#gstForm, input#gst, F10 verifies; from the Angular source, not seen live).
// While offline the overlay covers the form, so the boxes are typed into without the mouse (locator.fill / press).
// The exact offline message is UNVERIFIED (sheet ref): any app message saying the lookup failed counts.
// Safety: the paid GST lookup and its encryption call are aborted for the whole test (offline anyway).
// Company: QA Chemist (GST, the sheet's). The ledger is never saved (Esc). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { getToasts, pageNow } from '../../lib/safety';
import * as os from '../../lib/outstandingSteps';

const OVERLAY_TITLE = 'No internet connection found.';
const GST_LOOKUP = /gstcafenew\.margerp\.com|EInvoiceEncDec\/EncryptAES|EInvoiceEncDec\/DecryptAESGST/i;
const GSTIN = '27AAPFU0939F1ZV';   // the sheet's sample (not a customer)
const FAILED = /internet|connection|network|unable|not (be )?(possible|available|found|verified)|could not|failed|fail|error|try again/i;

test('Offline: fetch ledger details by GSTIN in Account Master',
  { tag: ['@TC_UTIL_012', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_012', createsData: false });
  const page = app.page;
  const context = page.context();
  const name = os.freshName('QA_Ledger_UTIL_012');
  const lookups: string[] = [];
  const block = async (route: Route) => { lookups.push(route.request().url()); await route.abort(); };
  const gstWindow = page.locator('form#gstForm');
  let offline = false;
  let since = 0;

  await context.route(GST_LOOKUP, block);
  try {
    await test.step('1. Open Master > Ledger and create a new ledger (Create/F2)', async () => {
      await app.useCompany('QA Chemist');
      await app.openScreen('dashboard');
      await app.press('Alt+L', { note: 'Master > Ledger (Ledger Master)' });
      await app.waitText('Ledger Master');
      await app.sleep(2);
      await app.press('F2', { note: 'Create/F2' });
      await app.sleep(2);
      await app.assertVisible('#txtlegername', { note: 'the new ledger form is open' });
    });

    await test.step('2. Click "GST Verification"; the GST Verification window opens', async () => {
      await app.click('xpath=//button[normalize-space()="GST Verification"]', { note: 'GST Verification' });
      await app.sleep(2);
      if (app.failed) return;
      await expect(gstWindow, 'the GST Verification window opens').toBeVisible({ timeout: 15000 });
    });

    await test.step('3. In DevTools > Network set throttling to "Offline"', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true })).toBeVisible({ timeout: 10000 });
    });

    await test.step('4. In "GST No." type a valid-format GSTIN, e.g. 27AAPFU0939F1ZV (sample, not a customer)', async () => {
      if (app.failed) return;
      await gstWindow.locator('input#gst').fill(GSTIN);
      await expect(gstWindow.locator('input#gst')).toHaveValue(GSTIN);
    });

    await test.step('5. Press F10 (Verify)', async () => {
      if (app.failed) return;
      since = await pageNow(page);
      await gstWindow.locator('input#gst').press('F10');
      await page.waitForTimeout(5000);
      await app.screenshot('TC_UTIL_012_verify_offline');
      // Expected 3: no jump to /error "Website Under Maintenance" (that would be defect D3)
      expect(page.url(), 'the app does NOT jump to /error').not.toMatch(/\/error(?:[/?#]|$)/);
      await expect(page.getByText('Website Under Maintenance')).toHaveCount(0);
      // Expected 1: a clear error (lookup not possible), the app stays on the ledger form
      // QUESTION: the exact offline message is not in any source; any new message saying the lookup failed is accepted.
      const toasts = (await getToasts(page)).filter((t) => Number(t.at ?? 0) >= since).map((t) => String(t.t ?? ''));
      const windows = await page.locator('ngb-modal-window:visible, .swal2-popup:visible').allInnerTexts().catch(() => [] as string[]);
      const said = [...toasts, ...windows.filter((w) => !/GST Verification/i.test(w) || FAILED.test(w))].join(' | ').replace(/\s+/g, ' ');
      await app.note(`after Verify offline the app said: ${JSON.stringify(said)}`);
      expect(said, 'a clear error is shown (lookup not possible)').toMatch(FAILED);
      await expect(page.locator('#txtlegername'), 'the app stays on the ledger form').toBeAttached();
    });

    await test.step('6. Close the message/window and type a name in the ledger Name field', async () => {
      if (app.failed) return;
      for (let i = 0; i < 3 && (await gstWindow.isVisible().catch(() => false) || await page.locator('ngb-modal-window:visible').count()); i++) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(800);
      }
      // Expected 2: the fields can still be filled by hand (Name, GSTIN)
      // QUESTION: the address box of the ledger form has no known selector; Name and GSTIN are checked.
      await page.locator('#txtlegername').fill(name);
      await expect(page.locator('#txtlegername'), 'Name can be typed by hand').toHaveValue(name);
      const gst = page.locator('#txtGSTNo');
      if (await gst.isVisible().catch(() => false)) {
        await gst.fill(GSTIN);
        await expect(gst, 'GSTIN can be typed by hand').toHaveValue(GSTIN);
      }
      expect(lookups, 'nothing reached the GST lookup').toEqual([]);
    });

    await test.step('7. Set throttling back to "No throttling"; press Esc and do not save the ledger', async () => {
      await app.network('online', { note: 'Network online' });
      offline = false;
      await app.press('Escape', { note: 'Esc, do not save' });
      await app.sleep(1.5);
      await app.click('#btnYes', { insideModal: true, optional: true, note: 'close without saving (when asked)' });
      await app.sleep(1.5);
    });
  } finally {
    if (offline) await context.setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await app.openScreen('dashboard');
    });
    await context.unroute(GST_LOOKUP, block).catch(() => undefined);
  }
});
