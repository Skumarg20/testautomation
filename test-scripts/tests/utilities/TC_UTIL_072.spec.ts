// TC_UTIL_072: A notification text longer than 150 characters   (P2; scenario NE-06)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a test feed served to the bell (sheet precondition: DevTools override of
// NotificationList) with one notification 'QA-feed notice 1' whose description is 200 characters long and ends with the
// marker 'QA-TAIL-END' (characters 189-200), so a cut at 150 characters cannot show it.
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", trade:all).
// Expected kept from the sheet (spec): cut at 150 characters, ending with "....". The sheet's own note says the code renders
// the full description (no cut found; ai-projects D3 saw the full 200 characters live): if so this test FAILS, and that
// is the spec-vs-code gap the sheet asks to raise.
// QUESTION: the YAML writes the ending as "…." (ellipsis + dot), the sheet steps as "....": both are accepted.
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

test('A notification text longer than 150 characters',
  { tag: ['@TC_UTIL_072', '@p2', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_072', createsData: false });
  const head = 'QA long notice: ';
  const tail = ' QA-TAIL-END';
  const desc = head + 'abcdefghij'.repeat(30).slice(0, 200 - head.length - tail.length) + tail;
  expect(desc.length, 'the test description is 200 characters').toBe(200);
  const LONG = feedItem(1, { description: desc });
  const fx: { feed?: Feed } = {};
  let shown = '';

  try {
    await test.step('1. Log in and open the QA company Dashboard', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      fx.feed = await serveFeed(app, [LONG]);
    });

    await test.step('2. Click the bell icon and stay on the "Notification" tab', async () => {
      await openBell(app);
    });

    await test.step('3. Find the long notification', async () => {
      await expect(entry(app, String(LONG.name)), 'the long notification is listed').toBeVisible();
    });

    await test.step('4. Count the characters of the text shown (copy it into a text editor if needed)', async () => {
      const all = ((await entry(app, String(LONG.name)).innerText()) || '').replace(/\s+/g, ' ').trim();
      const at = all.indexOf(head.trim());
      expect(at, 'the description is shown in the entry').toBeGreaterThanOrEqual(0);
      shown = all.slice(at).replace(String(LONG.lastupdatedon), '').trim();
      await app.note(`Text shown (${shown.length} characters): ${shown}`);
      expect(shown.startsWith(desc.slice(0, 150).trim()), 'the first 150 characters of the text are shown').toBe(true);
      expect(shown, 'the full text is not shown in the dropdown').not.toContain('QA-TAIL-END');
    });

    await test.step('5. Look at the end of the text for "...."', async () => {
      const cut = shown.replace(/(\.{4}|…\.?)\s*$/, '');
      expect(shown, 'the text ends with "...."').toMatch(/(\.{4}|…\.?)\s*$/);
      expect(cut.length, 'the text is cut at 150 characters').toBeLessThanOrEqual(150);
    });
  } finally {
    if (fx.feed) await fx.feed.stop();
  }
  await os.home(app);
});
