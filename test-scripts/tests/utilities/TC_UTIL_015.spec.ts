// TC_UTIL_015: Look for "DataSync Details" in the menu (Other Tools)   (P2; data-sync-offline DS-15)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Utilities & Tools = the left menu's Utilities & Tools page (app.openScreen('utilities'), /mb/utillity-menu); "Other
// Tools" opened by its text as sales/TC_SALE_020 does (live-verified pattern). The menu row "DataSync Details" is
// isactive 0 (menumaster.json:5905-5917), "Multi Editing" sits in the same sub-menu (proves it opened).
// Company: QA Chemist (the sheet's). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';

test('Look for "DataSync Details" in the menu (Other Tools)',
  { tag: ['@TC_UTIL_015', '@p2', '@utilities', '@data-sync'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_015', createsData: false });
  const page = app.page;

  await test.step('1. Log in and open QA Chemist', async () => {
    await app.useCompany('QA Chemist');
    await app.openScreen('dashboard');
  });

  await test.step('2. In the left menu open Utilities & Tools', async () => {
    await app.openScreen('utilities');
    await app.sleep(2);
  });

  await test.step('3. Open Other Tools', async () => {
    await app.clickText('Other Tools', { note: 'Other Tools' });
    await app.sleep(2);
  });

  await test.step('4. Read the list of entries under Other Tools', async () => {
    await app.screenshot('TC_UTIL_015_other_tools');
    // Expected 1: "Multi Editing" is listed (the sub-menu opened)
    await app.assertVisible('xpath=//*[normalize-space(text())="Multi Editing"]', { note: '"Multi Editing" is listed' });
    if (app.failed) return;
    // Expected 2: "DataSync Details" is NOT listed
    const shown = page.getByText(/DataSync Details|Data Sync Details/i);
    const visible = [];
    for (let i = 0; i < Math.min(await shown.count(), 10); i++) if (await shown.nth(i).isVisible()) visible.push(i);
    expect(visible.length, '"DataSync Details" is NOT listed under Other Tools').toBe(0);
  });

  await test.step('Expected 3: the Data Sync screen is reachable only by typing /other/datasyncreport', async () => {
    await app.goto('/other/datasyncreport', { note: 'typed URL' });
    if (app.failed) return;
    await expect(page.getByRole('heading', { name: 'Data Sync', exact: true }), 'the Data Sync screen opens by its URL').toBeVisible({ timeout: 60000 });
    await app.openScreen('dashboard');
  });
});
