// FE_OS_018: Open sale return adjusted inside the next sale bill   (P2, Integration; was TC_ACC_094)
// Expected: Bill-2 Adjusted 300, Balance 500; return no longer open; party total 500
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale return is created. The return is
// saved first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Open sale return adjusted inside the next sale bill → new debtor → Sale Bill 1,000 → Receipt 1,000 Agst Ref → Sale Return 300 kept unadjusted → Sale Bill-2 800 saved with Tab → Bill Adjustment Agst Ref → tick the return 300 → F10 → Outstanding: Bill-2 Adjusted 300, Balance 500, party 500 Dr',
  { tag: ['@FE_OS_018', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_018', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_018');

  const bill1 = await os.saleBill(app, party, 1000, { create: true });
  await os.receipt(app, party, 1000, [bill1]);
  // 3. Sale Return 300 kept unadjusted
  const cn = await os.saleReturn(app, party, 300);

  // 4. Sale Bill-2 800 -> press Tab while saving -> Bill Adjustment: Agst Ref, tick the return 300 -> Save
  await os.newSaleBill(app);
  await os.pickParty(app, party);
  await os.itemLine(app, 800);
  const bill2 = await app.readValue('[formcontrolname="entryNo"]', 'bill2', { note: 'Bill No. of Bill-2' });
  const said = await os.tabSave(app);
  expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save. App said: ' + said).toBe(true);
  await os.adjRefType(app, 'Agst Ref');
  const rows = await os.adjRows(app);
  await app.note('Agst Ref rows: ' + JSON.stringify(rows));
  expect(rows.map((x) => x.ref), 'the open return is offered').toContain(cn);
  await os.adjTick(app, cn);
  await app.screenshot('FE_OS_018_adjustment');
  expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount').toBe(300);
  await os.adjSave(app);
  await os.home(app);

  // 5. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_018');
  const row = r.rows.find((x) => x.BillNo === bill2);
  expect(row, 'Bill-2 is outstanding').toBeTruthy();
  expect(row!.Adjustment, 'Bill-2 Adjusted').toBe(300);
  expect(row!.Outstanding, 'Bill-2 Balance').toBe(500);
  expect(r.rows.filter((x) => x.Outstanding < 0).length, 'the return is no longer open').toBe(0);
  expect(os.num(r.balance), 'party total').toBe(500);
  expect(r.balance, 'party total Dr').toContain('Dr');
  await os.home(app);
});
