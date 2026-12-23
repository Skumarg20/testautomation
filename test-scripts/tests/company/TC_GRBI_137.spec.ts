// TC_GRBI_137: 'Total Quantity Allowed in Decimal in Sales (Qty+Free)' default is Yes for Supermarket and Billing   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Grocery (business type 17), then QA Billing General (the sheet: "Repeat in QA Billing General"); setting never
// changed by the tests. KB: registry setting 159 (T^^^^^^T for all business types; key totalQtyAllowedInDecimalSales).
// QUESTION: no row with this label is in the 9-Dec-2026 Control Room crawl (backend/config/control_room.json, 547 rows); the row
// is looked for by the sheet's words 'Total Quantity Allowed in Decimal' (a label that starts with them). If the app names it
// otherwise, the step fails: the on-screen label must then be confirmed.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box;
// Esc with nothing changed leaves without an alert, live 14-Dec-2026).
// Test data: none. Not destructive: nothing is changed or saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const FIND = 'Total Quantity Allowed in Decimal';
const ROW = `xpath=(//*[starts-with(normalize-space(text()),"${FIND}")]/ancestor::*[.//select][1]//select)[1]`;
const LABEL_EL = `xpath=(//*[starts-with(normalize-space(text()),"${FIND}")])[1]`;

async function readRow(app: App, co: string): Promise<string> {
  await app.assertVisible(LABEL_EL, { note: `a row '${FIND}...' is listed` });
  const label = ((await app.page.locator(LABEL_EL).first().innerText()) || '').replace(/\s+/g, ' ').trim();
  const v = await ui.shown(app.page, ROW);
  await app.note(`${co}: '${label}' = ${v}`);
  // the sheet's full label, compared without spaces / punctuation / case
  expect.soft(label.toLowerCase().replace(/[^a-z0-9]/g, ''), "the row is 'Total Quantity Allowed in Decimal in Sales (Qty+Free)'")
    .toBe('totalquantityallowedindecimalinsalesqtyfree');
  return v;
}

async function leave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: leave the Control Room' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

test("'Total Quantity Allowed in Decimal in Sales (Qty+Free)' default is Yes for Supermarket and Billing",
  { tag: ['@TC_GRBI_137', '@p3', '@company', '@decimal'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_137', createsData: false });

  await test.step('1. Open Dashboard > Settings icon > Control Room > Configure', async () => {
    await app.useCompany('QA Grocery');
    await ui.openControlRoom(app);
  });

  await test.step("2. Search 'Total Quantity Allowed in Decimal'", async () => {
    await ui.search(app, FIND);
  });

  await test.step('3. Read the Action value', async () => {
    expect.soft(await readRow(app, 'QA Grocery'), "QA Grocery: 'Total Quantity Allowed in Decimal in Sales (Qty+Free)' = Yes").toBe('Yes');
    await leave(app);
  });

  await test.step('1-3 again. Repeat in QA Billing General (precondition)', async () => {
    await app.useCompany('QA Billing General', { noBaseline: true });
    await ui.openControlRoom(app);
    await ui.search(app, FIND);
    expect.soft(await readRow(app, 'QA Billing General'), "QA Billing General: 'Total Quantity Allowed in Decimal in Sales (Qty+Free)' = Yes").toBe('Yes');
    await leave(app);
  });

  await os.home(app);
});
