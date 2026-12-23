// TC_CPUR_082: Search the Purchase Bill list by Invoice No.   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bills from lib/outstandingMoreSteps.purchaseBill (live 14-Dec-2026); list, Date Filter, the list's
// own search box #SearchBox and the Invoice No. column (col-id partyBillNo) from lib/purchaseSteps.ts.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_082_<time>) and two purchase bills of 100.00
// (2 x QA_Item_Exempt at 50) with Invoice No. QA1001_<time> and QA1002_<time> (the sheet's QA1001 / QA1002 plus the
// run's time, so no earlier run's bill matches).
// Data notes: company QA GST Billing General (os.COMPANY).
// Destructive: creates a supplier and two purchase bills; both bills are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';

/** Invoice Nos. of the rows the list shows now. */
async function listedInvoices(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index] [col-id="partyBillNo"]')]
    .filter((c) => !c.closest('ngb-modal-window')).map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean));
}

test('Search the Purchase Bill list by Invoice No. → two new bills QA1001 / QA1002 → Purchase > Bill, Date Filter Apply → search QA1002 → only QA1002 → clear → both again',
  { tag: ['@TC_CPUR_082', '@p2', '@purchase', '@list'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_082', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_082');
  const t = supplier.slice(-8);
  const inv1 = `QA1001_${t}`;
  const inv2 = `QA1002_${t}`;

  // Precondition: purchase bills with Invoice No. QA1001 and QA1002
  await app.useCompany(os.COMPANY);
  await omore.purchaseBill(app, supplier, inv1, 100);       // creates the new supplier
  await omore.purchaseBill(app, supplier, inv2, 100);

  await test.step('1. Open Purchase > Bill', async () => {
    await pur.purchaseBillList(app);
  });

  await test.step('2. Set the Date Filter so both bills are listed and click Apply', async () => {
    await app.press('Alt+d', { note: 'Date Filter' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Apply" or normalize-space()="Ok" or normalize-space()="OK"]', { insideModal: true, ifText: 'Date Filter', note: 'Apply (today is in the range)' });
    await app.sleep(3);
    await app.fill('#SearchBox >> visible=true', t, { note: `Search the run's bills (${t})` });
    await app.sleep(2.5);
    await app.assertVisible(pur.billRow(inv1), { note: `${inv1} listed` });
    await app.assertVisible(pur.billRow(inv2), { note: `${inv2} listed` });
  });

  await test.step('3. Type QA1002 in the search box', async () => {
    await app.press('Control+a', { target: '#SearchBox >> visible=true' });
    await app.fill('#SearchBox >> visible=true', inv2, { note: `Search ${inv2}` });
    await app.sleep(2.5);
  });

  await test.step('4. Look at the rows', async () => {
    const rows = await listedInvoices(app);
    await app.note(`Rows after searching ${inv2}: ${rows.join(', ')}`);
    expect(rows, `${inv2} is listed`).toContain(inv2);
    expect(rows.filter((r) => r !== inv2), `only ${inv2} remains in the list`).toEqual([]);
  });

  await test.step('5. Clear the search box', async () => {
    await app.press('Control+a', { target: '#SearchBox >> visible=true' });
    await app.press('Delete', { target: '#SearchBox >> visible=true', note: 'Clear the search' });
    await app.sleep(3);
    const rows = await listedInvoices(app);
    expect(rows, `clearing the search shows ${inv1} again`).toContain(inv1);
    expect(rows, `clearing the search shows ${inv2} again`).toContain(inv2);
  });

  // clean-up: delete both test bills
  await pur.deleteBill(app, inv1);
  await pur.deleteBill(app, inv2);
  await os.home(app);
});
