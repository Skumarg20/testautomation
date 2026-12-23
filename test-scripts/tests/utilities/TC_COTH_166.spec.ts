// TC_COTH_166: Offline-Online report page opens   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: OfflineOnlineComponent (selector app-offline, src/app/Home/OfflineOnlineReport.component.ts:20-338), route
// /OfflineOnline (other.home.module.ts:50); grid hsnGrid (ag-grid). The sheet's step types /OfflineOnline after the app
// address, which is what the script does (app.goto).
// QUESTION: the route prefix (/other/ vs root) and the page title are UNVERIFIED (sheet); the script asserts a visible
// title (a heading / tab caption) and an ag-grid with rows or 'No Rows To Show'.
// "Use the search box / buttons without saving": the page's first text box gets 'QA' typed and cleared again; no button
// that saves (Save / Add / Submit / Delete) is pressed.
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const ERRORS = /something went wrong|error occurred|page not found|\b404\b|website under maintenance|unauthori[sz]ed/i;

async function noError(app: App, what: string): Promise<void> {
  const body = ((await app.page.innerText('body').catch(() => '')) || '').replace(/\s+/g, ' ').trim();
  expect(body.length, `${what}: not a blank screen`).toBeGreaterThan(20);
  expect(body, `${what}: no error message`).not.toMatch(ERRORS);
  const toasts = await app.page.locator('.notifier__notification, .toast-message').allInnerTexts().catch(() => [] as string[]);
  expect(toasts.join(' | '), `${what}: no error toast`).not.toMatch(/error|fail|wrong/i);
}

test('Offline-Online report page opens',
  { tag: ['@TC_COTH_166', '@p3', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_166', createsData: false });
  const page = app.page;
  let previous = '';

  await test.step('1. Log in and open the company', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    previous = new URL(page.url()).pathname;
  });

  await test.step('2. Type /OfflineOnline after the app address (the case calls it /other/OfflineOnline) and press Enter', async () => {
    await app.goto('/OfflineOnline', { note: 'URL /OfflineOnline' });
  });

  await test.step('3. Wait for the page to load and read its title', async () => {
    await app.sleep(5);
    expect(page.url(), 'the Offline-Online page is open (not sent back to the dashboard)').toMatch(/OfflineOnline/i);
    await noError(app, 'the page opens');
    const title = (await page.locator('h1, h2, h3, h4, h5, .page-title, .card-title, li.active > a, .nav-tabs .active').allInnerTexts())
      .map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
    await app.note(`titles: ${JSON.stringify(title)}`);
    expect(title.length, 'a title is shown').toBeGreaterThan(0);
    await app.screenshot('TC_COTH_166');
  });

  await test.step('4. Look at the grid: column headings and rows', async () => {
    const heads = (await page.locator('.ag-header-cell').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
    const rows = await page.locator('.ag-center-cols-container [role=row]').count();
    const empty = await page.getByText('No Rows To Show').first().isVisible().catch(() => false);
    await app.note(`grid columns ${JSON.stringify(heads)}, rows ${rows}, empty ${empty}`);
    expect(heads.length, 'a grid with column headings is shown').toBeGreaterThan(0);
    expect(rows > 0 || empty, "the grid lists rows, or is empty with 'No Rows To Show'").toBe(true);
  });

  await test.step('5. Use the search box / buttons on the page without saving anything', async () => {
    const box = page.locator('input[type="text"]:visible, input:not([type]):visible').first();
    if (await box.count()) {
      await box.fill('QA');
      await app.sleep(2);
      await box.fill('');
      await app.sleep(2);
    } else {
      await app.note('the page has no search box');
    }
    await noError(app, 'after using the search box');
  });

  await test.step('6. Press Esc or Back to leave', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(2);
    if (/OfflineOnline/i.test(page.url())) {
      await app.note('Esc did not leave the page: browser Back');
      await page.goBack().catch(() => undefined);
      await app.sleep(3);
    }
    expect(new URL(page.url()).pathname, 'leaving the page returns to the previous screen').toBe(previous);
  });

  await os.home(app);
});
