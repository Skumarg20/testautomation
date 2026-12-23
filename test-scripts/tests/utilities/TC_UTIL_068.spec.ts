// TC_UTIL_068: Click the bell   (P1; scenario NE-02)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: backend/knowledge/e2e_scenarios/notifications-export.md and e2e_specs/notifications-export.md (seen live
// 12-Oct-2026): bell '.notificationDrop a[title="Notifications"]', tabs #tbNType1 "Notification <n>" and #tbNType2
// "Announcement <n>" (labels singular), each with a span.badge; tabs come from StaticData/NotificationTypeData with type 3
// (Dashboard Notification) filtered out.
// Test data: none (the live feed of the login; a badge of 0 is allowed by the sheet).
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", trade:all).
// "Click outside" is a click on a plain, non-clickable spot of the page found by the script (no link, button or input
// under it, outside the bell block), so the click itself cannot open anything.
// QUESTION: the sheet's "red badge" / "blue badge" is checked as the badge's computed background colour (red: R is the
// largest channel; blue: B is the largest channel); the badge classes are not recorded.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const BELL = '.notificationDrop a[title="Notifications"]';
const TAB1 = '#tbNType1';
const TAB2 = '#tbNType2';

/** 'rgb(220, 53, 69)' -> [220, 53, 69] */
const rgb = (s: string) => (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);

test('Click the bell',
  { tag: ['@TC_UTIL_068', '@p1', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_068', createsData: false });
  const page = app.page;

  await test.step('1. Log in and open the QA company Dashboard', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
  });

  await test.step('2. Click the bell icon ("Notification") in the header', async () => {
    await app.click(BELL, { note: 'Bell (Notification)' });
    await app.sleep(1.5);
  });

  await test.step('3. Look at the dropdown that opens', async () => {
    await app.assertVisible(TAB1, { note: 'the dropdown is open' });
    const bell = await page.locator(BELL).first().boundingBox();
    const tab = await page.locator(TAB1).first().boundingBox();
    expect(bell && tab, 'bell and dropdown are drawn').toBeTruthy();
    expect(tab!.y, 'the dropdown opens under the bell').toBeGreaterThan(bell!.y);
  });

  await test.step('4. Read the tab names and the number badge on each tab', async () => {
    const tabs = await page.locator('.notificationDrop [id^="tbNType"]').evaluateAll((es) =>
      es.filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ({ id: e.id, text: ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim() })));
    await app.note(`Bell tabs: ${JSON.stringify(tabs)}`);
    expect(tabs.map((t) => t.id).sort(), 'exactly two tabs: tbNType1 and tbNType2').toEqual(['tbNType1', 'tbNType2']);
    expect(tabs.find((t) => t.id === 'tbNType1')!.text, 'tab 1 is "Notification" with its count').toMatch(/^Notification\s*\d+$/);
    expect(tabs.find((t) => t.id === 'tbNType2')!.text, 'tab 2 is "Announcement" with its count').toMatch(/^Announcement\s*\d+$/);
    const dropText = ((await page.locator('.notificationDrop').first().innerText()) || '');
    expect(dropText, 'type 3 (Dashboard Notification) is not a tab').not.toMatch(/Dashboard Notification/i);
    for (const [sel, colour] of [[TAB1, 'red'], [TAB2, 'blue']] as const) {
      const badge = page.locator(`${sel} .badge`).first();
      await expect(badge, `${sel} shows a badge`).toBeVisible();
      expect(((await badge.innerText()) || '').trim(), `${sel} badge is its unread count (0 allowed)`).toMatch(/^\d+$/);
      const [r, g, b] = rgb(await badge.evaluate((e) => getComputedStyle(e).backgroundColor));
      await app.note(`${sel} badge colour rgb(${r}, ${g}, ${b})`);
      if (colour === 'red') expect(r > g && r > b, `${sel} badge is red`).toBe(true);
      else expect(b > r && b >= g, `${sel} badge is blue`).toBe(true);
    }
  });

  await test.step('5. Click outside the dropdown (or press Esc) to close it', async () => {
    const spot = await page.evaluate(() => {
      const w = window.innerWidth; const h = window.innerHeight;
      for (let y = Math.round(h * 0.5); y < h - 10; y += 40) {
        for (let x = Math.round(w * 0.35); x < w - 20; x += 60) {
          const e = document.elementFromPoint(x, y);
          if (!e || e.closest('.notificationDrop, a, button, input, select, textarea, [role=button], [onclick], canvas, svg, ngb-modal-window')) continue;
          return { x, y };
        }
      }
      return null;
    });
    expect(spot, 'a plain spot outside the dropdown was found to click').toBeTruthy();
    await page.mouse.click(spot!.x, spot!.y);
    await app.sleep(1.5);
    await app.assertNotVisible(TAB1, { note: 'the dropdown closed after the click outside' });
  });

  await os.home(app);
});
