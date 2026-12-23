// TC_MCAU_007: Default Billing Rate has the trade value 5 for types 2, 12 and 19   (P3)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Mobile Trade (type 12), QA Computer Hardware (type 19) and QA Automobile (type 2) - the QA companies the sheet
// names, read only (a freshly created company per run is not made: see the sheet's "for a true default check" note; the QA
// baseline in backend/knowledge/control_room.yaml is A-Rate in all three).
// Stored value 5 = 'A-Rate': the 5th option of select#ddl4113 in the live crawl (sheet ref, backend/config/control_room.json).
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box;
// Esc with nothing changed leaves without an alert, live 14-Dec-2026). The row's select is found by its exact label
// 'Default Billing Rate' (not '... In Store Transfer' / '... for Counter Sale').
// Test data: none. Not destructive: nothing is changed or saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const LABEL = 'Default Billing Rate';
const ROW = `xpath=(//*[normalize-space(text())="${LABEL}"]/ancestor::*[.//select][1]//select)[1]`;
// the sheet: "Cost, Extra+Cost, M.R.P., Purchase Rate, A-Rate, B-Rate ... H-Rate"
const ORDER = ['Cost', 'Extra+Cost', 'M.R.P.', 'Purchase Rate', 'A-Rate', 'B-Rate', 'C-Rate', 'D-Rate', 'E-Rate', 'F-Rate', 'G-Rate', 'H-Rate'];

async function readRow(app: App): Promise<{ value: string; options: string[] }> {
  await app.assertVisible(ROW, { note: `'${LABEL}' is listed` });
  const value = await ui.shown(app.page, ROW);
  const options = await app.page.locator(ROW).first().evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim()));
  return { value, options };
}

async function leave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: leave the Control Room' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

/** Steps 2-7 in another company. */
async function repeatIn(app: App, co: string): Promise<void> {
  await app.useCompany(co, { noBaseline: true });
  await ui.openControlRoom(app);
  await ui.search(app, LABEL);
  const r = await readRow(app);
  await app.note(`${co}: ${LABEL} = ${r.value}; options ${r.options.join(' | ')}`);
  expect.soft(r.value, `${co}: Default Billing Rate = 'A-Rate' (stored value 5)`).toBe('A-Rate');
  expect.soft(r.options, `${co}: options in the documented order`).toEqual(ORDER);
  await leave(app);
}

test('Default Billing Rate has the trade value 5 for types 2, 12 and 19',
  { tag: ['@TC_MCAU_007', '@p3', '@company', '@trade-defaults'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_007', createsData: false });
  let first = { value: '', options: [] as string[] };

  await test.step('1. Log in and open QA Mobile Trade', async () => {
    await app.useCompany('QA Mobile Trade');
  });

  await test.step("2-3. Click the Settings (gear) icon on the dashboard; the 'Dashboard Setting' window opens; on the 'Control Room' row click 'Configure'; the 'Control Room' window opens", async () => {
    await ui.openControlRoom(app);
  });

  await test.step("4. Type 'Default Billing Rate' in the Control Room search bar", async () => {
    await ui.search(app, 'Default Billing Rate');
  });

  await test.step("5. Read the selected label in 'Default Billing Rate'", async () => {
    first = await readRow(app);
    expect.soft(first.value, "QA Mobile Trade: Default Billing Rate = 'A-Rate' (stored value 5)").toBe('A-Rate');
  });

  await test.step('6. Open the dropdown and read the option order', async () => {
    await app.note(`QA Mobile Trade options: ${first.options.join(' | ')}`);
    expect.soft(first.options, 'Options in order: Cost, Extra+Cost, M.R.P., Purchase Rate, A-Rate, B-Rate ... H-Rate').toEqual(ORDER);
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
