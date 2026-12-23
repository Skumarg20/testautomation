// TC_GRBI_138: 'Multi Unit Required In Sale' defaults Yes in a Supermarket company and No in a Billing company   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Grocery (business type 17) and QA Billing General (business type 3), as the sheet names them; multi unit
// settings never changed by the tests (the QA baseline in backend/knowledge/control_room.yaml is Yes / No, as expected).
// 'Multi Unit Required In Sale' is a ONE-WAY setting: it is only READ here, never selected or changed.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box;
// Esc with nothing changed leaves without an alert, live 14-Dec-2026). The row's select is found by its exact label
// (select#ddl453 in the 9-Dec-2026 crawl).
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

test("'Multi Unit Required In Sale' defaults Yes in a Supermarket company and No in a Billing company",
  { tag: ['@TC_GRBI_138', '@p2', '@company', '@multi-unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_138', createsData: false });

  await test.step('1. Open QA Grocery', async () => {
    await app.useCompany('QA Grocery');
  });

  await test.step("2. Open Dashboard > Settings icon > Control Room > Configure, search 'Multi Unit'", async () => {
    await ui.openControlRoom(app);
    await ui.search(app, 'Multi Unit');
  });

  await test.step("3. Read 'Multi Unit Required In Sale'", async () => {
    const v = await readRow(app);
    await app.note(`QA Grocery: ${LABEL} = ${v}`);
    expect.soft(v, 'Supermarket: Multi Unit Required In Sale = Yes').toBe('Yes');
    await leave(app);
  });

  await test.step('4. Switch to QA Billing General and repeat', async () => {
    await app.useCompany('QA Billing General', { noBaseline: true });
    await ui.openControlRoom(app);
    await ui.search(app, 'Multi Unit');
    const v = await readRow(app);
    await app.note(`QA Billing General: ${LABEL} = ${v}`);
    expect.soft(v, 'Billing [General]: Multi Unit Required In Sale = No').toBe('No');
    await leave(app);
  });

  await os.home(app);
});
