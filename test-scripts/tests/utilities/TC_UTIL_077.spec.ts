// TC_UTIL_077: Announcements tab   (P2; scenario NE-11)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: the three feeds the sheet needs, served to the bell one after the other (sheet
// precondition: DevTools override of NotificationList):
//   A) 2 unread announcements 'QA-feed announcement 11/12' (type 2) + 1 notification 'QA-feed notice 1' (type 1);
//   B) 5 announcements (more than 4) + the same notification;
//   C) no announcement, only the notification.
// Texts: "View All Announcements" (only above 4) and "No announcement!" (code homeLayout.component.html:1183-1187, :1251).
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", trade:all). The real feed is loaded again at the end.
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

const ann = (n: number) => feedItem(n, { type: 2, name: `QA-feed announcement ${n}`, description: `QA test announcement ${n} text` });
const visible = (app: App, text: string) => entry(app, text).isVisible().catch(() => false);
const VIEW_ALL = (app: App) => app.page.locator('.notificationDrop').getByText('View All Announcements').first();

async function openAnnouncements(app: App): Promise<void> {
  await openBell(app);
  await app.click(TAB2, { note: '"Announcement" tab' });
  await app.sleep(1.5);
}

test('Announcements tab',
  { tag: ['@TC_UTIL_077', '@p2', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_077', createsData: false });
  const page = app.page;
  const NOTE = feedItem(1);
  const TWO = [ann(11), ann(12)];
  const FIVE = [ann(21), ann(22), ann(23), ann(24), ann(25)];
  const fx: { feed?: Feed } = {};

  try {
    await test.step('1. Log in and open the QA company Dashboard', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      fx.feed = await serveFeed(app, [NOTE, ...TWO]);   // feed A: 2 announcements + 1 notification
    });

    await test.step('2. Click the bell', async () => {
      await openBell(app);
      for (const a of TWO) expect(await visible(app, String(a.name)), `${a.name} is not listed under Notification`).toBe(false);
      expect(await visible(app, String(NOTE.name)), 'the notification is listed under Notification').toBe(true);
    });

    await test.step('3. Click the "Announcement" tab', async () => {
      await app.click(TAB2, { note: '"Announcement" tab' });
      await app.sleep(1.5);
    });

    await test.step('4. Read the entries and check they are announcements, not notifications', async () => {
      for (const a of TWO) expect(await visible(app, String(a.name)), `${a.name} is listed under Announcement`).toBe(true);
      expect(await visible(app, String(NOTE.name)), 'the notification (type 1) is not listed under Announcement').toBe(false);
      const badge = ((await page.locator(`${TAB2} .badge`).first().innerText().catch(() => '')) || '').trim();
      expect(badge, 'the blue Announcement badge shows the unread announcement count (2)').toBe('2');
      expect(await VIEW_ALL(app).isVisible().catch(() => false), '"View All Announcements" is not shown for 2 (1-4) announcements').toBe(false);
    });

    await test.step('5. With more than 4 announcements in the feed: look under the list for "View All Announcements"', async () => {
      await fx.feed!.load([NOTE, ...FIVE]);   // feed B
      await openAnnouncements(app);
      await expect(VIEW_ALL(app), '"View All Announcements" shows with more than 4 announcements').toBeVisible();
      const badge = ((await page.locator(`${TAB2} .badge`).first().innerText().catch(() => '')) || '').trim();
      expect(badge, 'the Announcement badge shows the 5 unread announcements').toBe('5');
    });

    await test.step('6. With no announcements: open the Announcement tab and read the message', async () => {
      await fx.feed!.load([NOTE]);   // feed C
      await openAnnouncements(app);
      await expect(page.locator('.notificationDrop').getByText(/No announcement!/).first(), 'the tab says "No announcement!"').toBeVisible();
    });
  } finally {
    if (fx.feed) await fx.feed.stop();
  }
  await os.home(app);
});
