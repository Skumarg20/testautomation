// TC_MCAU_006: Serial Wise Rate defaults to No and Discount parameter wise defaults to No (Yes only in Garment)   (P3)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Mobile Trade (type 12), QA Computer Hardware (type 19), QA Automobile (type 2) and QA Garment (type 8) for the
// Garment comparison - the QA companies the sheet names, read only (a freshly created company per run is not made: see the
// sheet's "for a true default check" note). The optional Garment step is done: expected result 3 needs it.
// 'Parameters wise Inventory' is Yes in all four (QA baseline, backend/knowledge/control_room.yaml), so its Configure button is
// there; the button is only clicked, the setting is never changed.
// KB: registry 4445 Serial Wise Rate F for every type; 4339 Discount parameter wise T only for type 8 (Garment). The QA baseline
// agrees for Discount parameter wise (No / No / No, Garment Yes). expect.soft: every company is read.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box);
// the row's Configure button and the Configure window's fields as lib/controlRoom reads them (CONFIG_FIELDS_JS of lib/js:
// the selects of the last open modal with the text beside them). The window is closed with its X (nothing saved).
// Test data: none. Not destructive: nothing is changed or saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';
import { CONFIG_FIELDS_JS } from '../../lib/js';
import { normLabel } from '../../lib/controlRoom';
import { forceCloseModal } from '../../lib/safety';

const PARENT = 'Parameters wise Inventory';
const CONFIGURE_OF = (label: string) =>
  `xpath=(//div[contains(@class,'row')][./div[normalize-space()="${label}"]]//button[normalize-space()="Configure"])[1]`;

interface CfgField { css: string; tag: string; label: string; value: string; options: string[] }

/** The fields of the open Configure window (waits up to 5 s for it). */
async function configFields(app: App): Promise<CfgField[]> {
  for (let k = 0; k < 20; k++) {
    const info = (await app.page.evaluate(CONFIG_FIELDS_JS)) as { title?: string; fields?: CfgField[] } | null;
    if (info?.fields?.length) return info.fields;
    await app.page.waitForTimeout(250);
  }
  throw new Error(`the '${PARENT}' Configure window did not open (no settings in a popup)`);
}

function field(fields: CfgField[], label: string): CfgField | undefined {
  const want = normLabel(label);
  return fields.find((f) => normLabel(f.label) === want) ?? fields.find((f) => normLabel(f.label).includes(want));
}

async function leave(app: App): Promise<void> {
  if (!(await forceCloseModal(app.page))) await app.press('Escape', { note: 'Esc: close the Configure window' });
  await app.sleep(1);
  await app.press('Escape', { note: 'Esc: leave the Control Room' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

/** Read the two children in the open Configure window and check them against `want` (label -> value). */
async function readChildren(app: App, co: string, want: Record<string, string>): Promise<void> {
  const fields = await configFields(app);
  await app.note(`${co}: ${PARENT} > Configure lists ${fields.map((f) => `${f.label} = ${f.value}`).join(' | ')}`);
  for (const [label, value] of Object.entries(want)) {
    const f = field(fields, label);
    expect.soft(f, `${co}: '${label}' is inside the '${PARENT}' Configure list`).toBeTruthy();
    expect.soft(f?.value, `${co}: '${label}' = ${value}`).toBe(value);
  }
}

const NO_NO = { 'Serial Wise Rate': 'No', 'Discount parameter wise': 'No' };

/** Steps 2-7 in another company. */
async function repeatIn(app: App, co: string, want: Record<string, string>): Promise<void> {
  await app.useCompany(co, { noBaseline: true });
  await ui.openControlRoom(app);
  await ui.search(app, 'Parameter');
  await app.click(CONFIGURE_OF(PARENT), { note: `Configure next to '${PARENT}'` });
  await readChildren(app, co, want);
  await leave(app);
}

test('Serial Wise Rate defaults to No and Discount parameter wise defaults to No (Yes only in Garment)',
  { tag: ['@TC_MCAU_006', '@p3', '@company', '@trade-defaults'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_006', createsData: false });
  const CO = 'QA Mobile Trade';

  await test.step('1. Log in and open QA Mobile Trade', async () => {
    await app.useCompany(CO);
  });

  await test.step("2-3. Click the Settings (gear) icon on the dashboard; the 'Dashboard Setting' window opens; on the 'Control Room' row click 'Configure'; the 'Control Room' window opens", async () => {
    await ui.openControlRoom(app);
  });

  await test.step("4. Type 'Parameter' in the Control Room search bar", async () => {
    await ui.search(app, 'Parameter');
  });

  await test.step("5. Click 'Configure' next to 'Parameters wise Inventory'", async () => {
    await app.click(CONFIGURE_OF(PARENT), { note: `Configure next to '${PARENT}'` });
  });

  await test.step("6. Read 'Serial Wise Rate' and 'Discount parameter wise'", async () => {
    await readChildren(app, CO, NO_NO);
  });

  await test.step("7. Press Esc and, if the 'Save Changes' alert appears, choose not to save", async () => {
    await leave(app);
  });

  await test.step('8. Switch company (company selector) to QA Computer Hardware and repeat the Control Room steps', async () => {
    await repeatIn(app, 'QA Computer Hardware', NO_NO);
  });

  await test.step('9. Switch to QA Automobile and repeat the Control Room steps', async () => {
    await repeatIn(app, 'QA Automobile', NO_NO);
  });

  await test.step('10. Optionally repeat in QA Garment', async () => {
    // Expected 3: in a Garment company 'Discount parameter wise' = Yes (Serial Wise Rate is not stated for Garment: only noted)
    await repeatIn(app, 'QA Garment', { 'Discount parameter wise': 'Yes' });
  });

  await os.home(app);
});
