// TC_UTIL_084: SMS Notification with no rows (new user or route-mock empty)   (P2; scenario NE-18)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: no new user is made (the login is shared): the sheet's other way is used - the SMS log call
// GET RegisterUser/GetSmsHistoryByuserID is answered by the test with its real answer emptied (every list in Data = []).
// A service worker would answer the call before the route sees it (ai-projects N5), so it is unregistered first, and the
// test checks its route really answered (else it fails: the log was not emptied).
// Screen: /support/sms-notification (utilities/TC_UTIL_080), grid #userActivityLogs, toolbar a[title="Excel"] / a[title="PDF"].
// Menu path Report > Combined Report > 'Management Report' tab > 'SMS Notification' (KB careportal #80743db4, links by text).
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company").
// Expected kept from the sheet: warning "Exporting data not found !" and no file / no PDF tab. The sheet's own note and
// ai-projects D7 say this screen has no empty guard (an empty .xls is saved): if so this test FAILS, as the sheet asks to record.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Download, Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const SMS_LOG = (u: URL) => /registeruser\/getsmshistorybyuserid/i.test(u.pathname);

/** Report (left menu) > 'Combined Report' > 'Management Report' tab > 'SMS Notification'. */
async function openSmsNotification(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Report (left menu)' });
  await app.waitText('Combined Report');
  await app.sleep(2);
  await app.clickText('Management Report', { note: "'Management Report' tab" });
  await app.sleep(1.5);
  await app.clickText('SMS Notification', { note: "'SMS Notification'" });
  await app.page.waitForURL(/sms-notification/i, { timeout: 30000 });
  await app.waitText('Show Use Date');
  await app.sleep(3);
}

/** Empty every list in the answer's Data (Data itself when it is a list). */
function emptied(json: Record<string, unknown>): Record<string, unknown> {
  const d = json.Data;
  if (Array.isArray(d)) return { ...json, Data: [] };
  if (d && typeof d === 'object') {
    const o: Record<string, unknown> = { ...(d as Record<string, unknown>) };
    for (const k of Object.keys(o)) if (Array.isArray(o[k])) o[k] = [];
    return { ...json, Data: o };
  }
  return { ...json, Data: [] };
}

test('SMS Notification with no rows (new user or route-mock empty)',
  { tag: ['@TC_UTIL_084', '@p2', '@utilities', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_084', createsData: false });
  const page = app.page;
  let hits = 0;
  const handler = async (route: Route) => {
    hits += 1;
    const res = await route.fetch();
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    await route.fulfill({ response: res, json: emptied(json) });
  };
  const downloads: Download[] = [];
  const tabs: Page[] = [];
  const onDownload = (d: Download) => { downloads.push(d); };
  const onTab = (p: Page) => { tabs.push(p); };
  // the app's messages since the page load (the fixture's toast recorder, lib/js.ts TOAST_JS)
  const toasts = async () => ((await page.evaluate(() => ((window as unknown as { __mbToasts?: { t: string }[] }).__mbToasts || []).map((x) => x.t)).catch(() => [])) as string[]).join(' | ');

  try {
    await test.step('1. Log in as the user with no SMS history', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      await page.route(SMS_LOG, handler);
      await page.evaluate(async () => {
        const sw = navigator.serviceWorker;
        if (sw) for (const r of await sw.getRegistrations()) await r.unregister();
      }).catch(() => undefined);
      await app.reload({ note: 'Reload: the SMS log of this user is answered empty by the test' });
      await os.home(app);
    });

    await test.step('2. Open Report > Combined Report > Management Report > SMS Notification', async () => {
      await openSmsNotification(app);
      expect(hits, 'the SMS log call was answered by the test (emptied)').toBeGreaterThan(0);
    });

    await test.step('3. Check the grid is empty', async () => {
      const rows = await page.locator('#userActivityLogs .ag-center-cols-container .ag-row').count();
      expect(rows, 'the SMS Notification grid has no row').toBe(0);
    });

    await test.step('4. Click the Excel icon', async () => {
      page.on('download', onDownload);
      await app.click('xpath=//a[@title="Excel"]', { note: 'Excel' });
    });

    await test.step('5. Watch for a toast and for any download', async () => {
      await page.waitForTimeout(8000);
      const said = await toasts();
      await app.note(`Toasts: ${said || '(none)'}; downloads: ${downloads.map((d) => d.suggestedFilename()).join(', ') || '(none)'}`);
      expect(said, 'warning "Exporting data not found !"').toMatch(/Exporting data not found/i);
      expect(downloads.map((d) => d.suggestedFilename()), 'no file (no empty .xls) is saved').toEqual([]);
    });

    await test.step('6. Click the PDF icon and watch for a new tab', async () => {
      page.context().on('page', onTab);
      await app.click('xpath=//a[@title="PDF"]', { note: 'PDF' });
      await page.waitForTimeout(8000);
      await app.note(`New tabs after PDF: ${tabs.map((t) => t.url()).join(', ') || '(none)'}`);
      expect(tabs.length, 'no blank PDF tab opens').toBe(0);
    });
  } finally {
    page.off('download', onDownload);
    page.context().off('page', onTab);
    for (const t of tabs) await t.close().catch(() => undefined);
    await page.unroute(SMS_LOG, handler).catch(() => undefined);
  }
  await os.home(app);
});
