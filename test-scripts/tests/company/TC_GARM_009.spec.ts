// TC_GARM_009: Default Billing Rate in a Garment company: seeded value 5 and which rate it means   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (Settings gear > 'Dashboard Setting' > Control Room Configure > Search, live 14-Dec-2026); row
// select#ddl4113 'Default Billing Rate' with options Cost, Extra+Cost, M.R.P., Purchase Rate, A-Rate ... H-Rate
// (control_room.json crawl). Stored value 5 = the 5th option in that order (registry:setting:180 comment: 1 Cost,
// 2 Extra+Cost, 3 M.R.P., 4 Purchase Rate, 5 A-Rate ... 12 H-Rate), so 'A-Rate' must be the 5th option.
// Company: no fresh Garment company can be made here, so QA Garment is read (it may have been changed by other tests),
// opened without the baseline put-back.
// The sheet's third expected line (a sale variant line takes the variant's A-Rate, not MRP) has no step in this case; it is
// covered by sales/TC_GARM_055 / TC_GARM_064 (live: Black/S line at its Sale Rate 300.00, not MRP 350).
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as crUi from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const CSS = 'select#ddl4113';
const RATES = ['Cost', 'Extra+Cost', 'M.R.P.', 'Purchase Rate', 'A-Rate', 'B-Rate', 'C-Rate', 'D-Rate', 'E-Rate', 'F-Rate', 'G-Rate', 'H-Rate'];

test('Default Billing Rate in a Garment company: seeded value 5 and which rate it means',
  { tag: ['@TC_GARM_009', '@p2', '@company', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_009', createsData: false });
  const page = app.page;

  await test.step("1. Log in and open the company named in 'Before you start'", async () => {
    await app.useCompany('QA Garment', { noBaseline: true });
  });

  await test.step("2-3. Click the Settings (gear) icon on the dashboard; on the 'Control Room' row click 'Configure'", async () => {
    await crUi.openControlRoom(app);
  });

  await test.step("4. Search 'Default Billing Rate'", async () => {
    await crUi.search(app, 'Default Billing Rate');
    await app.assertVisible(CSS, { note: "the row 'Default Billing Rate'" });
  });

  await test.step('5. Read the selected label in the dropdown and open the list to see all options', async () => {
    const shown = await crUi.shown(page, CSS);
    const options = (await page.locator(`${CSS} option`).allInnerTexts()).map((t) => t.trim()).filter(Boolean);
    await app.note(`Default Billing Rate = ${shown}; options: ${options.join(' / ')}`);
    await app.screenshot('TC_GARM_009');
    expect(shown, "Default Billing Rate shows 'A-Rate'").toBe('A-Rate');
    expect(options, 'options Cost, Extra+Cost, M.R.P., Purchase Rate, A-Rate ... up to H-Rate').toEqual(expect.arrayContaining(RATES));
    expect(options.indexOf('A-Rate') + 1, "'A-Rate' is stored value 5 (the 5th rate option)").toBe(5);
  });

  await test.step('6. Press Esc without saving', async () => {
    await app.press('Escape', { note: 'Esc without saving' });
    await app.sleep(2);
    const asked = await page.getByText('Save Changes ?').first().isVisible().catch(() => false);
    if (asked) await app.click(crUi.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
    expect(asked, 'nothing is saved: no "Save Changes ?" alert on Esc').toBe(false);
  });

  await os.home(app);
});
