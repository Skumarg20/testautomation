// TC_UTIL_074: Click one unread notification   (P2; scenario NE-08)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a test feed served to the bell (DevTools override of NotificationList, as the other
// bell cases) with two UNREAD notifications 'QA-feed notice 1' and 'QA-feed notice 2' (type 1, isRead 0, isLink 0).
// The click calls the REAL GET Notification/readNotification?linkid=<test id>; per the code KB the server returns
// Data = null without writing anything (NotificationController.cs:85-105), so nothing is changed.
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", trade:all).
// Expected kept from the sheet (spec): badge drops by 1 and the clicked entry turns read (white, class "read"). Known code
// issue K1: readNotification returns Data = null and the UI reads res.Data.status, so a TypeError may show and the count
// does not drop: if so the two spec checks FAIL (record against K1). They are soft checks, so the "no crash" check runs too.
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

test('Click one unread notification',
  { tag: ['@TC_UTIL_074', '@p2', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_074', createsData: false });
  const page = app.page;
  const A = feedItem(1);
  const B = feedItem(2);
  const fx: { feed?: Feed } = {};
  const errors: string[] = [];
  const reads: { url: string; status: number; body: string }[] = [];
  const onConsole = (m: import('@playwright/test').ConsoleMessage) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); };
  const onPageError = (e: Error) => { errors.push(`page error: ${String(e.message).slice(0, 200)}`); };
  const onResponse = async (r: import('@playwright/test').Response) => {
    if (!/readnotification/i.test(r.url())) return;
    reads.push({ url: r.url(), status: r.status(), body: (await r.text().catch(() => '')).slice(0, 300) });
  };
  let before = 0;

  try {
    await test.step('1. Open Chrome DevTools (F12) > Console and Network', async () => {
      page.on('console', onConsole);
      page.on('pageerror', onPageError);
      page.on('response', onResponse);
    });

    await test.step('2. Log in and open the QA company Dashboard', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      fx.feed = await serveFeed(app, [A, B]);
    });

    await test.step('3. Note the bell badge number', async () => {
      before = await bellCount(app);
      await app.note(`Bell before: '${await bellLabel(app)}'`);
      expect(before, 'the badge counts the unread entries (at least the 2 served)').toBeGreaterThanOrEqual(2);
    });

    await test.step('4. Click the bell, stay on "Notification"', async () => {
      await openBell(app);
      await expect(entry(app, String(A.name)), 'the unread entry is listed').toBeVisible();
    });

    await test.step('5. Click one unread entry', async () => {
      await entry(app, String(A.name)).click();
      await app.sleep(3);
    });

    await test.step('6. Look at the Network call Notification/readNotification and its response', async () => {
      await app.note(`readNotification calls: ${JSON.stringify(reads)}`);
      expect(reads.length, 'the click calls Notification/readNotification').toBeGreaterThan(0);
      expect(reads[0].url, 'the call names the clicked entry').toContain(String(A.linkid));
    });

    await test.step('7. Read the badge number and the colour of the clicked entry', async () => {
      const after = await bellCount(app);
      await app.note(`Bell after: '${await bellLabel(app)}'`);
      expect.soft(after, 'Spec: the badge drops by 1 (K1: may not drop)').toBe(before - 1);
      if (!(await page.locator(TAB1).first().isVisible().catch(() => false))) await openBell(app);
      const cls = ((await entry(app, String(A.name)).getAttribute('class').catch(() => '')) || '').split(/\s+/);
      expect.soft(cls, 'Spec: the clicked entry turns read (class "read", white) (K1: may not change)').toContain('read');
    });

    await test.step('8. Check the Console for errors', async () => {
      await app.note(`Console errors after the click: ${JSON.stringify(errors)}`);
      expect(page.isClosed(), 'no page crash').toBe(false);
      await os.home(app);
      await app.assertText('Net Sale', { note: 'the dashboard stays usable' });
    });
  } finally {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
    page.off('response', onResponse);
    if (fx.feed) await fx.feed.stop();
  }
  await os.home(app);
});
