// TC_GRBI_092: 'Weighing Scale Required' = Yes enables Configure, which opens the Weighing Scale Configuration window   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (Billing [General], business type 3).
// Setting: 'Weighing Scale Required' = Yes is made sure in step 1 (app.ensureSetting: journaled; the fixture puts the company's own
// value back after the test, also when it stops half way). Step 4 then reads Yes on the Control Room screen.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box);
// the row's Configure button as lib/controlRoom finds it. The window (newmarg-webangular20 ReadPortSetting.ts:52-146) is the last
// open modal; each field is the first select / input after its label text (labels compared without case, ':' and '*').
// The 'Download Exe.' link is only looked at, never clicked. Close (X): nothing is saved (no PortSettingSave call).
// Test data: none. Not destructive (the setting is put back by the fixture).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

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
const DOWNLOAD = `xpath=(${WIN}//a[contains(normalize-space(),"Download Exe")])[1]`;
const FIELDS = ['Port', 'Baud rate', 'Data bits', 'Parity', 'Stop bits', 'Start', 'Length', 'Separator', 'Barcode width',
  'Value with separator', 'Divide barcode quantity'];

async function leave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: leave the Control Room' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

test("'Weighing Scale Required' = Yes enables Configure, which opens the Weighing Scale Configuration window",
  { tag: ['@TC_GRBI_092', '@p2', '@company', '@weighing'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_092', createsData: false });
  const saves: string[] = [];
  app.page.on('request', (r) => { if (/PortSettingSave/i.test(r.url())) saves.push(r.url()); });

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
    expect(await ui.shown(app.page, ROW), `${LABEL} Action = Yes`).toBe('Yes');
  });

  await test.step("5. Click 'Configure' on that row (the 'Weighing Scale Configuration' window opens)", async () => {
    await app.click(CONFIGURE, { note: `Configure on '${LABEL}'` });
    await app.waitText('Weighing Scale Configuration');
    await app.assertText('Weighing Scale Configuration', { note: "'Weighing Scale Configuration' window opens" });
  });

  await test.step('6. Read the field labels of the window', async () => {
    await app.screenshot('TC_GRBI_092_window');
    for (const f of FIELDS) await app.assertVisible(FIELD(f), { note: `field '${f}' is in the window` });
  });

  await test.step("7. Look for the 'Download Exe.' link", async () => {
    await app.assertVisible(DOWNLOAD, { note: "a 'Download Exe.' link for the Marg Books Agent setup is shown (not clicked)" });
  });

  await test.step('8. Close the window (X) without saving', async () => {
    await app.click(CLOSE_X, { note: 'X: close the window' });
    await app.sleep(1);
    expect(saves, 'nothing was saved (no PortSettingSave call)').toEqual([]);
    await leave(app);
  });

  await os.home(app);
});
