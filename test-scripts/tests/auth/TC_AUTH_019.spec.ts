// TC_AUTH_019: Unknown route when logged in   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Uses the run's shared signed-in session (Dashboard), opens a route that does not exist, nothing is saved.
// The route is opened with page.goto (not app.goto): app.goto would turn "not authorized" into a SKIP, and here that
// page IS the expected result.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';
import * as os from '../../lib/outstandingSteps';

test('Unknown route when logged in → "Oops! You are not authorized." under the same URL, user not logged out',
  { tag: ['@TC_AUTH_019', '@p2', '@auth', '@routing'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_019', createsData: false });
  const page = app.page;
  const origin = new URL(settings.BASE_URL).origin;

  await test.step('1. In the address bar open https://premargbooks.com/nosuchpage-xyz', async () => {
    await page.goto(`${origin}/nosuchpage-xyz`, { waitUntil: 'domcontentloaded' });
  });

  await test.step('2. Wait for the page to load', async () => {
    await expect(page.locator('h1', { hasText: 'Oops! You are not authorized.' }).first(),
      'error-page heading "Oops! You are not authorized."').toBeVisible({ timeout: 20000 });
    const u = new URL(page.url());
    expect(`${u.origin}${u.pathname}`, 'URL stays <app>/nosuchpage-xyz').toBe(`${origin}/nosuchpage-xyz`);
    // user is not logged out: the Dashboard still opens with the company header
    await page.goto(`${origin}/dashboard`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Books From').first(), 'user is not logged out (Dashboard opens)').toBeVisible({ timeout: 30000 });
    expect(new URL(page.url()).pathname, 'no redirect to login').toBe('/dashboard');
  });

  await os.home(app);
});
