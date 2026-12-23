// TC_MCAU_011: Multi Unit Required In Sale defaults to No for Mobile and Computer Hardware, Yes for Automobile   (P2)
// Source: test-cases/trades/trade_mobile_computer_auto.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Mobile Trade (type 12), QA Computer Hardware (type 19) and QA Automobile (type 2) - the QA companies the sheet
// names, read only (a freshly created company per run is not made: see the sheet's "for a true default check" note).
// 'Multi Unit Required In Sale' is a one-way setting: it is only READ here, never selected or changed.
// QUESTION: the sheet expects Automobile = Yes (KB registry 2303), but its own note says the live check of 18-Nov-2026 found No
// in a fresh QA Automobile, and the QA baseline (backend/knowledge/control_room.yaml) is No. The sheet's value Yes is asserted.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box;
// Esc with nothing changed leaves without an alert, live 14-Dec-2026). The row's select is found by its label
// (select#ddl453 in the 9-Dec-2026 crawl, backend/config/control_room.json).
// Test data: none. Not destructive: nothing is changed or saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const LABEL = 'Multi Unit Required In Sale';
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

test('Multi Unit Required In Sale defaults to No for Mobile and Computer Hardware, Yes for Automobile',
  { tag: ['@TC_MCAU_011', '@p2', '@company', '@trade-defaults'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_011', createsData: false });

  await test.step('1. Log in and open QA Mobile Trade', async () => {
    await app.useCompany('QA Mobile Trade');
  });

  await test.step("2-3. Click the Settings (gear) icon on the dashboard; the 'Dashboard Setting' window opens; on the 'Control Room' row click 'Configure'; the 'Control Room' window opens", async () => {
    await ui.openControlRoom(app);
  });

  await test.step("4. Type 'Multi Unit Required In Sale' in the Control Room search bar", async () => {
    await ui.search(app, 'Multi Unit Required In Sale');
  });

  await test.step("5. Read the value shown for 'Multi Unit Required In Sale'", async () => {
    const v = await readRow(app);
    expect.soft(v, 'QA Mobile Trade: Multi Unit Required In Sale = No').toBe('No');
  });

  await test.step("6. Press Esc and, if the 'Save Changes' alert appears, choose not to save", async () => {
    await leave(app);
  });

  await test.step('7. Switch company (company selector) to QA Computer Hardware and repeat the Control Room steps', async () => {
    expect.soft(await repeatIn(app, 'QA Computer Hardware'), 'QA Computer Hardware: Multi Unit Required In Sale = No').toBe('No');
  });

  await test.step('8. Switch to QA Automobile and repeat the Control Room steps', async () => {
    // QUESTION: live 18-Nov-2026 found No here; the sheet (KB default) says Yes - the sheet's value is asserted
    expect.soft(await repeatIn(app, 'QA Automobile'), 'QA Automobile: Multi Unit Required In Sale = Yes (KB default)').toBe('Yes');
  });

  await os.home(app);
});
