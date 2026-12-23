// TC_UTIL_046: Control Room > search 'Speed' > 'Show Internet Speed' on, then off (restore the original value in teardown)
//   (P2; scenario DS-48, header internet-speed widget)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Steps: lib/crUi.ts (live 14-Dec-2026: Control Room search box, Esc > "Save Changes ?" > Save > "page need to refresh"
//   > OK; the header widget is <p class="smfnt">10 Mb/s</p>) and FE_CR_009 (same setting, select#ddl4193 No/Yes).
// Speed colours (homelayout.component.ts:771-786 via ai-projects pages/data_sync/internet_speed.py): every 5 s the
//   layout copies navigator.connection.downlink into "<n> Mb/s" and colours the bars lightgreen (> 6), yellow (2-6),
//   red (< 2). To prove the reading, the 5 s refresh and the colours without depending on this PC's real speed, step 5
//   makes the browser report 10, then 4, then 1 Mb/s (only the downlink value the app reads is replaced; the stub is
//   gone with the next reload).
// QUESTION: the fill names of the yellow and red bars are not confirmed (only "lightgreen" is in the notes); the bars
//   are matched by a fill containing green / yellow / red.
// Settings: the original value of 'Show Internet Speed' is read first and registered with the App, so the fixture puts
//   it back even if the test fails; step 8 also sets it back on the screen. Not a one-way setting.
// Test data: none. Company: QA Billing General (the sheet's example). Not destructive (setting put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

const CSS = 'select#ddl4193';
const LABEL = 'Show Internet Speed';
const BANNER = 'Slow internet connection. Please check your internet setting';
const VERSION = /^\s*V\. \d/;

test("Control Room > search 'Speed' > 'Show Internet Speed' on, then off (restore the original value in teardown)",
  { tag: ['@TC_UTIL_046', '@p2', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_046', createsData: true });
  const page = app.page;
  const speed = page.locator(ui.SPEED).first();
  let orig = '';

  /** Make the page report `mbps` as navigator.connection.downlink (until the next reload). */
  const reportDownlink = async (mbps: number) => {
    const ok = await page.evaluate((v) => {
      const w = window as unknown as { __qaDown?: number; __qaStub?: boolean };
      const c = (navigator as unknown as { connection?: object }).connection;
      w.__qaDown = v;
      if (c && !w.__qaStub) {
        Object.defineProperty(c, 'downlink', { get: () => w.__qaDown, configurable: true });
        w.__qaStub = true;
      }
      return !!c;
    }, mbps);
    expect(ok, 'the browser has navigator.connection (the widget reads it)').toBe(true);
  };

  await test.step("1. Open Settings, find the 'Control Room' card and click Configure", async () => {
    await app.useCompany('QA Billing General');
    await ui.openControlRoom(app);
  });

  await test.step("2. In the Control Room search box type 'Speed'", async () => {
    await ui.search(app, 'Speed');
    await expect(page.locator(CSS), "the row 'Show Internet Speed' is listed").toBeVisible();
    orig = await ui.shown(page, CSS);
    expect(['Yes', 'No'], 'the current value is Yes or No').toContain(orig);
    ui.changedInUi(app, LABEL, orig);     // the baseline the teardown puts back
    await app.note(`Show Internet Speed was ${orig} before the test`);
  });

  await test.step("3. Set 'Show Internet Speed' to Yes", async () => {
    await app.select(CSS, 'Yes');
    expect(await ui.shown(page, CSS)).toBe('Yes');
  });

  await test.step("4. Press Esc; in the 'Save Changes ?' popup click Save, then reload the page (F5)", async () => {
    if (orig === 'Yes') {
      // nothing changed: Esc goes straight to the dashboard, there is no 'Save Changes ?' popup (crUi live fact)
      await app.press('Escape');
      await app.sleep(2);
    } else {
      ui.changedInUi(app, LABEL, 'Yes');
      await ui.escSave(app);
    }
    await app.reload();
  });

  await test.step("5. Wait about 10 seconds and look at the top header next to the version label 'V. ...'", async () => {
    await app.sleep(10);
    await app.screenshot('TC_UTIL_046_speed_on');
    await expect(page.getByText(VERSION).first(), "the version label 'V. ...' is shown").toBeVisible();
    await expect(speed, "with Yes the header shows a reading '<n> Mb/s'").toBeVisible();
    await expect(speed).toHaveText(/\d+(\.\d+)?\s*Mb\/s/);
    // the reading follows the browser's downlink, refreshed every 5 s, with the colour of its band
    for (const [mbps, colour] of [[10, 'green'], [4, 'yellow'], [1, 'red']] as const) {
      await reportDownlink(mbps);
      await expect(speed, `the reading is refreshed (every 5 s) to ${mbps} Mb/s`).toHaveText(new RegExp(`(^|\\D)${mbps}\\s*Mb/s`), { timeout: 12_000 });
      await expect(page.locator(`path[fill*="${colour}" i]`).first(), `${mbps} Mb/s shows ${colour} bars`).toBeAttached({ timeout: 6_000 });
      if (mbps === 10) {
        await expect(page.getByText(BANNER), "with Yes on a fast link: no 'Slow internet connection' banner").toHaveCount(0);
      }
    }
    await reportDownlink(10);
  });

  await test.step("6. Open Control Room again, search 'Speed', set 'Show Internet Speed' to No, Esc > Save, reload", async () => {
    await ui.openControlRoom(app);
    await ui.search(app, 'Speed');
    await ui.setAndSave(app, CSS, LABEL, 'No');
    await app.reload();
  });

  await test.step('7. Wait about 10 seconds and look at the header again, and at the top of the page for a red banner', async () => {
    await app.sleep(10);
    await app.screenshot('TC_UTIL_046_speed_off');
    await expect(page.getByText(VERSION).first(), 'with No the version label is still shown').toBeVisible();
    await expect(page.getByText(/Mb\/s/), "with No: no 'Mb/s' reading in the header").toHaveCount(0);
    await expect(page.getByText(BANNER), 'with No: no slow-internet banner at all').toHaveCount(0);
  });

  await test.step("8. Set 'Show Internet Speed' back to the value noted before you started, Esc > Save", async () => {
    if (orig !== 'No') {
      await ui.openControlRoom(app);
      await ui.search(app, 'Speed');
      await ui.setAndSave(app, CSS, LABEL, orig);
    }
    await app.assertSetting(`${LABEL} = ${orig}`);   // the original setting value is restored at the end
  });
});
