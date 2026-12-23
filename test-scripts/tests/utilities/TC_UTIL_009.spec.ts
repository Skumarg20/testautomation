// TC_UTIL_009: Offline: open the help-portal link or the Pharma helpline from the header with the keyboard, or with the overlay removed in a test-only DOM tweak   (P2; data-sync-offline DS-09)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: ai-projects margbooks-test-automation/e2e/pages/data_sync/help_links.py + offline_guards.py (Help icon
// a[title=Help], window div.help-window with the link "Visit portal", helpline [title="Pharma Free Drug Helpline"],
// overlay margerpapp-root > div.locked-screen; from the Angular source, not seen live).
// Safety: every request to the care portal / outside hosts is aborted for the whole test (a failed guard can open nothing).
// Company: QA Chemist (pharma, business type 5: the helpline link needs it). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';

const OVERLAY_TITLE = 'No internet connection found.';
const OVERLAY = 'margerpapp-root > div.locked-screen';
const INTERNET_REQUIRED = 'Internet Required for this option!';
const OUTSIDE = /care\.margcompusoft\.com|whatsapp\.margbooks\.com|gstcafenew\.margerp\.com/i;
const PHARMA_NXT = /\/pharmanxt(?:[/?#]|$)/;

/** Close the warning: its OK / Yes button, else Esc. */
async function closeWarning(page: Page): Promise<void> {
  const ok = page.locator('ngb-modal-window #btnYes:visible, ngb-modal-window button:visible').filter({ hasText: /^\s*(ok|yes|close)\s*$/i });
  if (await ok.count()) await ok.first().click().catch(() => undefined);
  else await page.keyboard.press('Escape');
  await expect(page.getByText(INTERNET_REQUIRED)).toHaveCount(0, { timeout: 5000 }).catch(() => undefined);
}

test('Offline: open the help-portal link or the Pharma helpline from the header with the keyboard, or with the overlay removed in a test-only...',
  { tag: ['@TC_UTIL_009', '@p2', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_009', createsData: false });
  const page = app.page;
  const context = page.context();
  const outside: string[] = [];
  const block = async (route: Route) => { outside.push(route.request().url()); await route.abort(); };
  const newPages: string[] = [];
  const onPage = (p: Page) => { newPages.push(p.url()); };
  let offline = false;
  let urlBefore = '';

  await context.route(OUTSIDE, block);
  context.on('page', onPage);
  try {
    await test.step('1. Log in, open QA Chemist; while ONLINE click the Help icon in the header: the Help window with "Visit portal" opens', async () => {
      await app.useCompany('QA Chemist');
      await app.openScreen('dashboard');
      await app.sleep(2);
      await app.click('a[title="Help"]', { note: 'Help icon' });
      await app.sleep(2);
      await app.assertVisible('xpath=//div[contains(@class,"help-window")]//a[contains(normalize-space(),"Visit portal")]', { note: 'Help window with "Visit portal"' });
      urlBefore = page.url();
    });

    await test.step('2. In DevTools > Network set throttling to "Offline"; the overlay appears', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      if (app.failed) return;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true })).toBeVisible({ timeout: 10000 });
    });

    await test.step('3. In DevTools > Elements find div.locked-screen (child of margerpapp-root) and set style display:none (test-only tweak; the browser stays offline)', async () => {
      if (app.failed) return;
      await page.evaluate((sel) => document.querySelectorAll(sel).forEach((e) => { (e as HTMLElement).style.display = 'none'; }), OVERLAY);
      await expect(page.locator(OVERLAY).first()).toBeHidden();
    });

    await test.step('4. Click "Visit portal" in the Help window', async () => {
      if (app.failed) return;
      await page.locator('div.help-window').getByText('Visit portal').first().click();
      // Expected 1: the warning
      await expect(page.getByText(INTERNET_REQUIRED).first(), 'Visit portal: "Internet Required for this option!"').toBeVisible({ timeout: 15000 });
      await app.screenshot('TC_UTIL_009_portal');
    });

    await test.step('5. Close the warning, then click the "Pharma Free Drug Helpline" link in the header', async () => {
      if (app.failed) return;
      await closeWarning(page);
      await page.keyboard.press('Escape');          // the Help window
      await page.waitForTimeout(800);
      await page.getByTitle('Pharma Free Drug Helpline', { exact: true }).first().click();
      // Expected 1: the warning again
      await expect(page.getByText(INTERNET_REQUIRED).first(), 'Drug Helpline: "Internet Required for this option!"').toBeVisible({ timeout: 15000 });
      await app.screenshot('TC_UTIL_009_helpline');
      // Expected 2: no new tab / care-portal page, no move to /pharmanxt
      expect(newPages, 'no new tab opened').toEqual([]);
      expect(outside, 'no care-portal (outside) page was requested').toEqual([]);
      await expect(page, 'the app did not move to /pharmanxt').not.toHaveURL(PHARMA_NXT);
      // Expected 3: the current screen stays as it was
      expect(page.url(), 'the current screen stays as it was').toBe(urlBefore);
      await closeWarning(page);
    });

    await test.step('6. Set throttling back to "No throttling"', async () => {
      await app.network('online', { note: 'Network online' });
      offline = false;
    });
  } finally {
    context.off('page', onPage);
    if (offline) await context.setOffline(false).catch(() => undefined);
    await context.unroute(OUTSIDE, block).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await app.reload({ note: 'reload: the hidden overlay element comes back as the app draws it' });
      await app.openScreen('dashboard');
    });
  }
});
