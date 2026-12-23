// TC_UTIL_075: Item with isLink == 1   (P2; scenario NE-09)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a test feed served to the bell (sheet precondition: DevTools override of
// NotificationList) with one notification 'QA-feed notice 1' with isLink 1 and descURL = the Care portal page
// https://care.margcompusoft.com/marg-book (the only Care portal address recorded in backend/knowledge).
// Expected URL (code KB homelayout.loadNotifications): descURL + '?M=' + <year of lastupdatedon><month, 2 digits> + '&t=#MBM';
// the test entry is dated today with this month, so yyyymm = this year and month.
// QUESTION: which Care portal page a real link notification points to is not known; the page above stands for it.
// "No 404" is read from the new tab's navigation entry (responseStatus) and its text.
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", trade:all). The new tab is closed at the end.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local helpers: the header bell (chunk utilities_03, 16-Dec-2026, NOT run)
// Selectors: backend/knowledge/e2e_scenarios/notifications-export.md ("Navigation, routes and selectors") and
// e2e_specs/notifications-export.md ("Screens", seen live 12-Oct-2026): bell '.notificationDrop a[title="Notifications"]'
// (name "Notification" / "<n> Notification"), tabs #tbNType1 / #tbNType2, entries are links inside .notificationDrop
// (read ones carry class 'read'). Feed: GET notification/NotificationList?isForDashboard=true -> {"Data":[...],"status":{"status":"1"}}.
// Entry fields: the dbo.Notification columns (code KB: guid, linkid, name, description, type, month, fromDate, toDate, isLink,
// descURL, status, isDelete, lastupdatedon) + isRead; lastupdatedon is 'dd-MM-yyyy' (homelayout.loadNotifications parses it).
// The live feed is Marg-wide and cannot be seeded: the test serves its own feed (the sheet's DevTools override), as the
// test owner decided for the ai-projects suite (N1, 12-Oct-2026). Nothing is written anywhere.
const BELL = '.notificationDrop a[title="Notifications"]';
const TAB1 = '#tbNType1';
const TAB2 = '#tbNType2';
const FEED = (u: URL) => /\/notification\/notificationlist/i.test(u.pathname);

type FeedItem = Record<string, string | number>;

/** One feed entry n (type 1 = notification, 2 = announcement; isRead 0 = unread). */
function feedItem(n: number, o: FeedItem = {}): FeedItem {
  const d = today();
  return {
    id: n, guid: `qa-feed-${n}`, linkid: 990000 + n, version: '', name: `QA-feed notice ${n}`,
    description: `QA test notice ${n} text`, type: 1, month: d.getMonth() + 1, fromDate: dmy(d), toDate: dmy(d),
    isLink: 0, descURL: '', status: 1, isDelete: 0, isource: 0, isRead: 0, lastupdatedon: dmy(d), ...o,
  };
}

/**
 * Serve the bell's feed from the test (route on the page), then reload the Dashboard so the bell loads it. A service
 * worker answers the app's calls before page.route sees them (ai-projects notifications-export N5), so it is unregistered
 * before each load, and the load must have been answered by the test (else the test fails: the feed was not served).
 * `load(next)` serves another feed and reloads; `stop()` removes the route and reloads the real feed.
 */
async function serveFeed(app: App, items: FeedItem[]) {
  const feed = { items, hits: 0 };
  const handler = async (route: Route) => {
    feed.hits += 1;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Data: feed.items, status: { status: '1' } }) });
  };
  await app.page.route(FEED, handler);
  const load = async (next?: FeedItem[]) => {
    if (next) feed.items = next;
    await app.page.evaluate(async () => {
      const sw = navigator.serviceWorker;
      if (sw) for (const r of await sw.getRegistrations()) await r.unregister();
    }).catch(() => undefined);
    const before = feed.hits;
    await app.reload({ note: 'Reload the Dashboard: the bell loads the test feed' });
    await os.home(app);
    for (let t = 0; t < 20 && feed.hits === before; t++) await app.page.waitForTimeout(500);
    expect(feed.hits, 'the bell loaded the feed served by the test (NotificationList answered by the test route)').toBeGreaterThan(before);
  };
  await load();
  const stop = async () => {
    await app.page.unroute(FEED, handler).catch(() => undefined);
    await app.page.reload({ waitUntil: 'domcontentloaded' }).catch(() => undefined);
  };
  return { feed, load, stop };
}

type Feed = Awaited<ReturnType<typeof serveFeed>>;

/** Click the bell; the dropdown (Notification tab) is open. */
async function openBell(app: App): Promise<void> {
  await app.click(BELL, { note: 'Bell (Notification) in the header' });
  await app.sleep(1.5);
  await app.assertVisible(TAB1, { note: 'the bell dropdown is open' });
}

/** The bell's label, e.g. 'Notification' or '3 Notification'. */
async function bellLabel(app: App): Promise<string> {
  return ((await app.page.locator(BELL).first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
}

/** The number in front of the bell's label (0 when there is none). */
async function bellCount(app: App): Promise<number> {
  const m = (await bellLabel(app)).match(/^(\d+)\s*Notification$/);
  return m ? Number(m[1]) : 0;
}

/** The dropdown entry (link) whose text holds `text`. */
const entry = (app: App, text: string) => app.page.locator('.notificationDrop a:not([id^="tbNType"])').filter({ hasText: text }).first();

test('Item with isLink == 1',
  { tag: ['@TC_UTIL_075', '@p2', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_075', createsData: false });
  const page = app.page;
  const URL_ = 'https://care.margcompusoft.com/marg-book';
  const d = today();
  const yyyymm = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
  const LINK = feedItem(1, { isLink: 1, descURL: URL_, description: 'QA link notice text' });
  const fx: { feed?: Feed; tab?: import('@playwright/test').Page } = {};

  try {
    await test.step('1. Log in and open the QA company Dashboard', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      fx.feed = await serveFeed(app, [LINK]);
    });

    await test.step('2. Click the bell, stay on "Notification"', async () => {
      await openBell(app);
    });

    await test.step('3. Click the entry that has a link (isLink 1)', async () => {
      await expect(entry(app, String(LINK.name)), 'the link entry is listed').toBeVisible();
      const [tab] = await Promise.all([
        page.context().waitForEvent('page', { timeout: 30000 }),
        entry(app, String(LINK.name)).click(),
      ]);
      fx.tab = tab;
    });

    await test.step('4. Switch to the new browser tab that opens', async () => {
      expect(fx.tab, 'a NEW tab opens (target _blank)').toBeTruthy();
      await fx.tab!.waitForLoadState('domcontentloaded', { timeout: 60000 });
      expect(page.url(), 'the MargBooks tab stays on the Dashboard').toMatch(/\/dashboard/i);
    });

    await test.step('5. Read the address bar', async () => {
      const url = fx.tab!.url();
      await app.note(`New tab: ${url}`);
      expect(url, 'address = descURL?M=<yyyymm>&t=#MBM').toBe(`${URL_}?M=${yyyymm}&t=#MBM`);
      const status = await fx.tab!.evaluate(() => {
        const n = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming & { responseStatus?: number };
        return n && typeof n.responseStatus === 'number' ? n.responseStatus : 0;
      });
      const text = ((await fx.tab!.locator('body').innerText().catch(() => '')) || '').slice(0, 2000);
      await app.note(`Care portal page: status ${status}, text starts: ${text.slice(0, 150).replace(/\s+/g, ' ')}`);
      expect(status === 0 || status < 400, `the Care portal page loads (HTTP ${status})`).toBe(true);
      expect(text, 'the Care portal page is not a 404 page').not.toMatch(/\b404\b|page not found/i);
    });
  } finally {
    if (fx.tab) await fx.tab.close().catch(() => undefined);
    if (fx.feed) await fx.feed.stop();
  }
  await os.home(app);
});
