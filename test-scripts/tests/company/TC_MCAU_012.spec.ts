// TC_MCAU_012: Barcode Required defaults to No and offers Parameter wise and Serial wise options   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Mobile Trade (type 12), QA Computer Hardware (type 19) and QA Automobile (type 2) - the QA companies the sheet
// names, read only (a freshly created company per run is not made: see the sheet's "for a true default check" note; the QA
// baseline in backend/knowledge/control_room.yaml is Barcode Required = No in all three).
// 'Barcode Management' is a ONE-WAY setting: its dropdown is never touched (not even select-then-cancel); only the Configure
// button next to it is clicked, as the sheet says.
// QUESTION: Barcode Management is No in these QA companies (QA baseline). If the app shows the Configure button only when it is
// Yes, this case needs a company where it is already Yes; tests never set it. The step then fails at the Configure click.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box);
// the row's Configure button and the Configure window's fields as lib/controlRoom reads them (CONFIG_FIELDS_JS of lib/js).
// Options (sheet; KB StaticDataDal.cs:3142-3150 values 0-5): Master wise, Batch wise, Multiple, No, Parameter wise, Serial wise -
// compared as a set (the 9-Dec-2026 crawl lists them in another order: ... Serial wise, No).
// Test data: none. Not destructive: nothing is changed or saved (the window is closed with its X).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';
import { CONFIG_FIELDS_JS } from '../../lib/js';
import { normLabel } from '../../lib/controlRoom';
import { forceCloseModal } from '../../lib/safety';

const PARENT = 'Barcode Management';
const CHILD = 'Barcode Required';
const CONFIGURE_OF = (label: string) =>
  `xpath=(//div[contains(@class,'row')][./div[normalize-space()="${label}"]]//button[normalize-space()="Configure"])[1]`;
const OPTIONS = ['Master wise', 'Batch wise', 'Multiple', 'No', 'Parameter wise', 'Serial wise'];
const key = (s: string) => s.trim().toLowerCase();

interface CfgField { css: string; tag: string; label: string; value: string; options: string[] }

async function barcodeRequired(app: App): Promise<CfgField> {
  let fields: CfgField[] = [];
  for (let k = 0; k < 20 && !fields.length; k++) {
    const info = (await app.page.evaluate(CONFIG_FIELDS_JS)) as { fields?: CfgField[] } | null;
    fields = info?.fields ?? [];
    if (!fields.length) await app.page.waitForTimeout(250);
  }
  const want = normLabel(CHILD);
  const f = fields.find((x) => normLabel(x.label) === want) ?? fields.find((x) => normLabel(x.label).includes(want));
  if (!f) throw new Error(`no '${CHILD}' in the '${PARENT}' Configure window; fields: ${JSON.stringify(fields.map((x) => x.label))}`);
  return f;
}

async function leave(app: App): Promise<void> {
  if (!(await forceCloseModal(app.page))) await app.press('Escape', { note: 'Esc: close the Configure window' });
  await app.sleep(1);
  await app.press('Escape', { note: 'Esc: leave the Control Room' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

function check(co: string, f: CfgField): void {
  expect.soft(f.value, `${co}: default value of 'Barcode Required' is 'No'`).toBe('No');
  expect.soft([...f.options].map(key).sort(), `${co}: options Master wise, Batch wise, Multiple, No, Parameter wise, Serial wise`)
    .toEqual(OPTIONS.map(key).sort());
}

/** Steps 2-8 in another company. */
async function repeatIn(app: App, co: string): Promise<void> {
  await app.useCompany(co, { noBaseline: true });
  await ui.openControlRoom(app);
  await ui.search(app, 'Barcode');
  await app.click(CONFIGURE_OF(PARENT), { note: `Configure next to '${PARENT}' (the setting itself is not touched)` });
  const f = await barcodeRequired(app);
  await app.note(`${co}: ${CHILD} = ${f.value}; options ${f.options.join(' | ')}`);
  check(co, f);
  await leave(app);
}

test('Barcode Required defaults to No and offers Parameter wise and Serial wise options',
  { tag: ['@TC_MCAU_012', '@p2', '@company', '@trade-defaults', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_012', createsData: false });
  const CO = 'QA Mobile Trade';
  let f: CfgField | null = null;

  await test.step('1. Log in and open QA Mobile Trade', async () => {
    await app.useCompany(CO);
  });

  await test.step("2-3. Click the Settings (gear) icon on the dashboard; the 'Dashboard Setting' window opens; on the 'Control Room' row click 'Configure'; the 'Control Room' window opens", async () => {
    await ui.openControlRoom(app);
  });

  await test.step("4. Type 'Barcode' in the Control Room search bar", async () => {
    await ui.search(app, 'Barcode');
  });

  await test.step("5. Click 'Configure' next to 'Barcode Management'", async () => {
    await app.click(CONFIGURE_OF(PARENT), { note: `Configure next to '${PARENT}' (the setting itself is not touched)` });
  });

  await test.step("6. Read the value of 'Barcode Required'", async () => {
    f = await barcodeRequired(app);
    expect.soft(f.value, `${CO}: default value of 'Barcode Required' is 'No'`).toBe('No');
  });

  await test.step("7. Open the 'Barcode Required' dropdown and read every option", async () => {
    await app.note(`${CO}: ${CHILD} options ${f!.options.join(' | ')}`);
    check(CO, f!);
  });

  await test.step("8. Press Esc and, if the 'Save Changes' alert appears, choose not to save", async () => {
    await leave(app);
  });

  await test.step('9. Switch company (company selector) to QA Computer Hardware and repeat the Control Room steps', async () => {
    await repeatIn(app, 'QA Computer Hardware');
  });

  await test.step('10. Switch to QA Automobile and repeat the Control Room steps', async () => {
    await repeatIn(app, 'QA Automobile');
  });

  await os.home(app);
});
