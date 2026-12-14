// FE_OS_019: Moving a sale return adjustment from Bill-A to Bill-B   (P2; was TC_ACC_096)
// Expected: Bill-A balance 1,000; Bill-B balance 500; party total 1,500; no advance
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale return is created. The return is
// saved first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Move a sale return adjustment from Bill-A to Bill-B → new debtor → Bill-A 1,000 → Bill-B 800 → Sale Return 300 → Tab save → adjust to Bill-A → edit the return → Tab save → Bill Adjustment: unselect Bill-A, select Bill-B → F10 → Outstanding: Bill-A 1,000, Bill-B 500, party 1,500, no advance',
  { tag: ['@FE_OS_019', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_019', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_019');

  const billA = await os.saleBill(app, party, 1000, { create: true });
  const billB = await os.saleBill(app, party, 800);
  const cn = await os.saleReturn(app, party, 300);
  await os.adjustReturn(app, cn, [billA]);
  let r = await os.outstanding(app, party, 'FE_OS_019_on_A');
  expect(r.rows.find((x) => x.BillNo === billA)?.Outstanding, 'Bill-A after the return').toBe(700);
  expect(r.rows.find((x) => x.BillNo === billB)?.Outstanding, 'Bill-B untouched').toBe(800);

  // 4. Edit the return -> Bill Adjustment: unselect Bill-A, select Bill-B 300 -> F10
  const alert = await os.openReturn(app, cn);
  await app.note('Alert on opening the adjusted return: ' + (alert || '(none)'));
  const said = await os.tabSave(app);
  await app.screenshot('FE_OS_019_reopen');
  expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens again for the adjusted return. App said: ' + said).toBe(true);
  let rows = await os.adjRows(app);
  if (!rows.some((x) => x.ref === billB)) { await os.adjRefType(app, 'Agst Ref'); rows = await os.adjRows(app); }
  if ((rows.find((x) => x.ref === billA)?.adjusted ?? 0) > 0) await os.adjTick(app, billA);
  await os.adjTick(app, billB);
  expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount on Bill-B').toBe(300);
  await os.adjSave(app);
  await os.home(app);

  // 5. Outstanding
  r = await os.outstanding(app, party, 'FE_OS_019');
  expect(r.rows.find((x) => x.BillNo === billA)?.Outstanding, 'Bill-A balance').toBe(1000);
  expect(r.rows.find((x) => x.BillNo === billB)?.Outstanding, 'Bill-B balance').toBe(500);
  expect(r.rows.filter((x) => x.Outstanding < 0).length, 'no advance').toBe(0);
  expect(os.num(r.balance), 'party total').toBe(1500);
  await os.home(app);
});
