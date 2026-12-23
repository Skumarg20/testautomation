// TC_CPUR_087: 'Configure Purchase Bill List' = Yes lets the user choose list columns (Invoice No. / Entry No.)   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Settings: Control Room 'Configure Purchase Bill List' (4593) = Yes, and on its Configure card 'Display entry no'
// (4594) / 'Display bill no' (4595, the Invoice No.), set with app.setSetting ('Control Room > <row> (Configure) >
// <field>' is the Configure-card path of lib/controlRoom.ts); the fixture puts every one of them back after the test.
// List columns: header cells of the Purchase Bill List (ag-header-cell), as purchase/TC_CPUR_081 (passed).
// Test data: none (no data is made; the columns show on the list page itself).
// Data notes: company QA GST Billing General (os.COMPANY). The sheet's field names 'Display entry no' / 'Display bill
// no' (jira:MBC-14348) are used; the precondition calls them Display Entry No / Display Invoice No.
// Destructive: changes three Control Room settings, all put back by the fixture.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const CARD = 'Control Room > Configure Purchase Bill List (Configure)';

/** Header titles of the open list. */
async function headers(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')].filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}

test("'Configure Purchase Bill List' = Yes lets the user choose list columns (Invoice No. / Entry No.) → Configure Purchase Bill List = Yes → Display entry no = Yes → list shows Entry No. → Display bill no = No → Invoice No. column hidden",
  { tag: ['@TC_CPUR_087', '@p3', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_087', createsData: false });
  await app.useCompany(os.COMPANY);

  await test.step("1-2. Open Control Room > Configure and search 'Configure Purchase Bill List'; set Yes and click Configure", async () => {
    await app.setSetting('Configure Purchase Bill List = Yes', { note: 'Configure Purchase Bill List = Yes (put back after the test)' });
  });

  await test.step("3. Set 'Display entry no' = Yes; Esc, Save, OK to refresh", async () => {
    await app.setSetting(`${CARD} > Display entry no = Yes`, { note: 'Configure card: Display entry no = Yes' });
  });

  await test.step('4. Open Purchase > Bill and look at the columns', async () => {
    await pur.purchaseBillList(app);
    const h = await headers(app);
    await app.note(`Columns: ${h.join(' | ')}`);
    await app.screenshot('TC_CPUR_087_entry_no');
    expect(h.some((x) => /^Entry No\.?$/i.test(x)), 'Entry No. column appears in the purchase list').toBe(true);
  });

  await test.step("5. Set 'Display bill no' = No, refresh and open the list again", async () => {
    await app.setSetting(`${CARD} > Display bill no = No`, { note: 'Configure card: Display bill no = No' });
    await app.reload();
    await pur.purchaseBillList(app);
    const h = await headers(app);
    await app.note(`Columns: ${h.join(' | ')}`);
    await app.screenshot('TC_CPUR_087_no_invoice_no');
    expect(h.some((x) => /^Invoice No\.?$/i.test(x)), 'with Display bill / Invoice no = No, the Invoice No. column is hidden').toBe(false);
    expect(h.some((x) => /^Entry No\.?$/i.test(x)), 'the Entry No. column is still shown').toBe(true);
  });

  await os.home(app);
});
