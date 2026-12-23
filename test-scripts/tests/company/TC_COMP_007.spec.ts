// TC_COMP_007: Two sessions of one login in different companies at the same time   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: backend/knowledge/e2e_specs/company-switch.md (Profile #dropdownMenuButton, Switch #switchOnly,
// /user-company "Organisation List"), Sale > Bill list via screen 'sale_list' (lib/data/screens.json).
// Browser 1 = the worker's signed-in page (app.page). Browser 2 = a NEW browser context (its own Local Storage),
// armed like the worker's (lib/safety.armContext) and signed in with the same login (lib/auth.login); closed at the end.
// Companies: A = QA Garment, B = QA Billing General; both browsers end in the company open before the test.
// Sheet notes: per-session vs per-login company selection is UNVERIFIED (J03 Q12); the sheet's expected values are
// asserted, see the QUESTION lines. NOTE: lib/fixtures says one MargBooks login allows one tab; if the second sign-in
// ends browser 1's session, step 8 fails and shows it.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { BrowserContext, Page } from '@playwright/test';
import * as qa from '../../lib/qaCompany';
import { settings } from '../../lib/config';
import { login } from '../../lib/auth';
import { armContext } from '../../lib/safety';

const A = 'QA Garment';
const B = 'QA Billing General';
const ROW = (n: string) => `//div[@role="row"]//div[@col-id="compname"][normalize-space()="${n}"]`;

/** In `page`: Profile icon > Switch > type the name > double-click the row > Dashboard. */
async function uiSwitch(page: Page, name: string, steps: { profile?: boolean; list?: boolean; search?: boolean; open?: boolean } = {}): Promise<void> {
  const all = !Object.keys(steps).length;
  if (all || steps.profile) {
    await page.locator('#dropdownMenuButton').click();
    await page.locator('#switchOnly').waitFor({ state: 'visible', timeout: 15000 });
  }
  if (all || steps.list) {
    await page.locator('#switchOnly').click();
    await page.waitForURL(/\/user-company/, { timeout: 60000 });
    await page.getByText('Organisation List').first().waitFor({ timeout: 60000 });
    await page.locator('[role=row] [col-id="compname"]').nth(1).waitFor({ timeout: 60000 });
  }
  if (all || steps.search) {
    const box = page.locator('#SearchBox, input[placeholder^="Search here"]').first();
    await box.click();
    await box.pressSequentially(name, { delay: 60 });
    await page.locator(ROW(name)).first().waitFor({ state: 'visible', timeout: 15000 });
  }
  if (all || steps.open) {
    await page.locator(ROW(name)).first().dblclick();
    await page.waitForURL(/\/dashboard/, { timeout: 120000 });
    await expect.poll(() => qa.current(page), { message: `header shows ${name}`, timeout: 30000 }).toBe(name);
  }
}

test('Two sessions of one login in different companies at the same time → browser 1 in QA Garment, browser 2 switches to QA Billing General → browser 1 stays in A after F5 and in Sale > Bill → fresh login opens the company used last',
  { tag: ['@TC_COMP_007', '@p2', '@company', '@multi-company'] }, async ({ app, browser }) => {
  app.meta({ id: 'TC_COMP_007', createsData: false });
  const page1 = app.page;
  const start = await qa.current(page1);
  let ctx2: BrowserContext | null = null;
  let page2: Page | null = null;

  try {
    await test.step('1. In browser 1 log in; make sure company A (QA Garment) is open', async () => {
      await app.useCompany(A);
      expect(await qa.current(page1)).toBe(A);
    });

    await test.step('2. In browser 2 log in with the same login', async () => {
      ctx2 = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: settings.VIEWPORT_W, height: settings.VIEWPORT_H } });
      await armContext(ctx2);
      await ctx2.addInitScript({ content: "try { localStorage.removeItem('app-tab-lock') } catch (e) {}" });
      page2 = await ctx2.newPage();
      page2.setDefaultTimeout(settings.TIMEOUT);
      await login(page2);
      await page2.getByText('Books From').first().waitFor({ timeout: 60000 });
    });

    await test.step('3. In browser 2: Click the Profile icon at the top right (profile card opens with company name, F.Y. and code)', async () => {
      await uiSwitch(page2!, B, { profile: true });
    });

    await test.step('4. In browser 2: Click "Switch" (the Organisation List page /user-company opens)', async () => {
      await uiSwitch(page2!, B, { list: true });
    });

    await test.step('5. In browser 2: Type "QA Billing General" in the Search box of the Organisation List', async () => {
      await uiSwitch(page2!, B, { search: true });
    });

    await test.step('6. In browser 2: Double-click the "QA Billing General" row (or select it and press Enter) and wait for the Dashboard', async () => {
      await uiSwitch(page2!, B, { open: true });
    });

    await test.step('7. In browser 2 check the header shows QA Billing General', async () => {
      expect(await qa.current(page2!), 'browser 2 header shows company B').toBe(B);
      await page2!.screenshot({ path: `${app.outDir}/TC_COMP_007_browser2.png` }).catch(() => undefined);
    });

    await test.step('8. In browser 1 (do not log in again) press F5 and read the header company name', async () => {
      await app.reload({ note: 'F5 in browser 1' });
      await app.waitText('Books From');
      // QUESTION: J03 Q12 (per-session or per-login company) is open; the sheet expects browser 1 to stay in company A
      expect(await qa.current(page1), 'browser 1 keeps working in company A after browser 2 switched to B').toBe(A);
    });

    await test.step("9. In browser 1 open Sale > Bill and check which company's bills are listed", async () => {
      await app.openScreen('sale_list', { note: 'Sale > Bill (list)' });
      await app.waitText('Sale Bill List');
      await app.sleep(3);
      expect(await qa.current(page1), "the Sale > Bill list is company A's (header still company A)").toBe(A);
      const stored = await page1.evaluate(() => {
        try { return String(JSON.parse(localStorage.getItem('LoggedInUserInfo') || 'null')?.SelectedCompany?.compname ?? ''); } catch { return ''; }
      });
      expect(stored.trim(), 'no data of company B in browser 1: its session still holds company A').toBe(A);
      await app.screenshot('TC_COMP_007_browser1');
    });

    await test.step('10. In browser 1 log out and log in again and read which company opens', async () => {
      await page1.context().clearCookies();
      await login(page1);
      await page1.getByText('Books From').first().waitFor({ timeout: 60000 });
      const opened = await qa.current(page1);
      await app.note(`a fresh login in browser 1 opened: ${opened}`);
      // QUESTION: the sheet says "expected company B - note the result" and marks it UNVERIFIED (J03 Q12);
      // the sheet's expected value is asserted.
      expect(opened, 'a fresh login opens the company used last (company B)').toBe(B);
    });

    await test.step('11. Switch both browsers back to the company you started in', async () => {
      if (start) {
        await qa.switchCompany(page2!, start);
        expect(await qa.current(page2!)).toBe(start);
        await qa.switchCompany(page1, start);
        expect(await qa.current(page1)).toBe(start);
      }
    });
  } finally {
    await app.cleanup(async () => {
      if (page2 && start && (await qa.current(page2).catch(() => '')) !== start) await qa.switchCompany(page2, start).catch(() => undefined);
      if (ctx2) await (ctx2 as BrowserContext).close().catch(() => undefined);
      if (start && (await qa.current(page1)) !== start) await qa.switchCompany(page1, start);
    });
  }
});
