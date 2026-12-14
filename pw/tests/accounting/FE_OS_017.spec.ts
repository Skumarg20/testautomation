// FE_OS_017: Deleting an adjusted sale return restores the bill balance   (P1; was TC_ACC_089)
// Expected: bill balance 1,000; no credit row for the return
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale return is created. The return is
// saved first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Reviewer remark 2 (applied): a return cannot be deleted while it is adjusted with a bill. Seen live 11-Dec-2026:
// "Can't Delete/Cancel Sale Return, Adjustment Available, Please Rollback The Adjusted Bill And Try Deleting".
// So: the delete of the adjusted return is refused and changes nothing; the adjustment is rolled back from the bill
// (edit the bill -> Tab save -> Bill Adjustment -> New Ref -> F10); then the return is deleted.
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Adjusted sale return cannot be deleted until the adjustment is rolled back → new debtor → Sale Bill 1,000 → Sale Return 400 → Tab save → adjust to the bill → Delete the return: refused (Adjustment Available) → roll back from the bill (Tab save → New Ref → F10) → Delete the return → Outstanding: Balance 1,000, no credit row',
  { tag: ['@FE_OS_017', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_017', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_017');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  const cn = await os.saleReturn(app, party, 400);
  await os.adjustReturn(app, cn, [bill]);
  let r = await os.outstanding(app, party, 'FE_OS_017_adjusted');
  expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'balance after the 400 return').toBe(600);

  // 3a. Credit Note list -> three dots -> Delete -> Yes: refused while the return is adjusted
  const refused = await os.deleteReturn(app, cn);
  await app.note('Delete of the adjusted return said: ' + refused);
  await app.screenshot('FE_OS_017_refused');
  expect(refused, 'the adjusted return is not deleted').toMatch(/Can't Delete\/Cancel Sale Return, Adjustment Available/i);
  await os.saleReturnList(app);
  expect(await os.inList(app, cn), 'the return is still in the list').toBe(true);

  // 3b. Roll back the adjustment from the bill: edit the bill -> Tab save -> Bill Adjustment -> New Ref -> F10
  const alert = await os.openBill(app, bill);
  await app.note('Alert on opening the adjusted bill: ' + (alert || '(none)'));
  const said = await os.tabSave(app);
  expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save of the bill. App said: ' + said).toBe(true);
  await os.adjRefType(app, 'New Ref');
  await os.adjSave(app);
  await os.home(app);
  r = await os.outstanding(app, party, 'FE_OS_017_rolled_back');
  expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'bill balance after the roll back').toBe(1000);

  // 3c. Delete the return now
  const deleted = await os.deleteReturn(app, cn);
  await app.note('Delete after the roll back said: ' + deleted);
  expect(deleted, 'the return is deleted after the roll back').not.toMatch(/Can't Delete/i);
  await os.saleReturnList(app);
  expect(await os.inList(app, cn), 'the return left the list').toBe(false);

  // 4. Outstanding: bill 1,000, no credit row
  r = await os.outstanding(app, party, 'FE_OS_017');
  expect(r.rows.length, 'only the bill row (no credit row for the return)').toBe(1);
  expect(r.rows[0].BillNo).toBe(bill);
  expect(r.rows[0].Outstanding, 'Balance').toBe(1000);
  await os.home(app);
});
