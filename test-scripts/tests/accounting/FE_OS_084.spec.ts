// FE_OS_084: Two users adjust the same bill at the same time   (P2, Edge; known issue VOU-01)
// Expected: the bill must not show more adjusted than 1,000. The limit is checked only in the browser (the server does not check),
//           so a balance of -600 is possible - record it (asserted: adjusted <= 1,000, balance >= 0)
// BLOCKED (sheet, Verified in App): a second test user / session is needed - the test is skipped until one exists.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run with a bill of 1,000. Session 2 is a second tab of the same
// sign-in (TODO live: the sheet wants two users; with QA_SECOND_USER it should sign in as that user instead).
// Each session: Receipt 800 -> Bill Adjustment Agst the bill (both see 1,000); save session 1, then session 2.
// TODO live: session 2 steps reuse the step helpers on a second App - here they are typed with raw Playwright keys.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

test('Concurrent adjustment of one bill → new debtor, bill 1,000 → session 1 and 2: Receipt 800 → Bill Adjustment on the same bill (both see 1,000) → save session 1, then 2 → Outstanding bill-wise: adjusted not above 1,000 (balance -600 recorded if it happens)',
  { tag: ['@FE_OS_084', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (sheet "Verified in App": Blocked)');
  app.meta({ id: 'FE_OS_084', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_084');
  const bill = await os.saleBill(app, party, 1000, { create: true });

  // 1. Session 2 (second tab): Receipt 800 -> Bill Adjustment on the bill, not saved yet
  const page2 = await app.page.context().newPage();
  await page2.goto(app.page.url().replace(/(https?:\/\/[^/]+).*/, '$1/dashboard'));
  await page2.waitForTimeout(5000);
  await page2.keyboard.press('Alt+r'); // TODO live: the receipt shortcut / route in session 2
  await page2.waitForTimeout(4000);
  await page2.keyboard.type(party);
  await page2.waitForTimeout(2500);
  await page2.keyboard.press('Enter');
  await page2.keyboard.type('800');
  await page2.keyboard.press('Enter');
  await page2.waitForTimeout(3000);
  const s2 = await page2.innerText('body');
  expect(s2, 'session 2 sees the bill at 1,000').toContain(bill);

  // Session 1: Receipt 800 Agst the bill, saved first
  await os.receiptTo(app, party, 800);
  await os.adjRefType(app, 'Agst Ref');
  const rows = await os.adjRows(app);
  expect(rows.find((r) => r.ref === bill)?.balance, 'session 1 sees 1,000').toBe(1000);
  await os.adjTick(app, bill);
  await os.adjSave(app);
  await os.saveReceipt(app);

  // 2. Session 2: tick the bill, F10, save
  await page2.getByText(bill, { exact: true }).first().click(); // TODO live: the tick box of the row
  await page2.keyboard.press('F10');
  await page2.waitForTimeout(2000);
  await page2.keyboard.press('Control+s'); // TODO live: the receipt save key in session 2
  await page2.waitForTimeout(4000);
  await page2.screenshot({ path: test.info().outputPath('FE_OS_084_session2.png') });
  await page2.close();

  // 3. Outstanding bill-wise
  const r = await os.outstanding(app, party, 'FE_OS_084');
  const row = r.rows.find((x) => x.BillNo === bill);
  await app.note(`RECORD (VOU-01): bill row after both saves ${JSON.stringify(row ?? 'not listed')}`);
  if (row) {
    expect(row.Adjustment, 'not more adjusted than 1,000').toBeLessThanOrEqual(1000);
    expect(row.Outstanding, 'no negative balance (-600 = VOU-01)').toBeGreaterThanOrEqual(0);
  }
  await os.home(app);
});
