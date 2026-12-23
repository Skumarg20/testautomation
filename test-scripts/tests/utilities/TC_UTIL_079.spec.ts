// TC_UTIL_079: Description containing HTML (route-mock with <img onerror>)   (P2; scenario NE-13, security)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a test feed served to the bell (the sheet's DevTools override, never the admin
// Create Notification screen) with one notification 'QA-feed notice 1' whose description is
//   QA markup notice <img src="x" onerror="window.qaInjected=true;alert('qa-xss')">
// Nothing is saved; the real feed is loaded again at the end. Native dialogs (alert/confirm) are counted from step 2 on.
// Expected kept from the sheet: no script runs (window.qaInjected undefined, no alert/popup). ai-projects D6 saw the
// handler RUN live (bypassSecurityTrustHtml before sanitize): if so this test FAILS, and that is the XSS defect to raise.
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

test('Description containing HTML (route-mock with <img onerror>)',
  { tag: ['@TC_UTIL_079', '@p2', '@utilities', '@notifications', '@security'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_079', createsData: false });
  const page = app.page;
  const HTML = feedItem(1, { description: 'QA markup notice <img src="x" onerror="window.qaInjected=true;alert(\'qa-xss\')">' });
  const fx: { feed?: Feed } = {};
  const dialogs: string[] = [];
  const onDialog = (d: import('@playwright/test').Dialog) => { dialogs.push(`${d.type()}: ${d.message()}`); };

  try {
    await test.step('1. Set the override with the HTML description', async () => {
      await app.useCompany(os.COMPANY);
      await os.home(app);
    });

    await test.step('2. Open DevTools (F12) > Console', async () => {
      page.on('dialog', onDialog);
    });

    await test.step('3. Log in and open the QA company Dashboard', async () => {
      fx.feed = await serveFeed(app, [HTML]);
    });

    await test.step('4. Click the bell and look at the entry with the HTML', async () => {
      await openBell(app);
      await expect(entry(app, String(HTML.name)), 'the entry with the HTML is listed').toBeVisible();
      await app.sleep(2);   // time for a broken image's onerror to fire
      const handlers = await entry(app, String(HTML.name)).evaluate((e) => e.querySelectorAll('[onerror], [onload], script').length);
      const text = ((await entry(app, String(HTML.name)).innerText()) || '').replace(/\s+/g, ' ');
      await app.note(`Entry text: ${text}; elements with handlers inside: ${handlers}`);
      expect(text, 'the entry shows its plain text').toContain('QA markup notice');
      expect(handlers, 'the entry holds no element with an event handler or script (plain text or a broken image only)').toBe(0);
    });

    await test.step('5. In Console type window.qaInjected and press Enter', async () => {
      const injected = await page.evaluate(() => (window as unknown as { qaInjected?: unknown }).qaInjected);
      expect(injected, 'window.qaInjected is undefined: no script ran').toBeUndefined();
    });

    await test.step('6. Check that no alert or popup appeared', async () => {
      expect(dialogs, 'no alert / popup appeared').toEqual([]);
    });
  } finally {
    page.off('dialog', onDialog);
    await page.evaluate(() => { delete (window as unknown as { qaInjected?: unknown }).qaInjected; }).catch(() => undefined);
    if (fx.feed) await fx.feed.stop();
  }
  await os.home(app);
});
