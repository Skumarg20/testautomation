// TC_UTIL_067: Dashboard header shows the bell   (P1; scenario NE-01)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: backend/knowledge/e2e_scenarios/notifications-export.md ("Navigation, routes and selectors") and
// e2e_specs/notifications-export.md ("Screens", seen live 12-Oct-2026): the bell is '.notificationDrop a[title="Notifications"]'
// with img[src*="bell-icon.svg"], its accessible name is "Notification" or "<n> Notification" (badge span.badge in front).
// Test data: none (the live feed of the login is read as it is; this case needs no feed items).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet says "any QA company", trade:all).
// "No console error" is checked on a fresh load of the Dashboard: console errors and uncaught page errors are collected
// from the reload on.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const BELL = '.notificationDrop a[title="Notifications"]';
const BELL_IMG = '.notificationDrop img[src*="bell-icon.svg"]';

test('Dashboard header shows the bell',
  { tag: ['@TC_UTIL_067', '@p1', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_067', createsData: false });
  const page = app.page;
  const errors: string[] = [];
  const onConsole = (m: import('@playwright/test').ConsoleMessage) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 200)}`); };
  const onPageError = (e: Error) => { errors.push(`page error: ${String(e.message).slice(0, 200)}`); };

  try {
    await test.step('1. Log in and open the QA company', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
    });

    await test.step('2. Wait for the Dashboard to finish loading', async () => {
      page.on('console', onConsole);
      page.on('pageerror', onPageError);
      await app.reload({ note: 'Fresh load of the Dashboard (console watched from here)' });
      await os.home(app);
      await app.sleep(3);
    });

    await test.step('3. Look at the top header bar, right side, for the bell icon', async () => {
      await app.assertVisible(BELL, { note: 'bell link in the .notificationDrop block' });
      await app.assertVisible(BELL_IMG, { note: 'bell image bell-icon.svg' });
      const img = await page.locator(BELL_IMG).first().evaluate((e) => {
        const i = e as HTMLImageElement;
        return { complete: i.complete, w: i.naturalWidth, src: i.src };
      });
      expect(img.complete && img.w > 0, `the bell image is not broken (${img.src}, naturalWidth ${img.w})`).toBe(true);
      const inDrop = await page.locator(BELL_IMG).first().evaluate((e) => !!e.closest('.notificationDrop'));
      expect(inDrop, 'the bell image is inside the .notificationDrop block').toBe(true);
    });

    await test.step('4. Hover the bell icon and read its tooltip', async () => {
      await app.hover(BELL, { note: 'Hover the bell' });
      const title = await page.locator(BELL).first().getAttribute('title');
      expect(title, 'tooltip (title) of the bell link').toBe('Notifications');
    });

    await test.step('5. Read the text label beside the bell', async () => {
      const label = ((await page.locator(BELL).first().innerText()) || '').replace(/\s+/g, ' ').trim();
      await app.note(`Bell label: '${label}'`);
      expect(label, 'label reads "Notification" (a number in front only when there are unread items)').toMatch(/^(\d+\s*)?Notification$/);
      const badge = page.locator(`${BELL} span.badge`).first();
      if (await badge.isVisible().catch(() => false)) {
        const n = ((await badge.innerText()) || '').trim();
        expect(n, 'a shown badge holds a positive unread count').toMatch(/^[1-9]\d*$/);
      }
      expect(errors, 'no console error and no page error on the Dashboard load').toEqual([]);
    });
  } finally {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
  }
});
