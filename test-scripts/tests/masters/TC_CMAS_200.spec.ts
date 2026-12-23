// TC_CMAS_200: Refreshing the Min/Max Qty page returns to the dashboard   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (a navigation check). Company QA GST Billing General (os.COMPANY).
// QUESTION: the precondition is 'Head office with Multi branch management = Yes'; the QA companies have it No
// (backend/knowledge/control_room.yaml qa all No) and the script does not switch a shared QA company into a head office.
// The earlier menu crawl (backend/knowledge/masters_admin.yaml 'Main menu') lists Master > Branch Master > Min/Max Qty
// (/companymaster/reorderqty) in the QA companies; if the menu entry is not there the test fails at step 1.
// Expected from the KB (item-and-pricing-masters.md#6-5): checkRouting sends a directly entered URL to /dashboard.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Refreshing the Min/Max Qty page returns to the dashboard → Master > Branch Master > Min/Max Qty from the menu → F5 → the dashboard, not Min/Max Qty',
  { tag: ['@TC_CMAS_200', '@p3', '@masters', '@branch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_200', createsData: false });

  await test.step('1. Open Master > Branch Master > Min/Max Qty from the menu', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.hover('#lft-dropdown');
    await app.sleep(1);
    await app.fill('input[placeholder="Type to search"]', 'Min/Max', { insideModal: true, note: 'Menu search: Min/Max' });
    await app.sleep(2);
    await app.click('xpath=(//p[starts-with(normalize-space(),"Master /")][contains(normalize-space(),"Min/Max")])[1]', { insideModal: true, note: 'Master > Branch Master > Min/Max Qty' });
    await app.sleep(3);
    if (!app.failed) expect(app.page.url(), 'the Min/Max Qty page is open (/companymaster/reorderqty)').toMatch(/reorderqty/i);
  });

  await test.step('2. Press F5 (browser reload)', async () => {
    await app.reload();
    await app.sleep(3);
  });

  await test.step('3. Look at the page shown', async () => {
    await app.waitText('Net Sale', { note: 'the dashboard is shown' });
    if (!app.failed) {
      expect(app.page.url(), 'after the reload the app shows the dashboard').toMatch(/\/dashboard/i);
      expect(app.page.url(), 'not Min/Max Qty').not.toMatch(/reorderqty/i);
    }
  });
});
