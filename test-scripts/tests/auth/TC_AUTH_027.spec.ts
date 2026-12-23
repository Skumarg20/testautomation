// TC_AUTH_027: A URL not in the user's menu   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Uses the run's shared signed-in session (QA account = super admin): per the sheet's step 1 the URL
// not in a super admin's menu is an unknown route, /nosuchpage-xyz. Opened with page.goto (not app.goto, which would
// turn "not authorized" into a SKIP; here it is the expected result).
// Not covered: the sheet's 2nd expected (a REAL page not in a LIMITED user's menu should also be denied, "to confirm")
// needs a limited user, which does not exist (Q3).
// QUESTION: limited-role behaviour for a real page outside the menu is still to be confirmed (sheet).
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import * as os from '../../lib/outstandingSteps';

test('A URL not in the user\'s menu → unknown route shows "Oops! You are not authorized." under the same URL (as TC_AUTH_019)',
  { tag: ['@TC_AUTH_027', '@p2', '@auth', '@roles', '@routing'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_027', createsData: false });
  const page = app.page;
  const origin = new URL(settings.BASE_URL).origin;
  const path = '/nosuchpage-xyz';

  await test.step('1. Find a page URL not in the user\'s menu (for super admin use an unknown route, e.g. /nosuchpage-xyz)', async () => {
    const inMenu = await page.locator(`a[href$="${path}"]`).count();
    expect(inMenu, `${path} is not in the user's menu`).toBe(0);
  });

  await test.step('2. Type that URL in the address bar and press Enter', async () => {
    await page.goto(`${origin}${path}`, { waitUntil: 'domcontentloaded' });
  });

  await test.step('3. Note URL and page shown', async () => {
    await expect(page.locator('h1', { hasText: 'Oops! You are not authorized.' }).first(),
      '"Oops! You are not authorized." shown').toBeVisible({ timeout: 20000 });
    const u = new URL(page.url());
    expect(`${u.origin}${u.pathname}`, 'under the same URL').toBe(`${origin}${path}`);
    await page.goto(`${origin}/dashboard`, { waitUntil: 'domcontentloaded' });
  });

  await os.home(app);
});
