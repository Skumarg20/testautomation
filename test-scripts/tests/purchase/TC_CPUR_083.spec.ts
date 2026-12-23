// TC_CPUR_083: Filter the Purchase Bill list by date range and party   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bills from lib/outstandingMoreSteps.purchaseBill (live 14-Dec-2026); list and Date Filter (Alt+D,
// Apply) from lib/purchaseSteps.findBill; the 'Filter' button and its 'Purchase Bill Filters' window with Party and OK
// from careportal:302920#2. TODO live: the From / To date boxes and the Party box of those windows are not recorded.
// Test data the script makes itself: NEW supplier A (QA_Sup_CPUR_083A_<time>, the sheet's QA_Supplier) and NEW supplier
// B (QA_Sup_CPUR_083B_<time>, the sheet's QA_Supplier_Reg), one purchase bill of 100.00 each today
// (QA083A_<time> / QA083B_<time>).
// Data notes: company QA GST Billing General (os.COMPANY). The script cannot make a bill on another date (back-dated
// purchase is a setting of its own), so the date range is proven both ways: From = To = today lists bill A; a range
// that ends yesterday does not.
// Destructive: creates two suppliers and two purchase bills; both bills are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';

const DATE_WIN = '(//ngb-modal-window[contains(.,"Date") or .//input[contains(@id,"Date") or contains(@id,"date")]])[last()]';

/** Rows the list shows now: Invoice No. and Party of each. */
async function listed(app: App): Promise<{ inv: string; party: string }[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window'))
    .map((r) => ({
      inv: ((r.querySelector('[col-id="partyBillNo"]') as HTMLElement | null)?.innerText || '').trim(),
      party: ((r.querySelector('[col-id="tmp_LedgerName"]') as HTMLElement | null)?.innerText || '').trim(),
    })).filter((x) => x.inv || x.party));
}

/** Date Filter: From and To typed, Apply. */
async function dateRange(app: App, from: string, to: string): Promise<void> {
  await app.press('Alt+d', { note: 'Date Filter' });
  await app.sleep(1.5);
  await app.fill(`xpath=(${DATE_WIN}//input)[1]`, from, { insideModal: true, note: `From ${from}` });
  await app.press('Tab');
  await app.fill(`xpath=(${DATE_WIN}//input)[2]`, to, { insideModal: true, note: `To ${to}` });
  await app.press('Tab');
  await app.click(`xpath=${DATE_WIN}//button[normalize-space()="Apply" or normalize-space()="Ok" or normalize-space()="OK"]`, { insideModal: true, note: 'Apply' });
  await app.sleep(3);
}

/** 'Filter' button -> 'Purchase Bill Filters' -> Party = `party` -> OK. */
async function partyFilter(app: App, party: string): Promise<void> {
  await app.click('xpath=(//button[contains(normalize-space(),"Filter") and not(contains(normalize-space(),"Date"))])[1]', { note: 'Filter' });
  await app.waitText('Purchase Bill Filters');
  await app.click('xpath=(//ngb-modal-window[contains(.,"Purchase Bill Filters")])[last()]//*[normalize-space(text())="Party"]/following::input[1]', { insideModal: true, note: 'Party' });
  await app.fill('xpath=(//ngb-modal-window[contains(.,"Purchase Bill Filters")])[last()]//*[normalize-space(text())="Party"]/following::input[1]', party, { insideModal: true, note: `Party ${party}` });
  await app.sleep(2);
  await app.click(`xpath=(//*[self::li or self::div or self::span or self::a][normalize-space()="${party}"])[last()]`, { insideModal: true, note: `Pick ${party}` });
  await app.sleep(1);
  await app.click('xpath=(//ngb-modal-window[contains(.,"Purchase Bill Filters")])[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Apply" or normalize-space()="Submit"]', { insideModal: true, note: 'OK' });
  await app.sleep(3);
}

test('Filter the Purchase Bill list by date range and party → new suppliers A and B, one bill each → Purchase > Bill → Date Filter From/To → Party A → Apply → only bills of A inside the range',
  { tag: ['@TC_CPUR_083', '@p2', '@purchase', '@list'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_083', createsData: true });
  const supA = os.freshName('QA_Sup_CPUR_083A');
  const supB = os.freshName('QA_Sup_CPUR_083B');
  const invA = os.freshName('QA083A');
  const invB = os.freshName('QA083B');
  const today = omore.dayDash(0);
  const yesterday = omore.dayDash(-1);

  // Precondition: purchase bills of two suppliers
  await app.useCompany(os.COMPANY);
  await omore.purchaseBill(app, supA, invA, 100);
  await omore.purchaseBill(app, supB, invB, 100);

  await test.step('1. Open Purchase > Bill', async () => {
    await pur.purchaseBillList(app);
  });

  await test.step('2-3. Click the Filter / Date Filter; set From and To dates', async () => {
    await dateRange(app, today, today);
  });

  await test.step('4-5. Select party QA_Supplier; click Apply / Submit', async () => {
    await partyFilter(app, supA);
  });

  await test.step('6. Look at Date and Party columns', async () => {
    const rows = await listed(app);
    await app.note(`Rows (From ${today} To ${today}, party ${supA}): ${JSON.stringify(rows).slice(0, 600)}`);
    await app.screenshot('TC_CPUR_083');
    expect(rows.map((r) => r.inv), `bill ${invA} of ${supA} inside the range is listed`).toContain(invA);
    expect(rows.filter((r) => r.party !== supA), `only bills of ${supA} are listed`).toEqual([]);
    expect(rows.map((r) => r.inv), `bill ${invB} of the other supplier is not listed`).not.toContain(invB);
    // the date side of the filter: a range that ends yesterday leaves out today's bill
    await dateRange(app, yesterday, yesterday);
    await partyFilter(app, supA);
    const before = await listed(app);
    expect(before.map((r) => r.inv), `bill ${invA} (today) is not listed for ${yesterday} .. ${yesterday}`).not.toContain(invA);
  });

  // clean-up: delete both test bills
  await pur.deleteBill(app, invA);
  await pur.deleteBill(app, invB);
  await os.home(app);
});
