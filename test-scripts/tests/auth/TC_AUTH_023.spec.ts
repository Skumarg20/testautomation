// TC_AUTH_023: Super admin opens admin-type pages by direct URL: /mstr/usermaster, /mstr/margsetup-controlroom, /companymaster   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Uses the run's shared signed-in session (QA account = super admin) in the default QA company
// (os.COMPANY; sheet: any QA test company). The pages are only OPENED: nothing is changed or saved.
// The URLs are opened with page.goto (not app.goto): app.goto turns "not authorized" into a SKIP, but here a denial
// must FAIL the case.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import { find } from '../../lib/locators';
import * as os from '../../lib/outstandingSteps';

/** Open an admin page by URL, wait about 6 s, check it opened (URL unchanged, menu + header, no denial, no redirect). */
async function opensWithoutDenial(page: Page, path: string): Promise<void> {
  const origin = new URL(settings.BASE_URL).origin;
  await page.goto(`${origin}${path}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(6000);
  const u = new URL(page.url());
  expect(`${u.origin}${u.pathname}`, `${path}: URL unchanged (no redirect to login / dashboard)`).toBe(`${origin}${path}`);
  await expect(await find(page, 'nav.dashboard'), `${path}: top menu rendered`).toBeVisible();
  await expect(page.getByText('Books From').first(), `${path}: header rendered`).toBeVisible();
  await expect(page.getByText('Oops! You are not authorized.'), `${path}: no "Oops! You are not authorized." heading`).toHaveCount(0);
}

test('Super admin opens admin-type pages by direct URL: /mstr/usermaster, /mstr/margsetup-controlroom, /companymaster → each opens, no denial',
  { tag: ['@TC_AUTH_023', '@p2', '@auth', '@roles'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_023', createsData: false });
  const page = app.page;
  await app.useCompany(os.COMPANY);

  await test.step('1. Open https://premargbooks.com/mstr/usermaster; wait about 6 s', async () => {
    await opensWithoutDenial(page, '/mstr/usermaster');
  });

  await test.step('2. Open https://premargbooks.com/mstr/margsetup-controlroom; wait about 6 s', async () => {
    await opensWithoutDenial(page, '/mstr/margsetup-controlroom');
  });

  await test.step('3. Open https://premargbooks.com/companymaster; wait about 6 s', async () => {
    await opensWithoutDenial(page, '/companymaster');
  });

  await test.step('4. Each time look at the URL and the page; do not change or save anything', async () => {
    // checked inside steps 1-3; nothing was typed or clicked on the pages
    await page.goto(`${new URL(settings.BASE_URL).origin}/dashboard`, { waitUntil: 'domcontentloaded' });
  });

  await os.home(app);
});
