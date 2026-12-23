// TC_GRBI_096: Cancel/close on Weighing Scale Configuration does not save changed port values   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (Billing [General], business type 3).
// Setting: 'Weighing Scale Required' = Yes is made sure in step 1 (app.ensureSetting: journaled; the fixture puts the company's own
// value back after the test, also when it stops half way). Step 4 then reads Yes on the Control Room screen.
// Precondition "Port COM1 already saved": read when the window opens; when the company has another port saved, COM1 is saved
// first (the script makes its own data) and the company's own port is saved back at the end (clean-up block).
// "COM5 is not stored" is proven two ways: no POST common/PortSettingSave is sent after COM5 is picked, and the reopened
// window (GET common/readPortSetting) shows COM1.
// QUESTION: the sheet does not know whether close asks 'Save Changes ?' or discards silently (UNVERIFIED); a 'No' answer is
// clicked only when such a question shows.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box);
// the row's Configure button as lib/controlRoom finds it. The window is the last open modal; each field is the first select /
// input after its label text (labels compared without case, ':' and '*').
// Destructive only when the precondition has to be made (Port COM1 saved, then put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';
import { forceCloseModal } from '../../lib/safety';

const CO = 'QA Billing General';
const LABEL = 'Weighing Scale Required';
const ROW = `xpath=(//*[normalize-space(text())="${LABEL}"]/ancestor::*[.//select][1]//select)[1]`;
const CONFIGURE = `xpath=(//div[contains(@class,'row')][./div[normalize-space()="${LABEL}"]]//button[normalize-space()="Configure"])[1]`;
const WIN = '(//ngb-modal-window | //div[contains(@class,"modal") and contains(@class,"show")])[last()]';
const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ:*';
const LOW = 'abcdefghijklmnopqrstuvwxyz';
const FIELD = (label: string) =>
  `xpath=(${WIN}//*[normalize-space(translate(text(),"${UP}","${LOW}"))="${label.toLowerCase()}"]/following::*[self::select or self::input][1])[1]`;
const CLOSE_X = `xpath=(${WIN}//*[self::button or self::a or self::span or self::i][contains(@class,"close") or @aria-label="Close" or normalize-space()="×" or normalize-space()="Close"])[1]`;
const SAVE = `xpath=(${WIN}//button[normalize-space()="Save"])[1]`;

async function fieldValue(app: App, label: string): Promise<string> {
  await app.assertVisible(FIELD(label), { note: `field '${label}'` });
  return app.page.locator(FIELD(label)).first().evaluate((e) =>
    e instanceof HTMLSelectElement ? (e.options[e.selectedIndex]?.text ?? '').trim() : (e as HTMLInputElement).value.trim());
}

async function setField(app: App, label: string, value: string): Promise<void> {
  const isSelect = await app.page.locator(FIELD(label)).first().evaluate((e) => e instanceof HTMLSelectElement);
  if (isSelect) await app.select(FIELD(label), value, { note: `${label}: ${value}` });
  else await app.fill(FIELD(label), value, { note: `${label}: ${value}` });
}

/** Control Room > search 'Weighing' > Configure on 'Weighing Scale Required'; the window is open. */
async function openWindow(app: App): Promise<void> {
  await ui.openControlRoom(app);
  await ui.search(app, 'Weighing');
  await app.click(CONFIGURE, { note: `Configure on '${LABEL}'` });
  await app.waitText('Weighing Scale Configuration');
}

/** Save in the window; returns once the app answered the PortSettingSave call. */
async function save(app: App): Promise<void> {
  const answer = app.page.waitForResponse((r) => /PortSettingSave/i.test(r.url()), { timeout: 30000 });
  await app.click(SAVE, { note: 'Save' });
  const res = await answer;
  expect(res.ok(), `the app accepted the save (HTTP ${res.status()})`).toBe(true);
  await app.sleep(2);
}

async function closeWindow(app: App): Promise<void> {
  if (await app.page.locator(CLOSE_X).first().isVisible().catch(() => false)) await app.click(CLOSE_X, { note: 'X: close the window' });
  await app.sleep(1);
}

async function leave(app: App): Promise<void> {
  await forceCloseModal(app.page);
  await app.press('Escape', { note: 'Esc: leave the Control Room' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

const NO_BTN = 'xpath=(//ngb-modal-window//button[normalize-space()="No"])[last()]';

test('Cancel/close on Weighing Scale Configuration does not save changed port values',
  { tag: ['@TC_GRBI_096', '@p3', '@company', '@weighing'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_096', createsData: true });
  let ownPort = '';
  let madeCom1 = false;
  let putBack = false;
  let watching = false;
  const saves: string[] = [];
  app.page.on('request', (r) => { if (watching && /PortSettingSave/i.test(r.url())) saves.push(`${r.method()} ${r.url()}`); });

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(CO);
      await app.ensureSetting(`${LABEL} = Yes`);   // the sheet's step 4 value; put back by the fixture
    });

    await test.step("2. On the Dashboard click the Settings (gear) icon; in the 'Dashboard Setting' window, on the 'Control Room' card click 'Configure'", async () => {
      await ui.openControlRoom(app);
    });

    await test.step("3. In the Control Room search box type 'Weighing'", async () => {
      await ui.search(app, 'Weighing');
    });

    await test.step("4. Row 'Weighing Scale Required': set Action = Yes", async () => {
      await app.assertVisible(ROW, { note: `'${LABEL}' is listed` });
      if (!app.failed) expect(await ui.shown(app.page, ROW), `${LABEL} Action = Yes`).toBe('Yes');
    });

    await test.step("5. Click 'Configure' on that row (the 'Weighing Scale Configuration' window opens)", async () => {
      await app.click(CONFIGURE, { note: `Configure on '${LABEL}'` });
      await app.waitText('Weighing Scale Configuration');
      if (app.failed) return;
      ownPort = await fieldValue(app, 'Port');
      await app.note(`Port saved for the company: ${ownPort}`);
      if (ownPort !== 'COM1') {
        // precondition "Port COM1 already saved": save COM1 now (put back at the end)
        madeCom1 = true;
        await setField(app, 'Port', 'COM1');
        await save(app);
        await closeWindow(app);
        await app.click(CONFIGURE, { note: `Configure on '${LABEL}' again` });
        await app.waitText('Weighing Scale Configuration');
        expect(await fieldValue(app, 'Port'), 'precondition: Port COM1 is saved').toBe('COM1');
      }
    });

    await test.step('6. Change Port to COM5', async () => {
      if (app.failed) return;
      watching = true;
      await setField(app, 'Port', 'COM5');
    });

    await test.step("7. Click close (X) without clicking Save; if a 'Save Changes ?' question appears answer No", async () => {
      await app.click(CLOSE_X, { note: 'X: close the window (no Save)' });
      await app.sleep(1);
      await app.click(NO_BTN, { optional: true, insideModal: true, note: "No (only if 'Save Changes ?' is asked)" });
      await app.sleep(1);
    });

    await test.step('8. Click Configure again', async () => {
      await app.click(CONFIGURE, { note: `Configure on '${LABEL}' again` });
      await app.waitText('Weighing Scale Configuration');
    });

    await test.step('9. Read Port', async () => {
      if (app.failed) return;
      await app.screenshot('TC_GRBI_096_reopened');
      const port = await fieldValue(app, 'Port');
      await app.note(`reopened: Port = ${port}`);
      expect.soft(port, 'Port still shows COM1').toBe('COM1');
      expect.soft(saves, 'COM5 is not stored (no PortSettingSave call after COM5 was picked)').toEqual([]);
      watching = false;
      if (madeCom1) {
        await setField(app, 'Port', ownPort);
        await save(app);
        putBack = true;
      }
      await closeWindow(app);
      await leave(app);
    });
  } finally {
    await app.cleanup(async () => {
      watching = false;
      if (madeCom1 && !putBack && ownPort) {
        // the company had another port saved: save it back
        await leave(app);
        await openWindow(app);
        await setField(app, 'Port', ownPort);
        await save(app);
        await closeWindow(app);
        await leave(app);
      }
      await os.home(app);
    });
  }
});
