// TC_UTIL_023: Open /datasync in the web app (public route)   (P2; data-sync-offline DS-23)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Form ids: ai-projects pages/data_sync/data_sync_form.py + sheet ref data-sync.component.html:11-75 (#userid, #password,
// #branchcode, #btnSave; the form is [hidden]="!isElectron"). Not seen live.
// Expected 2 is a record by the sheet's own words ("Record any console error ... and whether the page is blank"): the
// console errors and the blank-page state are attached to the report as annotations, not asserted.
// Company: QA Chemist (the sheet's). Test data: none. Not destructive (nothing is typed or submitted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { ConsoleMessage } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { appReady } from '../../lib/auth';

test('Open /datasync in the web app (public route)',
  { tag: ['@TC_UTIL_023', '@p2', '@utilities', '@data-sync'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_023', createsData: false });
  const page = app.page;
  const errors: string[] = [];
  const onConsole = (m: ConsoleMessage) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); };
  const onPageError = (e: Error) => { errors.push(`pageerror: ${e.message.slice(0, 300)}`); };

  try {
    await test.step('1. In the browser open <app URL>/datasync (public route; logged in or not)', async () => {
      await app.useCompany('QA Chemist');
      page.on('console', onConsole);
      page.on('pageerror', onPageError);
      await app.goto('/datasync', { note: '/datasync' });
      await app.sleep(5);
    });

    await test.step('2. Read the page', async () => {
      if (app.failed) return;
      await app.screenshot('TC_UTIL_023');
      // Expected 1: no "Online Data Sync From Server" form: no E-mail, Password, Branch Code or Submit
      await expect(page.getByText('Online Data Sync From Server'), 'the form title is not shown').toBeHidden();
      for (const [sel, what] of [['#userid', 'E-mail'], ['#password', 'Password'], ['#branchcode', 'Branch Code'], ['#btnSave', 'Submit']]) {
        const vis = await page.locator(sel).first().isVisible().catch(() => false);
        expect(vis, `no ${what} box / button is visible`).toBe(false);
      }
    });

    await test.step('3. Open DevTools > Console and look for red errors', async () => {
      const text = ((await page.innerText('body').catch(() => '')) || '').trim();
      test.info().annotations.push({ type: 'console errors (record)', description: errors.length ? errors.join(' || ') : '(none)' });
      test.info().annotations.push({ type: 'page blank (record)', description: text ? `no (${text.slice(0, 120).replace(/\s+/g, ' ')})` : 'yes' });
      await app.note(`/datasync console errors: ${JSON.stringify(errors)}; page text: ${JSON.stringify(text.slice(0, 200))}`);
    });
  } finally {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
    await app.cleanup(async () => {
      await app.goto('/dashboard', { note: 'back to the app' });
      if (!(await appReady(page, 8000))) await app.relogin({ note: 'sign in again' });
      await app.useCompany('QA Chemist');
    });
  }
});
