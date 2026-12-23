// TC_AUTH_035: Tenancy: company A session must not read company B data   (P2; ai-projects CO-07, test_multi_company.py:82)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: A = QA Garment (the sheet's example); B = QA GST Billing General (lib/outstandingSteps COMPANY), chosen
// instead of the sheet's example "QA Chemist" because lib/testData.ensureItem is proven there.
// Test data the script makes itself: a NEW item that exists only in company B (QA_Item_AUTH_035_<time>, Unit PCS, the
// first HSN, Company Others, no opening stock) via lib/testData.ensureItem. It is left in company B (fresh name per run).
// Item search: Master > Item = Item List (Alt+I), search box "Search here..", row [col-id="Product"] (lib/testData.ts).
// Step 4 (optional API check with company A's session and company B's complinkid) is NOT scripted: the sheet needs
// approval to call APIs (Q8) and the expected rule is "to be defined" - see QUESTION in step 4.
// Destructive: creates one item in a QA company only. The company open before the test is opened again at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as qa from '../../lib/qaCompany';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';

const A = 'QA Garment';
const B = os.COMPANY;
const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

/** Master > Item (Item List), search `item`: how many rows show exactly that name. */
async function searchItem(app: App, item: string): Promise<number> {
  await app.press('Alt+h', { note: 'Dashboard' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+i', { note: 'Master > Item (Item List)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  const n = await app.page.locator(itemRow(item)).count();
  await app.note(`Item List of ${await qa.current(app.page)}: ${n} row(s) named ${item}`);
  return n;
}

test('Tenancy: company A session must not read company B data → item made only in company B → not found in company A, found in company B → back to A',
  { tag: ['@TC_AUTH_035', '@p2', '@auth', '@multi-company'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_035', createsData: true });
  const page = app.page;
  const start = await qa.current(page);
  const item = os.freshName('QA_Item_AUTH_035');

  try {
    // precondition: an item that exists only in company B (made now, fresh name)
    await app.useCompany(B);
    expect(await ensureItem(app, item), `the item ${item} is created in company B`).toBe(true);

    await test.step('1. In company A open Master > Item and search an item that exists only in company B; note the result', async () => {
      await app.useCompany(A);
      expect(await qa.current(page), 'company A is open').toBe(A);
      expect(await searchItem(app, item), "company A never shows company B's item in search").toBe(0);
    });

    await test.step('2. Switch to company B (profile > Switch > double-click row) and search the same item: it is found', async () => {
      await app.press('Alt+h', { note: 'Dashboard' });
      await qa.switchCompany(page, B);
      expect(await qa.current(page), 'company B is open').toBe(B);
      expect(await searchItem(app, item), 'company B shows its own item').toBe(1);
    });

    await test.step('3. Switch back to company A', async () => {
      await app.press('Alt+h', { note: 'Dashboard' });
      await qa.switchCompany(page, A);
      expect(await qa.current(page), 'company A is open again').toBe(A);
      expect(await searchItem(app, item), "company A still does not show company B's item").toBe(0);
    });

    // Sheet step 4 "Optional API check: with company A's session call an item list API passing company B's complinkid"
    // QUESTION: not scripted (no step here, so nothing is reported as passed for it). The sheet makes it optional, it
    // needs approval to call APIs directly (Q8), and its expected result ("refused or returns no B data") is marked
    // "expected rule to be defined". Decide the rule and the API (endpoint + how complinkid is passed) first.
  } finally {
    await app.cleanup(async () => {
      await app.press('Alt+h', { optional: true, note: 'Dashboard' });
      if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start);
    });
  }
});
