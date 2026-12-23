// TC_MCAU_013: Pharmacy-only settings stay off in types 2, 12 and 19 (Doctor, Patient, Prescription, Narco)   (P3)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Mobile Trade (type 12), QA Computer Hardware (type 19) and QA Automobile (type 2) - the QA companies the sheet
// names, read only (a freshly created company per run is not made: see the sheet's "for a true default check" note; the QA
// baseline in backend/knowledge/control_room.yaml is No for all four settings in all three companies).
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box;
// Esc with nothing changed leaves without an alert, live 14-Dec-2026). Each row's select is found by its exact label
// (9-Dec-2026 crawl: Doctor Master ddl383, Patient Master ddl382, Prescription Master ddl384, Narco/Sch-H ... ddl206).
// Test data: none. Not destructive: nothing is changed or saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const ROW = (label: string) => `xpath=(//*[normalize-space(text())="${label}"]/ancestor::*[.//select][1]//select)[1]`;
// [search word, row label] as in the sheet steps 4-8
const CHECKS: [string, string][] = [
  ['Doctor', 'Doctor Master'],
  ['Patient', 'Patient Master'],
  ['Prescription', 'Prescription Master'],
  ['Narco', 'Narco/Sch-H Item Billing Required?'],
];

async function readRow(app: App, label: string): Promise<string> {
  await app.assertVisible(ROW(label), { note: `'${label}' is listed` });
  return ui.shown(app.page, ROW(label));
}

async function searchAndCheck(app: App, co: string, find: string, label: string): Promise<void> {
  await ui.search(app, find);
  const v = await readRow(app, label);
  await app.note(`${co}: ${label} = ${v}`);
  expect.soft(v, `${co}: '${label}' = No`).toBe('No');
}

async function leave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: leave the Control Room' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

/** Steps 2-9 in another company. */
async function repeatIn(app: App, co: string): Promise<void> {
  await app.useCompany(co, { noBaseline: true });
  await ui.openControlRoom(app);
  for (const [find, label] of CHECKS) await searchAndCheck(app, co, find, label);
  await leave(app);
}

test('Pharmacy-only settings stay off in types 2, 12 and 19 (Doctor, Patient, Prescription, Narco)',
  { tag: ['@TC_MCAU_013', '@p3', '@company', '@trade-defaults'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_013', createsData: false });
  const CO = 'QA Mobile Trade';

  await test.step('1. Log in and open QA Mobile Trade', async () => {
    await app.useCompany(CO);
  });

  await test.step("2-3. Click the Settings (gear) icon on the dashboard; the 'Dashboard Setting' window opens; on the 'Control Room' row click 'Configure'; the 'Control Room' window opens", async () => {
    await ui.openControlRoom(app);
  });

  await test.step("4-5. Type 'Doctor' in the Control Room search bar; read 'Doctor Master'", async () => {
    await searchAndCheck(app, CO, 'Doctor', 'Doctor Master');
  });

  await test.step("6. Search 'Patient' and read 'Patient Master'", async () => {
    await searchAndCheck(app, CO, 'Patient', 'Patient Master');
  });

  await test.step("7. Search 'Prescription' and read 'Prescription Master'", async () => {
    await searchAndCheck(app, CO, 'Prescription', 'Prescription Master');
  });

  await test.step("8. Search 'Narco' and read 'Narco/Sch-H Item Billing Required?'", async () => {
    await searchAndCheck(app, CO, 'Narco', 'Narco/Sch-H Item Billing Required?');
  });

  await test.step("9. Press Esc and, if the 'Save Changes' alert appears, choose not to save", async () => {
    await leave(app);
  });

  await test.step('10. Switch company (company selector) to QA Computer Hardware and repeat the Control Room steps', async () => {
    await repeatIn(app, 'QA Computer Hardware');
  });

  await test.step('11. Switch to QA Automobile and repeat the Control Room steps', async () => {
    await repeatIn(app, 'QA Automobile');
  });

  await os.home(app);
});
