// TC_UTIL_071: Unread vs read styling   (P2; scenario NE-05)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a test feed served to the bell (sheet precondition: DevTools override of
// NotificationList) with one unread entry 'QA-feed notice 1' (isRead 0) and one read entry 'QA-feed notice 2' (isRead 1),
// both type 1 (notification). Nothing is saved; the real feed is loaded again at the end.
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", trade:all).
// The background of an entry is the first non-transparent background from the link up to the dropdown.
// QUESTION: the sheet allows "coloured background / dot" for unread; the script checks the background colour differs from
// the read entry's (step 4 compares them). If the unread marker is only a dot on a white background, this check fails.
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

/** First non-transparent background colour from the element up to the dropdown. */
async function background(app: App, text: string): Promise<string> {
  return entry(app, text).evaluate((e) => {
    for (let n: Element | null = e; n && !n.classList.contains('notificationDrop'); n = n.parentElement) {
      const c = getComputedStyle(n).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(c)) return c;
    }
    return 'rgb(255, 255, 255)';
  });
}
const WHITE = /^rgba?\(\s*255,\s*255,\s*255(,\s*1(\.0+)?)?\s*\)$/;

test('Unread vs read styling',
  { tag: ['@TC_UTIL_071', '@p2', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_071', createsData: false });
  const UNREAD = feedItem(1, { isRead: 0, description: 'QA unread entry text' });
  const READ = feedItem(2, { isRead: 1, description: 'QA read entry text' });
  const fx: { feed?: Feed } = {};

  try {
    await test.step('1. Log in and open the QA company Dashboard', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      fx.feed = await serveFeed(app, [UNREAD, READ]);
    });

    await test.step('2. Click the bell icon and stay on the "Notification" tab', async () => {
      await openBell(app);
    });

    await test.step('3. Find the unread entry and the read entry', async () => {
      await expect(entry(app, String(UNREAD.name)), 'the unread entry is listed').toBeVisible();
      await expect(entry(app, String(READ.name)), 'the read entry is listed').toBeVisible();
    });

    await test.step('4. Compare their background colour', async () => {
      const readBg = await background(app, String(READ.name));
      const unreadBg = await background(app, String(UNREAD.name));
      await app.note(`Background: read ${readBg}, unread ${unreadBg}`);
      expect(readBg, 'the read entry has a white background').toMatch(WHITE);
      expect(unreadBg, 'the unread entry has a coloured background (not the read entry\'s white)').not.toBe(readBg);
    });

    await test.step('5. Optional: right-click each entry > Inspect and read the class of the <a> element', async () => {
      const readCls = (await entry(app, String(READ.name)).getAttribute('class')) || '';
      const unreadCls = (await entry(app, String(UNREAD.name)).getAttribute('class')) || '';
      await app.note(`Classes: read '${readCls}', unread '${unreadCls}'`);
      expect(readCls.split(/\s+/), 'the read entry carries class "read"').toContain('read');
      expect(unreadCls.split(/\s+/), 'the unread entry does NOT carry class "read"').not.toContain('read');
      for (const it of [UNREAD, READ]) {
        const txt = ((await entry(app, String(it.name)).innerText()) || '').replace(/\s+/g, ' ');
        expect(txt, `entry ${it.name} shows its title`).toContain(String(it.name));
        expect(txt, `entry ${it.name} shows its text`).toContain(String(it.description));
        expect(txt, `entry ${it.name} shows its date dd-MM-yyyy`).toContain(String(it.lastupdatedon));
      }
    });
  } finally {
    if (fx.feed) await fx.feed.stop();
  }
  await os.home(app);
});
