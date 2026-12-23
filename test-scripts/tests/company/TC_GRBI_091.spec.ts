// TC_GRBI_091: 'Weighing Scale Required' is No by default in a new Supermarket and Billing company   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA GST Grocery (business type 17) and QA Billing General (business type 3) - the sheet's own fallback for a fresh
// company ("only if 4332 was never changed"). The weighing cases TC_GRBI_092-098 set it to Yes only through ensureSetting, which
// the fixture puts back after each test, so the stored value stays the company's own.
// KB: Control Room registry setting 4332 (stored default ^^^^^^F for business types 1-19 incl. 3 and 17).
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box;
// Esc with nothing changed leaves without an alert, live 14-Dec-2026). The row's select is found by its exact label
// (select#ddl4332 in the 9-Dec-2026 crawl).
// Test data: none. Not destructive: nothing is changed or saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const LABEL = 'Weighing Scale Required';
const ROW = `xpath=(//*[normalize-space(text())="${LABEL}"]/ancestor::*[.//select][1]//select)[1]`;

async function readRow(app: App, co: string): Promise<string> {
  await app.assertVisible(ROW, { note: `'${LABEL}' is listed` });
  const v = await ui.shown(app.page, ROW);
  await app.note(`${co}: ${LABEL} = ${v}`);
  return v;
}

async function leave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: close without saving' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

test("'Weighing Scale Required' is No by default in a new Supermarket and Billing company",
  { tag: ['@TC_GRBI_091', '@p3', '@company', '@weighing'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_091', createsData: false });

  await test.step('1. Log in and open the company', async () => {
    await app.useCompany('QA GST Grocery');
  });

  await test.step("2. On the Dashboard click the Settings (gear) icon; in the 'Dashboard Setting' window, on the 'Control Room' card click 'Configure'", async () => {
    await ui.openControlRoom(app);
  });

  await test.step("3. In the Control Room search box type 'Weighing'", async () => {
    await ui.search(app, 'Weighing');
  });

  await test.step("4. Read the row 'Weighing Scale Required' and its Action value", async () => {
    expect.soft(await readRow(app, 'QA GST Grocery'), "QA GST Grocery: 'Weighing Scale Required' Action value is No").toBe('No');
  });

  await test.step('5. Close without saving; repeat in the other company', async () => {
    await leave(app);
    await app.useCompany('QA Billing General', { noBaseline: true });
    await ui.openControlRoom(app);
    await ui.search(app, 'Weighing');
    expect.soft(await readRow(app, 'QA Billing General'), "QA Billing General: 'Weighing Scale Required' Action value is No").toBe('No');
    await leave(app);
  });

  await os.home(app);
});
