// TC_CMAS_242: Show Internet Speed setting shows and hides the speed indicator   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: lib/crUi.ts (live 14-Dec-2026: Settings gear > Dashboard Setting > Control Room > Configure, search box, Esc >
// "Save Changes ?" > Save > "Changes in control room setting, page need to refresh." > OK); 'Show Internet Speed' =
// select#ddl4193; the header indicator = <p class="smfnt">.. Mb/s</p> (crUi.SPEED, as utilities/FE_CR_009).
// The original value is read first and recorded with app.ensureSetting (no change), so the fixture puts it back even
// when the test stops half way; step 7 restores it on the screen as the sheet says.
// When the value is already Yes, step 2 changes nothing and Esc leaves without the save alert (crUi: "Esc with nothing
// changed goes straight to /dashboard").
// Company: QA Billing General (the sheet's). Test data: none.
// Destructive: changes a Control Room setting and puts it back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import * as cr from '../../lib/controlRoom';

const COMPANY = 'QA Billing General';
const LABEL = 'Show Internet Speed';
const CSS = 'select#ddl4193';

test('Show Internet Speed setting shows and hides the speed indicator',
  { tag: ['@TC_CMAS_242', '@p3', '@dashboard', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_242', createsData: true });
  const page = app.page;
  let old = '';

  await test.step("Precondition: company QA Billing General, account owner; note the 'Show Internet Speed' (field 4193) value to restore", async () => {
    await app.useCompany(COMPANY);
    old = (await cr.readSetting(page, LABEL)).value;
    await app.ensureSetting(`${LABEL} = ${old}`);        // recorded for the put back; no change
    await app.note(`${LABEL} was ${old}`);
  });

  await test.step("1. Open Settings icon (dashboard) > 'Dashboard Setting' > Control Room > Configure", async () => {
    await ui.openControlRoom(app);
  });

  await test.step("2-3. Search 'Internet Speed'; set 'Show Internet Speed' = Yes; Esc > Save > Ok (page refreshes)", async () => {
    await ui.search(app, 'Internet Speed');
    if ((await ui.shown(page, CSS)) !== 'Yes') {
      await ui.setAndSave(app, CSS, LABEL, 'Yes', 'TC_CMAS_242_saved_yes');
    } else {
      await app.note(`${LABEL} is already Yes: nothing to save`);
      await app.press('Escape');
      await app.sleep(2);
    }
  });

  await test.step('4. Look at the header for the internet speed indicator', async () => {
    await app.press('Alt+H');
    await app.sleep(3);
    await app.screenshot('TC_CMAS_242_yes');
    // Expected 1: with Yes the speed indicator is shown in the header
    await expect(page.locator(ui.SPEED).first(), 'with Yes the "<n> Mb/s" indicator is in the header').toBeVisible({ timeout: 20000 });
  });

  await test.step('5. Set it to No the same way', async () => {
    await ui.openControlRoom(app);
    await ui.search(app, 'Internet Speed');
    await ui.setAndSave(app, CSS, LABEL, 'No', 'TC_CMAS_242_saved_no');
  });

  await test.step('6. Look at the header again', async () => {
    await app.press('Alt+H');
    await app.sleep(3);
    await app.screenshot('TC_CMAS_242_no');
    // Expected 2: with No it is not shown
    await expect(page.locator(ui.SPEED), 'with No there is no speed indicator').toHaveCount(0);
  });

  await test.step('7. Restore the original value', async () => {
    if (old !== 'No') {
      await ui.openControlRoom(app);
      await ui.search(app, 'Internet Speed');
      await ui.setAndSave(app, CSS, LABEL, old);
    }
    await app.press('Alt+H');
    await app.sleep(2);
  });
});
