// TC_ACC_017: Close Billing/Day report: users, net cash, opening cash, cash sale, expenses, net cash   (P2; scenario DC-06)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (read-only check; works with Daily Cashbook on or off).
// Data notes: company QA GST Billing General (os.COMPANY). Screen /closingDayReport seen live 09-Oct-2026 (knowledge
// e2e_specs/cash-transfer-day-closure.md): heading "Close Billing/Day", "Total Users : 0", "Prev. Closing Day & Net Cash",
// "Closing Date", Selected Date Range From/To, table S.No. / User Name / (₹) Net Cash, Opening Cash / Total Cash Sale /
// Total Cash Expenses / Net Cash, button "Go to manage Approvals". Nothing that saves is clicked.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

/** The amount after `label` in the page text ('Opening Cash ₹ 1,200.00' -> 1200); NaN when the label is missing. */
function amountAfter(text: string, label: RegExp): number {
  const m = text.match(new RegExp(label.source + '\\s*:?\\s*(?:\\(?₹\\)?)?\\s*(-?[\\d,]+(?:\\.\\d+)?)', 'i'));
  return m ? parseFloat(m[1].replace(/,/g, '')) : NaN;
}

test('Close Billing/Day report: users, net cash, opening cash, cash sale, expenses, net cash',
  { tag: ['@TC_ACC_017', '@p2', '@accounting', '@cashbook'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_017', createsData: false });
  const d = os.todayDash();   // dd-mm-yyyy
  const today = new RegExp(d.replace(/-/g, '[-/]'));
  let text = '';
  let users = NaN;

  await test.step('1. Log in as Admin and open the company', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
  });

  await test.step('2. Open the "Close Billing/Day" report (route /closingDayReport)', async () => {
    await app.goto('/closingDayReport');
    await app.waitText('Close Billing/Day');
    await app.sleep(4);
    text = (await app.page.innerText('body')).replace(/\s+/g, ' ');
    await app.screenshot('TC_ACC_017');
  });

  await test.step('3. Read the header: Total Users, Prev. Closing Day & Net Cash, Closing Date, Selected Date Range From/To', async () => {
    const u = text.match(/Total Users\s*:\s*(\d+)/i);
    expect(u, 'header shows "Total Users : <n>"').toBeTruthy();
    users = parseInt(u![1], 10);
    expect(text, 'header shows "Prev. Closing Day & Net Cash"').toMatch(/Prev\.?\s*Closing Day\s*&\s*Net Cash/i);
    const closing = text.match(/Closing Date\s*:?\s*(\d{2}[-/]\d{2}[-/]\d{4})/i);
    expect(closing?.[1], 'Closing Date = today').toMatch(today);
    const range = text.slice(text.search(/Selected Date Range/i));
    expect(range, 'the page shows "Selected Date Range"').toMatch(/Selected Date Range/i);
    const ends = range.match(/\d{2}[-/]\d{2}[-/]\d{4}/g) || [];
    expect(ends.length, 'Selected Date Range has a From and a To date').toBeGreaterThanOrEqual(2);
    expect(ends[0], 'range From = today').toMatch(today);
    expect(ends[1], 'range To = today').toMatch(today);
  });

  await test.step('4. Read the table S.No. / User Name / (₹) Net Cash', async () => {
    expect(text, 'table header S.No.').toMatch(/S\.?\s*No\.?/i);
    expect(text, 'table header User Name').toMatch(/User Name/i);
    expect(text, 'table header (₹) Net Cash').toMatch(/Net Cash/i);
    const rows = await app.page.locator('xpath=//table//tbody//tr[td] | //div[@role="row"][@row-index]').count();
    await app.note(`Users listed: ${rows}, Total Users: ${users}`);
    // one row per user who billed today; empty with "Total Users : 0" when no cashbook day exists
    expect(rows, 'one row per user who billed today (Total Users)').toBe(users);
  });

  await test.step('5. Read the totals Opening Cash, Total Cash Sale, Total Cash Expenses, Net Cash', async () => {
    const opening = amountAfter(text, /Opening Cash/);
    const sale = amountAfter(text, /Total Cash Sale/);
    const expenses = amountAfter(text, /Total Cash Expenses/);
    const tail = text.slice(text.search(/Total Cash Expenses/i));
    const net = amountAfter(tail, /Net Cash/);
    await app.note(`Opening Cash ${opening}, Total Cash Sale ${sale}, Total Cash Expenses ${expenses}, Net Cash ${net}`);
    for (const [n, v] of [['Opening Cash', opening], ['Total Cash Sale', sale], ['Total Cash Expenses', expenses], ['Net Cash', net]] as const) {
      expect(Number.isNaN(v), `${n} is shown with an amount`).toBe(false);
    }
    expect(net, 'Net Cash = Opening Cash + Total Cash Sale - Total Cash Expenses').toBeCloseTo(opening + sale - expenses, 2);
    if (users === 0) {
      expect([opening, sale, expenses, net], 'all ₹ 0.00 on a company without cashbook days').toEqual([0, 0, 0, 0]);
    }
  });

  await test.step('6. Do not click anything that saves; note the "Go to manage Approvals" button', async () => {
    await app.assertVisible('xpath=//*[self::button or self::a][contains(normalize-space(.),"Go to manage Approvals")]', { note: '"Go to manage Approvals" is visible' });
  });

  await os.home(app);
});
