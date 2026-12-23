// TC_UTIL_098: Tick one row   (P2; scenario NE-32, CRM > Prescription Reminder)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: /report/crm/prescription/cm-default (utilities/TC_UTIL_097; code report.module.ts:182), h1 "Prescription
// Reminder", rows with a tick box; a[title="Send SMS"] shows only when rows exist AND a row is ticked
// (prescription.reminder.component.ts:230-240, trial.balance.component.html:13-16, :343-346).
// Test data: the sheet needs "at least one due prescription in the list" in QA Chemist.
// QUESTION: a due prescription cannot be made by the script yet (saving a prescription and its due window are not
// recorded live, see TC_UTIL_100); when the list is empty this test FAILS at step 3 with "no due prescription" (data gap).
// SAFETY: Send SMS is never clicked; SendBulkSMSTemplate / Reports/InsertBulkReminderData are refused and counted anyway.
// Data notes: company QA Chemist (sheet; chemist trade).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const SEND_SMS = 'xpath=//a[@title="Send SMS"]';
const TICK = 'xpath=(//div[@role="row"][@row-index="0"][not(ancestor::ngb-modal-window)]//*[contains(@class,"ag-selection-checkbox") or @type="checkbox" or @role="checkbox"])[1]';
const SENDS = (u: URL) => /sendbulksms|insertbulkreminderdata|bulkreminderinsert/i.test(u.href);

test('Tick one row',
  { tag: ['@TC_UTIL_098', '@p2', '@utilities', '@reminders'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_098', createsData: false });
  const page = app.page;
  const sent: string[] = [];
  const block = async (route: Route) => {
    sent.push(`${route.request().method()} ${route.request().url()}`);
    console.log(`  [blocked] ${route.request().method()} ${route.request().url()} (no real SMS from tests)`);
    return route.abort();
  };

  try {
    await test.step('1. Log in and open QA Chemist', async () => {
      await page.route(SENDS, block);
      await app.useCompany('QA Chemist');
      await os.home(app);
      // a service worker would send the app's calls past page.route (ai-projects N5): unregister it and reload first
      await page.evaluate(async () => {
        const sw = navigator.serviceWorker;
        if (sw) for (const r of await sw.getRegistrations()) await r.unregister();
      }).catch(() => undefined);
      await app.reload({ note: 'Reload: the page is no longer served by the service worker' });
      await os.home(app);
    });

    await test.step('2. Open CRM > Prescription Reminder', async () => {
      await app.goto('/report/crm/prescription/cm-default', { note: 'CRM > Prescription Reminder' });
      await app.waitText('Prescription Reminder');
      await app.sleep(4);
    });

    await test.step('3. Tick the check box of one row', async () => {
      const rows = await page.locator('xpath=//div[@role="row"][@row-index][not(ancestor::ngb-modal-window)][not(ancestor::*[contains(@class,"ag-header")])]').count();
      expect(rows, 'precondition: at least one due prescription is listed (data gap otherwise)').toBeGreaterThan(0);
      await app.assertNotVisible(SEND_SMS, { note: 'no row ticked yet: Send SMS hidden' });
      await app.click(TICK, { note: 'Tick row 1' });
      await app.sleep(1.5);
    });

    await test.step('4. Look at the toolbar', async () => {
      await app.assertVisible(SEND_SMS, { note: '"Send SMS" appears once a row is ticked' });
    });

    await test.step('5. Do NOT click Send SMS', async () => {
      await app.note('Send SMS is not clicked');
    });

    await test.step('6. Untick the row', async () => {
      await app.click(TICK, { note: 'Untick row 1' });
      await app.sleep(1.5);
      await app.assertNotVisible(SEND_SMS, { note: 'Send SMS hides again when no row is ticked' });
      expect(sent, 'nothing is sent').toEqual([]);
    });
  } finally {
    await page.unroute(SENDS, block).catch(() => undefined);
  }
  await os.home(app);
});
