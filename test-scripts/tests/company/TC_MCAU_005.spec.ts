// TC_MCAU_005: Item merge in purchase and Item merge in sale default to Yes for types 2, 12 and 19   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Mobile Trade (type 12), QA Computer Hardware (type 19) and QA Automobile (type 2) - the QA companies the sheet
// names, read only (a freshly created company per run is not made: see the sheet's "for a true default check" note).
// 'Parameters wise Inventory' is Yes in all three (QA baseline, backend/knowledge/control_room.yaml), so its Configure button is
// there; the button is only clicked, the setting is never changed.
// QUESTION: the sheet expects Yes / Yes (KB registry 4341 / 4342) but its own note says the live checks of 18-Nov-2026 found
// No / No in 'Mobile Trade' and in a fresh QA Automobile. The sheet's value Yes is asserted (expect.soft: every company is read).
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
const CHILDREN = ['Item merge in purchase', 'Item merge in sale'];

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

/** Read the two children in the open Configure window and check them. */
async function readChildren(app: App, co: string): Promise<void> {
  const fields = await configFields(app);
  await app.note(`${co}: ${PARENT} > Configure lists ${fields.map((f) => `${f.label} = ${f.value}`).join(' | ')}`);
  for (const label of CHILDREN) {
    const f = field(fields, label);
    expect.soft(f, `${co}: '${label}' is inside the '${PARENT}' Configure list`).toBeTruthy();
    expect.soft(f?.value, `${co}: '${label}' = Yes (KB default)`).toBe('Yes');
  }
}

/** Steps 2-7 in another company. */
async function repeatIn(app: App, co: string): Promise<void> {
  await app.useCompany(co, { noBaseline: true });
  await ui.openControlRoom(app);
  await ui.search(app, 'Parameter');
  await app.click(CONFIGURE_OF(PARENT), { note: `Configure next to '${PARENT}'` });
  await readChildren(app, co);
  await leave(app);
}

test('Item merge in purchase and Item merge in sale default to Yes for types 2, 12 and 19',
  { tag: ['@TC_MCAU_005', '@p2', '@company', '@trade-defaults'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_005', createsData: false });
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

  await test.step("6. In the child settings read 'Item merge in purchase' and 'Item merge in sale'", async () => {
    await readChildren(app, CO);
  });

  await test.step("7. Press Esc and, if the 'Save Changes' alert appears, choose not to save", async () => {
    await leave(app);
  });

  await test.step('8. Switch company (company selector) to QA Computer Hardware and repeat the Control Room steps', async () => {
    await repeatIn(app, 'QA Computer Hardware');
  });

  await test.step('9. Switch to QA Automobile and repeat the Control Room steps', async () => {
    await repeatIn(app, 'QA Automobile');
  });

  await os.home(app);
});
