// TC_MCAU_008: Salt Master is off by default in Mobile, Computer Hardware and Automobile companies   (P3)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Mobile Trade (type 12), QA Computer Hardware (type 19), QA Automobile (type 2) and QA Chemist (type 5) for the
// comparison - the QA companies the sheet names, read only (a freshly created company per run is not made: see the sheet's
// "for a true default check" note; the QA baseline in backend/knowledge/control_room.yaml is Salt Master No / No / No, Chemist Yes).
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box;
// Esc with nothing changed leaves without an alert, live 14-Dec-2026). The row's select is found by its label
// (select#ddl10005 in the 9-Dec-2026 crawl, backend/config/control_room.json).
// Test data: none. Not destructive: nothing is changed or saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const LABEL = 'Salt Master';
const ROW = `xpath=(//*[normalize-space(text())="${LABEL}"]/ancestor::*[.//select][1]//select)[1]`;

async function readRow(app: App): Promise<string> {
  await app.assertVisible(ROW, { note: `'${LABEL}' is listed` });
  return ui.shown(app.page, ROW);
}

async function leave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: leave the Control Room' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

/** Steps 2-6 in another company: open it, Control Room, search, read, Esc. */
async function repeatIn(app: App, co: string): Promise<string> {
  await app.useCompany(co, { noBaseline: true });
  await ui.openControlRoom(app);
  await ui.search(app, LABEL);
  const v = await readRow(app);
  await app.note(`${co}: ${LABEL} = ${v}`);
  await leave(app);
  return v;
}

test('Salt Master is off by default in Mobile, Computer Hardware and Automobile companies',
  { tag: ['@TC_MCAU_008', '@p3', '@company', '@trade-defaults'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_008', createsData: false });

  await test.step('1. Log in and open QA Mobile Trade', async () => {
    await app.useCompany('QA Mobile Trade');
  });

  await test.step("2-3. Click the Settings (gear) icon on the dashboard; the 'Dashboard Setting' window opens; on the 'Control Room' row click 'Configure'; the 'Control Room' window opens", async () => {
    await ui.openControlRoom(app);
  });

  await test.step("4. Type 'Salt Master' in the Control Room search bar", async () => {
    await ui.search(app, 'Salt Master');
  });

  await test.step("5. Read the value shown for 'Salt Master'", async () => {
    const v = await readRow(app);
    expect.soft(v, "'Salt Master' = No in QA Mobile Trade").toBe('No');
  });

  await test.step("6. Press Esc and, if the 'Save Changes' alert appears, choose not to save", async () => {
    await leave(app);
  });

  await test.step('7. Switch company (company selector) to QA Computer Hardware and repeat the Control Room steps', async () => {
    expect.soft(await repeatIn(app, 'QA Computer Hardware'), "'Salt Master' = No in QA Computer Hardware").toBe('No');
  });

  await test.step('8. Switch to QA Automobile and repeat the Control Room steps', async () => {
    expect.soft(await repeatIn(app, 'QA Automobile'), "'Salt Master' = No in QA Automobile").toBe('No');
  });

  await test.step('9. Repeat in QA Chemist', async () => {
    expect.soft(await repeatIn(app, 'QA Chemist'), "'Salt Master' = Yes in QA Chemist").toBe('Yes');
  });

  await os.home(app);
});
