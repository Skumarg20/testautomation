// TC_GRBI_375: Free Quantity Required in Decimal default is 'Always' (1)   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Grocery (Supermarket/Grocery), then QA Billing General (the sheet: "also check QA Billing General").
// KB: registry setting 192 (default '^^^^^^1', '1-Always'). Three Control Room rows carry the label 'Free Quantity Required in
// Decimal' (ddl3020, ddl3051, ddl3072 in the 9-Dec-2026 crawl); the sheet names select#ddl3020, so that select is read.
// Screens / selectors: lib/crUi (Settings gear > Dashboard Setting > Control Room > Configure; the Control Room's own search box;
// Esc with nothing changed leaves without an alert, live 14-Dec-2026).
// Test data: none. Not destructive: nothing is changed or saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const FIND = 'Free Quantity Required in Decimal';
const SEL = 'select#ddl3020';

async function readSelect(app: App, co: string): Promise<string> {
  await app.assertVisible(SEL, { note: `${SEL} ('${FIND}') is shown` });
  const label = await app.page.locator(SEL).first().evaluate((e) => {
    let r: HTMLElement | null = e as HTMLElement;
    for (let k = 0; k < 6 && r; k++) {
      r = r.parentElement;
      const t = (r?.innerText || '').replace((e as HTMLElement).innerText || '', '').trim();
      if (t) return t.split('\n')[0].trim();
    }
    return '';
  });
  expect.soft(label, `${SEL} is the '${FIND}' row`).toContain(FIND);
  const v = await ui.shown(app.page, SEL);
  await app.note(`${co}: ${FIND} (${SEL}) = ${v}`);
  return v;
}

async function leave(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: close without saving' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (only if 'Save Changes' is asked)" });
  await app.sleep(2);
}

test("Free Quantity Required in Decimal default is 'Always' (1)",
  { tag: ['@TC_GRBI_375', '@p3', '@company', '@decimal'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_375', createsData: false });

  await test.step('1. Log in and open the company QA Grocery', async () => {
    await app.useCompany('QA Grocery');
  });

  await test.step('2. Open Control Room', async () => {
    await ui.openControlRoom(app);
  });

  await test.step("3. In the search box type 'Free Quantity Required in Decimal'", async () => {
    await ui.search(app, FIND);
  });

  await test.step('4. Read the selected value of the dropdown (select#ddl3020)', async () => {
    expect.soft(await readSelect(app, 'QA Grocery'), "QA Grocery: value shows 'Always'").toBe('Always');
  });

  await test.step('5. Close without saving (Esc)', async () => {
    await leave(app);
  });

  await test.step('1-5 again. Also check QA Billing General (precondition)', async () => {
    await app.useCompany('QA Billing General', { noBaseline: true });
    await ui.openControlRoom(app);
    await ui.search(app, FIND);
    expect.soft(await readSelect(app, 'QA Billing General'), "QA Billing General: value shows 'Always'").toBe('Always');
    await leave(app);
  });

  await os.home(app);
});
