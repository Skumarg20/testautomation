// TC_GRBI_139: Multi unit sale configuration lists all its rows with the documented default values   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Grocery (Supermarket, business type 17), multi unit settings untouched. Its QA baseline of 'Multi Unit Required In
// Sale' is Yes (backend/knowledge/control_room.yaml), so the sheet's "= Yes" holds without changing anything.
// 'Multi Unit Required In Sale' is a ONE-WAY setting: it is only READ (app.assertSetting), never selected; only the Configure button
// next to it is clicked.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box);
// the row's Configure button and the Configure window's fields as lib/controlRoom reads them (CONFIG_FIELDS_JS of lib/js: the
// selects of the last open modal with the text beside them). Labels and defaults: sheet (ControlRoomDesignData.cs:1256-1265,
// registry 2321/2323/2324). Values are compared ignoring case and spaces ('Unit1' = 'Unit 1', '1st unit' = '1st Unit').
// Test data: none. Not destructive: nothing is changed or saved (the window is closed with its X).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';
import { CONFIG_FIELDS_JS } from '../../lib/js';
import { normLabel } from '../../lib/controlRoom';
import { forceCloseModal } from '../../lib/safety';

const CO = 'QA Grocery';
const PARENT = 'Multi Unit Required In Sale';
const CONFIGURE_OF = (label: string) =>
  `xpath=(//div[contains(@class,'row')][./div[normalize-space()="${label}"]]//button[normalize-space()="Configure"])[1]`;
const ROWS = [
  'No. of unit required ?', 'Set Unitwise Sales/Purchase rate?', 'Set default purchase & sales unit?', 'Calculate volume discount in',
  'Stock report unit', 'Enter conversion factor at billing', 'Rate in Unit in Sale?', 'First Wait in Unit',
];
const DEFAULTS: Record<string, string> = {
  'No. of unit required ?': '2',
  'Calculate volume discount in': '1st unit',
  'Stock report unit': 'Default',
  'Enter conversion factor at billing': 'Yes',
  'First Wait in Unit': 'Unit1',
};
const flat = (s: string | undefined) => String(s ?? '').toLowerCase().replace(/\s+/g, '');

interface CfgField { css: string; tag: string; label: string; value: string; options: string[] }

function field(fields: CfgField[], label: string): CfgField | undefined {
  const want = normLabel(label);
  return fields.find((f) => normLabel(f.label) === want) ?? fields.find((f) => normLabel(f.label).includes(want));
}

test('Multi unit sale configuration lists all its rows with the documented default values',
  { tag: ['@TC_GRBI_139', '@p3', '@company', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_139', createsData: false });
  let fields: CfgField[] = [];

  await test.step("1. Open Dashboard > Settings icon > Control Room > Configure, search 'Multi Unit'", async () => {
    await app.useCompany(CO);
    await ui.openControlRoom(app);
    await ui.search(app, 'Multi Unit');
  });

  await test.step('2. Multi Unit Required In Sale = Yes, click Configure', async () => {
    // precondition, read on the screen only (one-way setting: never selected)
    const row = `xpath=(//*[normalize-space(text())="${PARENT}"]/ancestor::*[.//select][1]//select)[1]`;
    await app.assertVisible(row, { note: `'${PARENT}' is listed` });
    expect(await ui.shown(app.page, row), `${PARENT} = Yes in ${CO}`).toBe('Yes');
    await app.click(CONFIGURE_OF(PARENT), { note: `Configure next to '${PARENT}'` });
  });

  await test.step('3. Read every row and its value', async () => {
    for (let k = 0; k < 20 && !fields.length; k++) {
      const info = (await app.page.evaluate(CONFIG_FIELDS_JS)) as { fields?: CfgField[] } | null;
      fields = info?.fields ?? [];
      if (!fields.length) await app.page.waitForTimeout(250);
    }
    await app.note(`Multi unit sale configuration: ${fields.map((f) => `${f.label} = ${f.value} [${f.tag}]`).join(' | ')}`);
    await app.screenshot('TC_GRBI_139');
    for (const label of ROWS) {
      const f = field(fields, label);
      expect.soft(f, `row '${label}' is listed`).toBeTruthy();
      expect.soft(f?.tag, `row '${label}' has a dropdown`).toBe('select');
    }
    for (const [label, value] of Object.entries(DEFAULTS)) {
      expect.soft(flat(field(fields, label)?.value), `default ${label} = ${value}`).toBe(flat(value));
    }
  });

  await test.step('4. Close without saving', async () => {
    if (!(await forceCloseModal(app.page))) await app.press('Escape', { note: 'Esc: close the Configure window' });
    await app.sleep(1);
    await app.press('Escape', { note: 'Esc: leave the Control Room' });
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
    await app.sleep(2);
    await app.assertSetting(`${PARENT} = Yes`, { note: 'still Yes: nothing was saved' });
  });

  await os.home(app);
});
