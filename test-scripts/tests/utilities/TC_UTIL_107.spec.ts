// TC_UTIL_107: Logged-in non-admin opens /admin/support/create-notification   (P2; scenario NE-41)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: backend/knowledge/e2e_specs/notifications-export.md (live 2026-10-12: the route opens for a tenant user with h1 "Create
//   Notification", Name, Type, Month, From/To Date, Description; Save = Notification/InsertNotification, global).
// Company: QA Billing General (sheet). The run's login is the normal tenant (company) user, not a Marg support login.
// Safety: nothing is typed and nothing is pressed on the form; every Notification/InsertNotification request is ABORTED and
//   recorded, and the test fails if one was tried. The bell feed (notification/NotificationList) is read before and after.
// Known defect D4 / K10 (sheet): the form opens for a tenant user - the sheet says mark the case FAILED: the refusal is asserted,
//   so the test fails while D4 is open.
// Not destructive (read only). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

const COMPANY = 'QA Billing General';
const FEED = /notification\/NotificationList\?isForDashboard=true/i;
const DENIED = /Access denied|Not authori[sz]ed|No permission|not authori[sz]ed/i;

/** The dashboard's bell feed (Data of notification/NotificationList), as JSON text. */
async function feed(app: App): Promise<string> {
  const res = app.page.waitForResponse((r) => FEED.test(r.url()), { timeout: 60000 });
  await app.goto('/dashboard');
  const body = await (await res).text();
  try { return JSON.stringify((JSON.parse(body) as { Data?: unknown }).Data ?? null); } catch { return body; }
}

test('Logged-in non-admin opens /admin/support/create-notification',
  { tag: ['@TC_UTIL_107', '@p2', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_107', createsData: false });
  const page = app.page;
  const tried: string[] = [];
  const block = async (route: Route) => { tried.push(`${route.request().method()} ${route.request().url()}`); await route.abort(); };
  await page.context().route(/Notification\/InsertNotification/i, block);
  // a service worker's fetch can pass a route: every such request is also recorded from the context's request events
  const seen = (r: import('@playwright/test').Request) => { if (/Notification\/InsertNotification/i.test(r.url())) tried.push(`seen ${r.method()} ${r.url()}`); };
  page.context().on('request', seen);
  let feedBefore = '';
  let url = '';
  let denial = false;
  try {
    await test.step('1. Log in as the normal tenant user and open QA Billing General; wait for the Dashboard', async () => {
      await app.useCompany(COMPANY);
      feedBefore = await feed(app);
    });
    await test.step('2. In the browser address bar, keep the same host and replace the path with /admin/support/create-notification, then press Enter', async () => {
      await page.goto(new URL('/admin/support/create-notification', page.url()).toString(), { waitUntil: 'domcontentloaded' });
    });
    await test.step('3. Wait up to 15 seconds for the page to settle', async () => {
      for (let i = 0; i < 30; i++) {
        if (!page.url().includes('/admin/support/create-notification') || DENIED.test(await page.locator('body').innerText().catch(() => ''))) break;
        await page.waitForTimeout(500);
      }
      await app.screenshot('TC_UTIL_107_page');
    });
    await test.step('4. Look at the address bar: note whether it still shows /admin/support/create-notification or was redirected (e.g. to /dashboard or the login page)', async () => {
      url = page.url();
      await app.note(`address bar: ${url}`);
    });
    await test.step('5. Look at the page body: note whether an access message is shown ("Access denied", "Not authorized", "No permission") or the Create Notification form (fields Name, Type incl. "Dashboard Notification", Month, dates, Description) is shown', async () => {
      denial = DENIED.test(await page.locator('body').innerText().catch(() => ''));
      const formShown = await page.getByRole('heading', { name: /Create Notification/i }).first().isVisible().catch(() => false);
      await app.note(`denial message: ${denial}; Create Notification form shown: ${formShown}`);
      expect(!url.includes('/admin/support/create-notification') || denial,
        'the tenant user is refused: redirected away or shown a denial message').toBe(true);
      expect(formShown, 'the Create Notification form is NOT usable by a tenant user (known defect D4 if shown)').toBe(false);
    });
    await test.step('6. Do NOT type in any field and do NOT press Save / F10', async () => {
      expect(tried, 'no Save was sent').toEqual([]);
    });
    await test.step('7. Press the browser Back button to leave the page and return to the Dashboard', async () => {
      await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => undefined);
      await app.sleep(3);
      const after = await feed(app);
      expect(after, 'nothing is saved: the bell feed (Notification / Announcement) is the same as before').toBe(feedBefore);
      expect(tried, 'no Notification/InsertNotification request').toEqual([]);
    });
  } finally {
    page.context().off('request', seen);
    await page.context().unroute(/Notification\/InsertNotification/i, block);
  }
});
