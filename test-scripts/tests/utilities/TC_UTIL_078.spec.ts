// TC_UTIL_078: Desktop notification toggle, then Cancel on the confirmation   (P2; scenario NE-12)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a one-entry test feed served to the bell ('QA-feed notice 1'): the toggle is shown
// only when the list is not empty (ai-projects e2e_specs/notifications-export.md, seen live 12-Oct-2026).
// Code (KB homelayout.notify): the icon svg#btnEnableNotification / svg#btnDisableNotification opens the app's confirmation
// ("Are you sure you want to enable notification?" / "...disable notification?"); Yes writes the user's WebNotification
// profile setting. The script answers No (#btnNo) and NEVER Yes.
// SAFETY: while the test runs every non-GET request whose address says Profiler / WebNotification is refused (aborted) and
// counted, so even a wrong click cannot change the shared user's setting; the count must stay 0 (the sheet's "no profile
// save is sent").
// QUESTION (ai-projects N4): live, a real click on the icon landed on its <path> and did nothing (notify() checks
// e.target.id); the sheet says "click the toggle icon", so a real click is made. If no confirmation comes, the test
// fails here and N4 is the reason.
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", trade:all).
// Destructive: no (Cancel only).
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

const TOGGLE = '.notificationDrop #btnEnableNotification:visible, .notificationDrop #btnDisableNotification:visible';
const PROFILE_SAVE = (u: URL) => /profiler|webnotification/i.test(u.pathname);

/** "Desktop Notification Enable" or "... Disable" as shown in the dropdown ('' when not shown). */
async function toggleLabel(app: App): Promise<string> {
  const t = ((await app.page.locator('.notificationDrop').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
  const m = t.match(/Desktop Notification (Enable|Disable)/i);
  return m ? m[0] : '';
}

test('Desktop notification toggle, then Cancel on the confirmation',
  { tag: ['@TC_UTIL_078', '@p2', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_078', createsData: false });
  const page = app.page;
  const fx: { feed?: Feed } = {};
  const saves: string[] = [];
  const guard = async (route: Route) => {
    if (route.request().method() === 'GET') return route.fallback();
    saves.push(`${route.request().method()} ${route.request().url()}`);
    console.log(`  [blocked] ${route.request().method()} ${route.request().url()} (TC_UTIL_078 never saves the profile)`);
    return route.abort();
  };
  let label = '';

  try {
    await test.step('1. Log in and open the QA company Dashboard', async () => {
      await page.route(PROFILE_SAVE, guard);
      await app.useCompany(os.COMPANY);
      await os.home(app);
      // a service worker would send the app's calls past page.route (ai-projects N5): unregister it and reload first
      await page.evaluate(async () => {
        const sw = navigator.serviceWorker;
        if (sw) for (const r of await sw.getRegistrations()) await r.unregister();
      }).catch(() => undefined);
      await app.reload({ note: 'Reload: the page is no longer served by the service worker' });
      await os.home(app);
      fx.feed = await serveFeed(app, [feedItem(1)]);
    });

    await test.step('2. Click the bell', async () => {
      await openBell(app);
    });

    await test.step('3. Read the label "Desktop Notification Enable" or "Desktop Notification Disable" in the dropdown and note which it is', async () => {
      label = await toggleLabel(app);
      await app.note(`Toggle label: '${label}'`);
      expect(label, 'the dropdown shows "Desktop Notification Enable" or "...Disable"').toMatch(/^Desktop Notification (Enable|Disable)$/i);
    });

    await test.step('4. Click the toggle icon next to it', async () => {
      await app.click(TOGGLE, { note: 'Desktop notification toggle icon' });
      await app.sleep(1.5);
    });

    await test.step('5. Read the confirmation message', async () => {
      await app.waitText('Are you sure you want to', { note: 'the confirmation opens' });
      const q = ((await page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
      await app.note(`Confirmation: ${q}`);
      expect(q, 'confirmation "Are you sure you want to enable notification?" (or "...disable notification?")').toMatch(/Are you sure you want to (enable|disable) notification\?/i);
    });

    await test.step('6. Click Cancel / No', async () => {
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="No" or normalize-space()="Cancel"]', { insideModal: true, note: 'No / Cancel (never Yes)' });
      await app.sleep(2);
      await app.assertNoText('Are you sure you want to', { note: 'the confirmation is closed' });
    });

    await test.step('7. Read the label again, then reload (F5) and check once more', async () => {
      if (!(await page.locator(TAB1).first().isVisible().catch(() => false))) await openBell(app);
      expect(await toggleLabel(app), 'after Cancel the label is unchanged').toBe(label);
      expect(saves, 'no profile save (WebNotification) was sent').toEqual([]);
      await fx.feed!.load();   // F5: reload the Dashboard (same test feed)
      await openBell(app);
      expect(await toggleLabel(app), 'after reload the setting is still the same').toBe(label);
      expect(saves, 'still no profile save after the reload').toEqual([]);
    });
  } finally {
    await page.unroute(PROFILE_SAVE, guard).catch(() => undefined);
    if (fx.feed) await fx.feed.stop();
  }
  await os.home(app);
});
