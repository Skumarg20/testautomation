// TC_UTIL_088: Double-click Excel or PDF within 1 s   (P2; scenario NE-22)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: /support/sms-notification, toolbar a[title="Excel"] / a[title="PDF"] (utilities/TC_UTIL_080-081); the PDF opens
// in a new tab. Menu path Report > Combined Report > 'Management Report' tab > 'SMS Notification' (links by text).
// Test data: none. The SMS log is per user; an empty log still exports a file (ai-projects D7), so the count of files does
// not depend on rows.
// The double click is Playwright's dblclick (two clicks well within 1 s). Files and tabs are counted for 5 s (sheet) plus
// 5 s more, so a late second file is not missed.
// Error check: no app window (ngb-modal) and no app message that says error / fail / wrong / limit.
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company").
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Download, Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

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

test('Double-click Excel or PDF within 1 s',
  { tag: ['@TC_UTIL_088', '@p2', '@utilities', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_088', createsData: false });
  const page = app.page;
  const downloads: Download[] = [];
  const tabs: Page[] = [];
  const onDownload = (d: Download) => { downloads.push(d); };
  const onTab = (p: Page) => { tabs.push(p); };
  const toasts = async () => ((await page.evaluate(() => ((window as unknown as { __mbToasts?: { t: string; at: number }[] }).__mbToasts || []).map((x) => x.t)).catch(() => [])) as string[]);
  const noError = async (what: string) => {
    const said = (await toasts()).filter((t) => /error|fail|wrong|limit|too many|exception/i.test(t));
    expect(said, `${what}: no red / error toast`).toEqual([]);
    expect(await page.locator('ngb-modal-window:visible').count(), `${what}: no error dialog`).toBe(0);
  };

  try {
    await test.step('1. Open Report > Combined Report > Management Report > SMS Notification', async () => {
      await app.useCompany(os.COMPANY);
      await openSmsNotification(app);
      page.on('download', onDownload);
      page.context().on('page', onTab);
    });

    await test.step('2. Double-click the Excel icon quickly (two clicks within 1 second)', async () => {
      await app.dblclick('xpath=//a[@title="Excel"]', { note: 'Excel: double click' });
    });

    await test.step('3. Wait 5 seconds and count the downloaded files', async () => {
      await page.waitForTimeout(10000);
      await app.note(`Files after the double click: ${downloads.map((d) => d.suggestedFilename()).join(', ') || '(none)'}`);
      expect(downloads.length, 'only one file results from the double click').toBe(1);
      await noError('Excel');
    });

    await test.step('4. Repeat with the PDF icon and count the new tabs', async () => {
      await app.dblclick('xpath=//a[@title="PDF"]', { note: 'PDF: double click' });
      await page.waitForTimeout(10000);
      await app.note(`New tabs after the double click: ${tabs.map((t) => t.url().slice(0, 60)).join(', ') || '(none)'}`);
      expect(tabs.length, 'only one PDF tab results from the double click').toBe(1);
      await noError('PDF');
    });
  } finally {
    page.off('download', onDownload);
    page.context().off('page', onTab);
    for (const t of tabs) await t.close().catch(() => undefined);
  }
  await os.home(app);
});
