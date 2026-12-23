// TC_CMAS_207: Opening stock page opened without a selected item returns to the store list   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet). Setting 'Item Opening' (ddl4334) = Yes with app.ensureSetting (put back by the fixture).
// Test data: item QA_Item_GST12 (sheet) - made by lib/testData ensureItem when the company does not have it.
// Rule (newmarg-webangular20 batchitem.component.ts:185-234 getNavigatedData): with no navigation data the batch opening page
// redirects to Global.openingStockRoute = /mstr/opening-stock.
// Screens: Master > Opening Balance > Stock > Store List > Main Store > item, the proven path of sales/TC_MCAU_047 (passed).
// The new tab is a second page of the same signed-in browser context (as lib/userPowerSteps secondSession; the fixture's
// init script removes the app's one-tab lock on every page of the context). QUESTION: if MargBooks still refuses a second
// tab, the step fails (it never passes without the redirect being seen).
// The exact URL of the batch opening page is not in the KB (sheet): it is copied from the address bar, as the sheet says,
// and must differ from the store list URL (else the case proves nothing and fails).
// Destructive: no (nothing is typed in the grid, nothing is saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';

const COMPANY = 'QA Billing General';
const ITEM = 'QA_Item_GST12';
const LIST_ROUTE = '/mstr/opening-stock';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Opening stock page opened without a selected item returns to the store list → copy the batch opening URL → new tab, paste it → no batch grid, redirect to /mstr/opening-stock (store list), no error, nothing saved',
  { tag: ['@TC_CMAS_207', '@p3', '@inventory', '@opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_207', createsData: false });
  let listUrl = '';
  let batchUrl = '';
  let tab: Page | null = null;

  try {
    await test.step('1. Log in and open QA Billing General', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Item Opening = Yes');
      await ensureItem(app, ITEM);
    });

    await test.step('2. Open Master > Opening Balance > Stock and note the URL of the opening stock store list (/mstr/opening-stock)', async () => {
      await os.home(app);
      await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock' });
      await app.waitText('Main Store');
      await app.sleep(2);
      listUrl = app.page.url();
      await app.note(`store list URL: ${listUrl}`);
      halt(app);
      expect(new URL(listUrl).pathname, 'the store list URL is /mstr/opening-stock').toBe(LIST_ROUTE);
    });

    await test.step('3. Pick a store and an item so the item batch opening grid opens; copy the URL from the address bar', async () => {
      await app.click('xpath=//*[normalize-space(text())="Main Store"]', { note: "'Store List': Main Store" });
      await app.press('Enter');
      await app.sleep(2);
      await app.waitText(ITEM);
      await app.click(`xpath=//*[normalize-space(text())="${ITEM}"]`, { note: ITEM });
      await app.press('Enter');
      await app.sleep(3);
      await app.assertVisible('xpath=//*[contains(@class,"ag-header-cell")][starts-with(normalize-space(.),"Batch") or contains(normalize-space(.),"Opening")]', { note: 'the item batch opening grid is open' });
      batchUrl = app.page.url();
      await app.note(`batch opening URL: ${batchUrl}`);
      halt(app);
      expect(batchUrl, 'the batch opening page has its own URL (not the store list)').not.toBe(listUrl);
    });

    await test.step('4. Close the grid with Esc and go back to the dashboard', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await os.home(app);
    });

    await test.step('5. Open a new browser tab of the same session and paste the batch opening URL directly (no store / item chosen)', async () => {
      halt(app);
      tab = await app.page.context().newPage();
    });

    await test.step('6. Press Enter and wait for the page to load', async () => {
      halt(app);
      await tab!.goto(batchUrl, { waitUntil: 'domcontentloaded' });
      await tab!.waitForURL((u) => u.pathname === LIST_ROUTE, { timeout: 30000 }).catch(() => undefined);
      await tab!.waitForTimeout(4000);
    });

    await test.step('7. Look at the screen and at the address bar', async () => {
      halt(app);
      const t = tab!;
      const url = t.url();
      await app.note(`new tab URL: ${url}`);
      await t.screenshot({ path: `${app.outDir}/TC_CMAS_207_new_tab.png` }).catch(() => undefined);
      expect(new URL(url).pathname, 'The app redirects to /mstr/opening-stock').toBe(LIST_ROUTE);
      expect(await t.getByText('Main Store', { exact: true }).first().isVisible().catch(() => false), 'the opening stock store list is shown (Main Store listed)').toBe(true);
      expect(await t.locator('xpath=//*[contains(@class,"ag-header-cell")][starts-with(normalize-space(.),"Batch")]').count(), 'The item batch grid does NOT open for an empty item').toBe(0);
      expect(await t.locator('ngb-modal-window:visible, .swal2-popup:visible').count(), 'No error popup').toBe(0);
      expect(((await t.locator('body').innerText().catch(() => '')) || '').trim().length, 'no blank page').toBeGreaterThan(20);
      // nothing is saved: no value was typed anywhere in this case
    });
  } finally {
    await app.cleanup(async () => {
      if (tab) await (tab as Page).close().catch(() => undefined);
      await os.home(app);
    });
  }
});
