// TC_CMAS_232: Leaving Control Room without saving keeps the old value   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: lib/crUi.ts (live 14-Dec-2026: Settings gear #aControlRoomSetting > Control Room > Configure; search box; the
//   "Save Changes ?" alert has Save, Cancel and Don't Save - the not-save choice is "Don't Save", taken by its text) and
//   FE_CR_003 (Don't Save: no POST Profiler/Save). 'Show Internet Speed' = select#ddl4193 (FE_CR_002 / FE_CR_009).
// Company: QA Billing General (sheet). The old value is read first and recorded with app.ensureSetting (no change), so the
//   fixture puts it back if the app saved the change anyway.
// Not destructive (nothing is saved). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Request } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import * as cr from '../../lib/controlRoom';

const COMPANY = 'QA Billing General';
const LABEL = 'Show Internet Speed';
const CSS = 'select#ddl4193';

test('Leaving Control Room without saving keeps the old value',
  { tag: ['@TC_CMAS_232', '@p2', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_232', createsData: false });
  const page = app.page;
  const saves: string[] = [];
  const watch = (r: Request) => { if (r.method() === 'POST' && /Profiler\/Save/i.test(r.url())) saves.push(r.url()); };
  let old = '';
  let other = '';
  try {
    await test.step("Precondition: company QA Billing General; note the value of 'Show Internet Speed' (field 4193)", async () => {
      await app.useCompany(COMPANY);
      old = (await cr.readSetting(page, LABEL)).value;
      await app.ensureSetting(`${LABEL} = ${old}`);        // recorded for the put back; no change
    });
    await test.step("1. Open Settings icon (dashboard) > 'Dashboard Setting' > Control Room > Configure", async () => {
      await ui.openControlRoom(app);
    });
    await test.step("2. Search 'Internet Speed'", async () => {
      await ui.search(app, 'Internet Speed');
      expect(await ui.shown(page, CSS), `the screen shows the noted value ${old}`).toBe(old);
    });
    await test.step("3. Change 'Show Internet Speed' to the other value", async () => {
      const options = await page.locator(`${CSS} option`).allInnerTexts();
      other = options.map((o) => o.trim()).find((o) => o && o !== old) ?? '';
      expect(other, 'the setting has another value').not.toBe('');
      page.on('request', watch);
      await app.select(CSS, other);
      await app.sleep(1);
      ui.changedInUi(app, LABEL, other);
    });
    await test.step('4. Press Esc', async () => {
      await app.press('Escape');
      await app.waitText('Save Changes ?');
    });
    await test.step("5. At 'Save Changes ?' choose the not-save option", async () => {
      await app.click(ui.DONT_SAVE_BTN, { insideModal: true });
      await app.sleep(3);
      await expect(page.getByText('Changes in control room setting, page need to refresh.'), 'No refresh alert').toBeHidden();
      expect(saves, 'nothing saved (no POST Profiler/Save)').toEqual([]);
    });
    await test.step("6. Reopen Control Room and search 'Internet Speed'", async () => {
      await app.reload();
      await app.sleep(5);
      await ui.openControlRoom(app);
      await ui.search(app, 'Internet Speed');
      const now = await ui.shown(page, CSS);
      ui.changedInUi(app, LABEL, now);
      await app.screenshot('TC_CMAS_232');
      expect(now, `'Show Internet Speed' still has its old value ${old}`).toBe(old);
      await ui.search(app, '');
      await app.press('Escape');
      await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
    });
  } finally {
    page.off('request', watch);
  }
});
