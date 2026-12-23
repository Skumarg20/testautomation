// TC_CPUR_178: 'Physical Stock' = No hides Stock Management > Physical Stock   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (a Control Room setting only).
// Data notes: company QA GST Billing General (default QA company, trade:all). 'Physical Stock' = Control Room
//   select#ddl4130 (Yes in the QA baseline). It is set with app.setSetting (Control Room > Configure, search, Esc, Save
//   Changes, refresh, as the library does it) and put back to Yes in step 4; the fixture also puts it back if the test
//   stops before.
// Screens: the Stock Management entries are read with the side-menu search (as masters/TC_GRBI_295, passed): typing
//   'Physical Stock' lists 'Stock Management / Physical Stock' only when the menu shows it. TODO live: the exact text of the
//   search result row ('Stock Management / Physical Stock' assumed from the other menu rows, e.g. 'Master / Sales
//   Promotions').
// Destructive: changes a Control Room setting and puts it back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const HIT = 'xpath=//p[contains(normalize-space(),"Physical Stock")][not(contains(normalize-space(),"Report"))]';

/** Side-menu search 'Physical Stock': how many menu rows offer it. */
async function physicalInMenu(app: App): Promise<number> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Physical Stock', { insideModal: true, note: 'Menu search: Physical Stock' });
  await app.sleep(2.5);
  if (app.failed) return -1;
  const rows = await app.page.locator(HIT).allInnerTexts().catch(() => [] as string[]);
  await app.note(`Menu rows for 'Physical Stock': ${rows.join(' | ') || '(none)'}`);
  return rows.filter((t) => /Stock Management/i.test(t)).length;
}

test("'Physical Stock' = No hides Stock Management > Physical Stock",
  { tag: ['@TC_CPUR_178', '@p3', '@inventory', '@control-room', '@physical-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_178', createsData: false });

  try {
    await test.step("1. Settings > Control Room > Configure, search 'Physical Stock'", async () => {
      await app.useCompany(os.COMPANY);
      await app.assertSetting('Physical Stock = Yes');
    });

    await test.step('2. Set Physical Stock = No, Esc, Save Changes Yes, refresh', async () => {
      await app.setSetting('Physical Stock = No');
      await app.reload();
      await app.sleep(3);
    });

    await test.step('3. Open Stock Management and read its entries', async () => {
      const n = await physicalInMenu(app);
      await app.screenshot('TC_CPUR_178_no');
      if (!app.failed) expect(n, 'With No: Physical Stock is missing from Stock Management').toBe(0);
    });

    await test.step('4. Set Physical Stock = Yes, save, refresh', async () => {
      await os.home(app);
      await app.setSetting('Physical Stock = Yes');
      await app.reload();
      await app.sleep(3);
    });

    await test.step('5. Open Stock Management again', async () => {
      const n = await physicalInMenu(app);
      if (!app.failed) expect(n, 'With Yes: Physical Stock is shown in Stock Management').toBeGreaterThan(0);
      await app.click(`xpath=(//p[contains(normalize-space(),"Stock Management")][contains(normalize-space(),"Physical Stock")])[1]`, { insideModal: true, note: 'Open Stock Management > Physical Stock' });
      await app.sleep(3);
      await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][@col-id="entryNo"]', { note: 'With Yes: Physical Stock opens its list (Voucher No column)' });
      await app.screenshot('TC_CPUR_178_yes');
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
