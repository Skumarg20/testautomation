// TC_MSTR_126: Route master disabled in settings: menu hides Route   (P2)
// Source: test-cases/library/masters.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Changes the company-wide Control Room setting "Route Master" (setting 54) of the QA company: No, then Yes;
// the fixture puts it back to its original value after the test (pass or fail). Not a one-way setting.
// Steps 1-5 (Settings icon > Control Room > Configure > search Route > Route Master = No > Esc, Save Changes Yes) are one
// action in code: app.setSetting (lib/controlRoom.ts). The menu is read through the side-menu search (as TC_GRBI_295).
// Data note (spec N1, seen live): /route opens the Route List even with Route Master = No.
// Destructive: a settings change only (put back), in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

const CO = 'QA Garment';   // the sheet's company (QA company; "any QA company works")

/** The list's own Search box (#SearchBox / "Search here.."), never the menu or Control Room search. */
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)]';

async function dashboard(app: App): Promise<void> {
  await app.press('Alt+h', { note: 'Dashboard (Alt+H)' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** Side-menu search (as the passed specs TC_GRBI_295 / TC_CACC_031): hover the menu, type `word`, click the entry `path`. */
async function menu(app: App, word: string, path: string, marker: string): Promise<void> {
  await dashboard(app);
  await app.hover('#lft-dropdown', { note: 'Mouse over the side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', word, { insideModal: true, note: `Menu search: ${word}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: `Open ${path}` });
  await app.waitText(marker);
  await app.sleep(2);
}

/** Does the side-menu search offer the entry `path` for `word`? (the search stays open) */
async function menuHas(app: App, word: string, path: string): Promise<boolean> {
  await dashboard(app);
  await app.hover('#lft-dropdown', { note: 'Mouse over the side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', word, { insideModal: true, note: `Menu search: ${word}` });
  await app.sleep(2);
  if (app.failed) return false;
  const entry = app.page.locator(`xpath=//p[normalize-space()="${path}"]`);
  const n = Math.min(await entry.count().catch(() => 0), 5);
  for (let i = 0; i < n; i++) if (await entry.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

async function search(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

test('Route master disabled in settings: menu hides Route', { tag: ['@TC_MSTR_126', '@p2', '@masters', '@route'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_126', createsData: false });
  const ROUTE = 'Master / Other Master / Route';
  await test.step(`1-5. Click the Settings icon on the right of the dashboard; the "Dashboard setting" window opens; In Control Room click the "Configure" tab; Type Route in the search box; Set "Route Master" to No; Press Esc and answer Yes to "Save Changes"`, async () => {
    await app.useCompany(CO);
    await app.setSetting('Route Master = No');
  });

  await test.step(`6. Reload the page (log out and in if the menu does not change) and open Master > Other Master`, async () => {
    await app.reload();
    await app.sleep(2);
    if (await menuHas(app, 'Route', ROUTE)) {
      await app.note('the menu still shows Route after the reload: log out and in (sheet step 6)');
      await app.relogin();
      await app.useCompany(CO);
    }
  });

  await test.step(`7. Look for the Route entry in the menu`, async () => {
    const route = await menuHas(app, 'Route', ROUTE);
    const station = await menuHas(app, 'Station', 'Master / Other Master / Station');
    const area = await menuHas(app, 'Area', 'Master / Other Master / Area');
    const customer = await menuHas(app, 'Customer', 'Master / Other Master / Customer');
    await app.press('Escape', { note: 'Close the menu search' });
    if (app.failed) return;
    expect(route, 'with Route Master = No there is no Route entry under Master > Other Master').toBe(false);
    expect(station, 'Master > Other Master shows Station').toBe(true);
    // QUESTION: Area shows only with Control Room "Route/Area" = Yes and Customer only with the Customer master enabled;
    // the sheet expects both without saying so (asserted as written)
    expect(area, 'Master > Other Master shows Area').toBe(true);
    expect(customer, 'Master > Other Master shows Customer').toBe(true);
    // Note (spec N1): the URL /route still opens when Route Master = No
    await app.goto('/route');
    await app.waitText('Route List', { note: 'N1: /route still opens the Route List with Route Master = No' });
    await app.screenshot('TC_MSTR_126_route_url_with_route_master_no');
  });

  await test.step(`8. Set "Route Master" back to Yes the same way, reload, and check Master > Other Master again`, async () => {
    await dashboard(app);
    await app.setSetting('Route Master = Yes');
    await app.reload();
    await app.sleep(2);
    let shown = await menuHas(app, 'Route', ROUTE);
    if (!shown && !app.failed) {
      await app.note('Route not in the menu after the reload: log out and in, as for No');
      await app.relogin();
      await app.useCompany(CO);
      shown = await menuHas(app, 'Route', ROUTE);
    }
    if (app.failed) return;
    expect(shown, 'with Route Master = Yes, Route appears under Master > Other Master').toBe(true);
    await app.click(`xpath=//p[normalize-space()="${ROUTE}"]`, { insideModal: true, note: `Open ${ROUTE}` });
    await app.waitText('Route List', { note: 'Route opens the Route List' });
  });
  await dashboard(app);
});
