// TC_GRBI_094: Port list offers COM1 to COM10 and Parity offers values 0 to 4   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (Billing [General], business type 3).
// Expected lists: pos-counter-sale.md section 8 (ReadPortSetting.ts:47-86: port COM1-COM10, parity 0-4), as the sheet says.
// Parity: the option VALUES are compared with 0-4 (an Angular [ngValue] value attribute reads '<index>: <value>', so the part
// after ': ' is taken); the option captions are only noted.
// Setting: 'Weighing Scale Required' = Yes is made sure in step 1 (app.ensureSetting: journaled; the fixture puts the company's own
// value back after the test, also when it stops half way). Step 4 then reads Yes on the Control Room screen.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box);
// the row's Configure button as lib/controlRoom finds it. The window is the last open modal; each field is the first select
// after its label text (labels compared without case, ':' and '*'). Close (X): nothing is saved.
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

/** The options of a select field: caption and value attribute. */
async function options(app: App, label: string): Promise<{ t: string; v: string }[]> {
  await app.assertVisible(FIELD(label), { note: `field '${label}'` });
  // the list of a native dropdown is read from its options (no click: Esc to close it would close the window, an ngb modal)
  const got = await app.page.locator(FIELD(label)).first().evaluate((e) =>
    e instanceof HTMLSelectElement ? [...e.options].map((o) => ({ t: o.text.trim(), v: o.value.trim() })) : null);
  if (!got) throw new Error(`the ${label} field is not a dropdown (select)`);
  return got;
}

async function leave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: leave the Control Room' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

test('Port list offers COM1 to COM10 and Parity offers values 0 to 4',
  { tag: ['@TC_GRBI_094', '@p3', '@company', '@weighing'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_094', createsData: false });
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

  await test.step('6. Open the Port dropdown and count the options', async () => {
    const port = await options(app, 'Port');
    await app.note(`Port options: ${port.map((o) => o.t).join(' | ')}`);
    expect.soft(port.map((o) => o.t), 'Port lists exactly COM1 ... COM10 (10 options)')
      .toEqual(Array.from({ length: 10 }, (_, k) => `COM${k + 1}`));
  });

  await test.step('7. Open the Parity dropdown and count the options', async () => {
    const parity = await options(app, 'Parity');
    await app.note(`Parity options: ${parity.map((o) => `${o.t} (${o.v})`).join(' | ')}`);
    expect.soft(parity.length, 'Parity lists 5 options').toBe(5);
    expect.soft(parity.map((o) => o.v.replace(/^\d+:\s*/, '').replace(/^'|'$/g, '')), 'Parity values 0-4').toEqual(['0', '1', '2', '3', '4']);
  });

  await test.step('8. Close without saving', async () => {
    await app.click(CLOSE_X, { note: 'X: close the window' });
    await app.sleep(1);
    expect(saves, 'nothing was saved (no PortSettingSave call)').toEqual([]);
    await leave(app);
  });

  await os.home(app);
});
