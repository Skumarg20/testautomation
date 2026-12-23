// TC_COTH_189: Daily flow 18: cash sale goes to cash book and day book, not to party outstanding   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: one cash sale bill to the party 'Cash Account'. Item: QA_Item_Exempt at its sale
// rate 50, quantity 1 (lib/outstandingSteps.itemLine, live-verified); the sheet's QA_Item_GST12 is not used because its
// stock is not known (the sheet: "with stock") - the expected results use the Invoice Value read from the bill, so the
// item does not change what is checked.
// Data notes: company QA GST Billing General. Cash book closing = the Cash ledger's closing balance in Ledger Master
// (Alt+L, outstandingMoreSteps.ledgerBalance). Day Book route /report/daybook/db-default (the refs).
// Destructive: saves one cash sale bill, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const PARTY = 'Cash Account';
const CASH = 'Cash';
const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);

test('Daily flow 18: cash sale goes to cash book and day book, not to party outstanding → Alt+N, Cash Account, 1 x item → save → Day Book lists the bill with its Invoice Value → Cash + Invoice Value → no receivable row for the bill',
  { tag: ['@TC_COTH_189', '@p2', '@accounting', '@daily-flow'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_189', createsData: true });
  let cash0 = 0;
  let value = 0;
  let bill = '';

  await test.step("Precondition: note today's Cash book closing balance and the receivable outstanding of the cash party", async () => {
    await app.useCompany(os.COMPANY);
    cash0 = signed(await om.ledgerBalance(app, CASH));
    await app.note(`Cash before: ${cash0}`);
  });

  await test.step("1. Press Alt+N (Sale > Bill); in 'Select Party' pick 'Cash Account', Enter", async () => {
    await os.newSaleBill(app);
    await os.pickParty(app, PARTY);
    await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party is ${PARTY}` });
  });

  await test.step('2. Product QA_Item_GST12, Qty 1, Enter on rate and discount', async () => {
    await os.itemLine(app, os.RATE);   // 1 x 50 (checks the Invoice Value 50.00)
  });

  await test.step('3. Note the Invoice Value and Bill No.', async () => {
    const txt = await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[1]').innerText();
    value = os.num(txt);
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    await app.note(`Invoice Value ${value}, Bill No. ${bill}`);
    expect(value, 'Invoice Value = 1 x 50 (0% GST)').toBe(os.RATE);
  });

  await test.step("4. Press F10 (the first F10 moves to the customer field), then F10 / End again to save; if a 'Mode Of Payment' window opens, click SAVE (bill stays unpaid on the party); the 'Select Format' print window opening = bill saved; press Esc to close it", async () => {
    await os.saveBill(app);   // F10 until saved; Mode Of Payment SAVE when it comes; waits 'Sale Bill Saved Successfully'; print window closed
  });

  await test.step('5. Open Report > Accounts Report > Day Book (today)', async () => {
    await os.home(app);
    await app.goto('/report/daybook/db-default');
    await app.waitText('Day Book');
    await app.sleep(4);
  });

  await test.step('6. Find the bill; read its amount', async () => {
    const rows = await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id][normalize-space()="${bill}"]]`).allInnerTexts();
    await app.note(`Day Book rows of bill ${bill}: ${JSON.stringify(rows)}`);
    expect(rows.length, 'the Day Book lists the bill').toBeGreaterThan(0);
    expect(rows.some((t) => (t.replace(/,/g, '').match(/\d+\.\d{2}/g) || []).some((n) => parseFloat(n) === value)), 'with its Invoice Value').toBe(true);
  });

  await test.step("7. Open Report > Accounts Report > Cash/Bank Books > Cash: read today's closing", async () => {
    const cash1 = signed(await om.ledgerBalance(app, CASH));
    expect(Math.round((cash1 - cash0) * 100) / 100, 'Cash book closing = noted figure + Invoice Value').toBe(value);
  });

  await test.step('8. Open Report > Outstanding Report > Receivable > Ledger Wise: look for a row of this bill', async () => {
    const r = await os.outstanding(app, PARTY, 'TC_COTH_189_receivable');
    expect(r.rows.filter((x) => x.BillNo === bill).length, 'no receivable outstanding row for the bill (Cash Account is not a debtor)').toBe(0);
  });

  await os.home(app);
});
