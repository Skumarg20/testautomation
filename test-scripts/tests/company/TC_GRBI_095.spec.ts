// TC_GRBI_095: Saved weighing scale port settings are reloaded when the configuration window is reopened   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (Billing [General], business type 3).
// Setting: 'Weighing Scale Required' = Yes is made sure in step 1 (app.ensureSetting: journaled; the fixture puts the company's own
// value back after the test, also when it stops half way). Step 4 then reads Yes on the Control Room screen.
// Save / reload calls (sheet ref pos-counter-sale.md section 8): POST common/PortSettingSave on Save, GET common/readPortSetting on
// open; step 10 waits for the save call and checks the app accepted it.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box);
// the row's Configure button as lib/controlRoom finds it. The window is the last open modal; each field is the first select /
// input after its label text (labels compared without case, ':' and '*'); a select is set by its caption, an input is filled.
// Destructive: saves the company's port settings. The four values the case changes are read before (step 5) and saved back in
// step 13; the clean-up block saves them back too when the test stops after step 10.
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
const NEW: [string, string][] = [['Port', 'COM3'], ['Baud rate', '4800'], ['Separator', '@'], ['Divide barcode quantity', '1000']];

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

test('Saved weighing scale port settings are reloaded when the configuration window is reopened',
  { tag: ['@TC_GRBI_095', '@p2', '@company', '@weighing'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_095', createsData: true });
  const old: [string, string][] = [];
  let saved = false;
  let putBack = false;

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
      if (!app.failed) for (const [f] of NEW) old.push([f, await fieldValue(app, f)]);
      await app.note(`values before the case: ${old.map(([f, v]) => `${f} = ${v}`).join(', ')}`);
    });

    await test.step('6. Port: COM3', async () => {
      if (!app.failed) await setField(app, 'Port', 'COM3');
    });

    await test.step('7. Baud rate: 4800', async () => {
      if (!app.failed) await setField(app, 'Baud rate', '4800');
    });

    await test.step('8. Separator: @', async () => {
      if (!app.failed) await setField(app, 'Separator', '@');
    });

    await test.step('9. Divide barcode quantity: 1000', async () => {
      if (!app.failed) await setField(app, 'Divide barcode quantity', '1000');
    });

    await test.step('10. Click Save', async () => {
      if (!app.failed) {
        saved = true;
        await save(app);
      }
    });

    await test.step('11. Close the window, then click Configure again', async () => {
      await closeWindow(app);
      await app.click(CONFIGURE, { note: `Configure on '${LABEL}' again` });
      await app.waitText('Weighing Scale Configuration');
    });

    await test.step('12. Read the fields', async () => {
      if (app.failed) return;
      await app.screenshot('TC_GRBI_095_reopened');
      for (const [f, want] of NEW) {
        const v = await fieldValue(app, f);
        await app.note(`reopened: ${f} = ${v}`);
        expect.soft(v, `the reopened window shows ${f} ${want}`).toBe(want);
      }
    });

    await test.step('13. Put back the old values and Save', async () => {
      if (app.failed) return;
      for (const [f, v] of old) await setField(app, f, v);
      await save(app);
      putBack = true;
      await closeWindow(app);
      await leave(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (saved && !putBack && old.length) {
        // the test stopped after Save: save the company's own values back
        await leave(app);
        await openWindow(app);
        for (const [f, v] of old) await setField(app, f, v);
        await save(app);
        await closeWindow(app);
        await leave(app);
      }
      await os.home(app);
    });
  }
});
