// FE_ID_050: Bill with many items prints every line and the totals (large data)   (P2, Edge)
// Expected: all 45 item lines print (spanning pages as needed) and the totals equal the bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist. Test data: one sale bill with 45 different QA items (the first 45 rows the Select Item window
// lists for 'QA_' - the company must have 45 QA items in stock), to QA_Party_Debtor. Formats: the design QA_ID_Sale_01
// (Manage Invoice Layout > Sale > Bill = Invoice Designer) and then the template 'Chemist Billing' (Bill = Invoice
// Template) - put back at the end. Totals: the printed Grand Total = the bill's net amount in the Sale Bill list.
// Lines counted: each line's item name printed (names read from the bill after save).
// TODO live: picking row k of Select Item by ArrowDown (lib saleBillLines takes the searched row with Enter: here the
// search is the item's exact name, read from the list first); the design must print item names and a Grand Total.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const N = 45;
const TEMPLATE = 'Chemist Billing';

test('45-line bill prints every line → item names of 45 QA items → sale bill with 45 lines → Bill layout = Invoice Designer → Preview: 45 item names + Grand Total = bill → Bill layout = Invoice Template → print again → 45 names + Grand Total = bill',
  { tag: ['@FE_ID_050', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_050', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    // the 45 item names: Item list search 'QA_'
    await app.goto('/item-master/list');
    await app.sleep(4);
    await app.fill('input#SearchBox >> visible=true', 'QA_', { optional: true });
    await app.sleep(3);
    const names = [...new Set((await page.locator('div[role="row"] div[col-id="itemName"], div[role="row"] div[col-id="ItemName"]').allInnerTexts()).map((s) => s.trim()).filter((s) => /^QA_/.test(s)))].slice(0, N);
    // TODO live: the Item list name column id and the list loads only the visible rows (scroll for more)
    expect(names.length, `precondition: ${N} different QA items`).toBe(N);

    await ids.openSaleDesign(app, id.DESIGN);
    await id.useBillLayout(app, 'designer', id.DESIGN);
    await ids.saleBillLines(app, ids.PARTY, names.map((item) => ({ item, qty: 1 })));
    await app.waitText('Select Format');
    const dText = await id.previewWith(app, id.DESIGN);
    await app.screenshot('FE_ID_050_design');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    const billNo = await ids.newestBillNo(app);
    const row = page.locator('div[row-index]').filter({ hasText: billNo }).first();
    const net = ids.money((await row.innerText()).match(/([0-9][0-9,]*\.\d{2})\s*$/m)?.[1]);

    // 2. The same bill with the template
    await id.useBillLayout(app, 'template', TEMPLATE);
    await ids.printFromSaleList(app, billNo);
    const tText = await ids.previewOpen(app, TEMPLATE);
    await app.screenshot('FE_ID_050_template');
    await id.closePrint(app);

    for (const [what, text] of [['design', dText], ['template', tText]] as const) {
      const missing = names.filter((n) => !text.includes(n));
      await app.note(`${what}: ${N - missing.length}/${N} lines printed; Grand Total ${ids.grandTotal(text)}; bill ${net}`);
      expect(missing, `${what}: every item line prints`).toEqual([]);
      expect(ids.grandTotal(text), `${what}: Grand Total = the bill`).toBeCloseTo(net!, 2);
    }
  } finally {
    await id.putBackBillLayout(app);
  }
});
