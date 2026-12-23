// TC_CMAS_240: Dashboard has Dashboard and Getting Started tabs   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: the tab "Dashboard" as dashboard/TC_DASH_012 (passed 20-Nov-2026: //*[@role="tab" or contains(@class,"nav-link")]);
// "Getting Started" the same way (a dashboard screen marker in lib/data/screens.json); the dashboard tiles = the summary
// card "Net Sale" with its h4 "₹current from ₹previous" (ai-projects e2e/pages/dashboard/figures.py).
// QUESTION: what the Getting Started content holds is not in the sources (crawl names only the tabs); the case checks the
// tab becomes the active one and the dashboard tiles are no longer shown on it.
// Company: QA Billing General (the sheet's). Test data: none. Not destructive (read only).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const TAB = (name: string) => `xpath=//*[@role="tab" or contains(@class,"nav-link")][normalize-space()="${name}"]`;
const netSale = (app: App) => app.page.getByRole('main').locator('div')
  .filter({ has: app.page.getByRole('link', { name: 'Net Sale', exact: true }) })
  .filter({ has: app.page.getByRole('heading', { level: 4 }) }).last().getByRole('heading', { level: 4 });

/** The tab is the active one (aria-selected="true" or the class "active"). */
async function active(app: App, name: string): Promise<boolean> {
  const t = app.page.locator(TAB(name)).first();
  return (await t.getAttribute('aria-selected').catch(() => null)) === 'true' || /\bactive\b/.test((await t.getAttribute('class').catch(() => '')) || '');
}

test('Dashboard has Dashboard and Getting Started tabs',
  { tag: ['@TC_CMAS_240', '@p3', '@dashboard', '@ui'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_240', createsData: false });

  await test.step('1. Log in and open the company', async () => {
    await app.useCompany(COMPANY);
    await os.home(app);
  });

  await test.step('2. Look at the tabs on the dashboard', async () => {
    // Expected 1: two tabs 'Dashboard' and 'Getting Started'
    await expect(app.page.locator(TAB('Dashboard')).first(), "tab 'Dashboard'").toBeVisible();
    await expect(app.page.locator(TAB('Getting Started')).first(), "tab 'Getting Started'").toBeVisible();
    await app.screenshot('TC_CMAS_240_tabs');
  });

  await test.step("3. Click 'Getting Started'", async () => {
    await app.click(TAB('Getting Started'), { note: 'Getting Started tab' });
    await app.sleep(3);
  });

  await test.step('4. Look at the content', async () => {
    await app.screenshot('TC_CMAS_240_getting_started');
    // Expected 2: Getting Started opens its content (the tab is active, the dashboard tiles are not shown)
    expect(await active(app, 'Getting Started'), "'Getting Started' is the active tab").toBe(true);
    await expect(netSale(app), 'the dashboard tiles are not shown on Getting Started').toBeHidden();
  });

  await test.step("5. Click 'Dashboard' to return", async () => {
    await app.click(TAB('Dashboard'), { note: 'Dashboard tab' });
    await app.sleep(3);
    // Expected 2: Dashboard returns to the tiles
    expect(await active(app, 'Dashboard'), "'Dashboard' is the active tab").toBe(true);
    await expect(netSale(app), 'the dashboard tiles are back (Net Sale "₹current from ₹previous")').toHaveText(/^₹-?[\d.]+ from ₹-?[\d.]+$/, { timeout: 90000 });
  });
});
