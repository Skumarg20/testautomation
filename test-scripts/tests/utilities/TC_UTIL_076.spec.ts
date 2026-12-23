// TC_UTIL_076: API returns an empty list (route-mock the response)   (P1; scenario NE-10)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: an EMPTY feed served to the bell (NotificationList answered with Data = []), as the
// sheet's precondition allows ("override NotificationList to return an empty list"). The real feed is loaded again at the end.
// Texts: "No notifications yet" / "You're all caught up! ..." (code homeLayout.component.html:1088-1096, seen live by
// ai-projects on 12-Oct-2026 on a stubbed empty feed). Error toasts are the app's '.notifier__notification' messages.
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", trade:all).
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

test('API returns an empty list (route-mock the response)',
  { tag: ['@TC_UTIL_076', '@p1', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_076', createsData: false });
  const page = app.page;
  const fx: { feed?: Feed } = {};
  // the app's messages since the page load, as recorded by the fixture's toast recorder (lib/js.ts TOAST_JS, window.__mbToasts)
  const toasts = async () => ((await page.evaluate(() => ((window as unknown as { __mbToasts?: { t: string }[] }).__mbToasts || []).map((x) => x.t)).catch(() => [])) as string[]).join(' | ');

  try {
    await test.step('1. Set up the empty feed (see Before you start)', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
      void feedItem;   // no entries in this feed
      fx.feed = await serveFeed(app, []);   // reloads the Dashboard with the empty feed
    });

    await test.step('2. Log in and open the QA company Dashboard', async () => {
      await app.reload({ note: 'Fresh Dashboard load (toasts recorded from here)' });
      await os.home(app);
    });

    await test.step('3. Look at the bell in the header', async () => {
      const label = await bellLabel(app);
      await app.note(`Bell label: '${label}'`);
      expect(label, 'the label reads just "Notification"').toBe('Notification');
      await expect(page.locator(`${BELL} span.badge`).filter({ hasText: /\d/ }), 'no number badge on the bell').toHaveCount(0);
    });

    await test.step('4. Click the bell', async () => {
      await openBell(app);
    });

    await test.step('5. Read the message in the "Notification" tab', async () => {
      await expect(page.locator('.notificationDrop').getByText('No notifications yet').first(), 'heading "No notifications yet"').toBeVisible();
      await expect(page.locator('.notificationDrop').getByText(/You're all caught up!/).first(), 'text "You\'re all caught up! ..."').toBeVisible();
      const said = await toasts();
      await app.note(`Toasts since the load: ${said || '(none)'}`);
      expect(said, 'no error toast').not.toMatch(/error|wrong|fail|exception/i);
    });
  } finally {
    if (fx.feed) await fx.feed.stop();
  }
  await os.home(app);
});
