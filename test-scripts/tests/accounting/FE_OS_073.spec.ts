// FE_OS_073: Deleting an advance receipt that is already adjusted against a bill   (P1, Negative)
// Expected: either the delete is refused, or the bill goes back to balance 600. A bill left at balance 0 with no receipt behind it is
//           a defect
// CONFLICT (sheet): no source says the delete is blocked; VOU-16 says it is not checked - the outcome is recorded.
// TODO live: CONFLICT refused vs allowed - record; the advance row's reference in the bill's Bill Adjustment window.
// Reviewer remark (sheet, FE_OS_027-029): the Bill Adjustment window does not open while the bill is created; the bill is saved,
// opened again and saved with the Tab key, which opens Bill Adjustment (os.tabSave).
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (QA_Party_OS_N10_<run>).
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Deleting an adjusted advance → new debtor → Receipt 1,000 as advance → Sale bill 600 → open it, Tab save → Bill Adjustment Agst Ref the advance → F10 → Receipt list: delete the advance → refused, or the bill is back to 600 (never 0 without a receipt)',
  { tag: ['@FE_OS_073', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_073', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_N10');
  await rs.newLedger(app, party);

  // 1. Receipt 1,000 Advance
  await os.receipt(app, party, 1000, []);
  // 2. Sale bill 600 adjusted against the advance (Tab-save flow)
  const bill = await os.saleBill(app, party, 600);
  await os.openBill(app, bill);
  await os.tabSave(app);
  expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens on the Tab save').toBe(true);
  await os.adjRefType(app, 'Agst Ref');
  const adv = (await os.adjRows(app)).find((x) => x.ref !== bill);
  expect(adv, 'the advance is offered').toBeTruthy();
  await os.adjTick(app, adv!.ref);
  await os.adjSave(app);
  await os.home(app);
  let r = await os.outstanding(app, party, 'FE_OS_073_adjusted');
  expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding ?? 0, 'bill closed by the advance').toBe(0);

  // 3. Delete the advance receipt
  const said = await rs.tryDeleteReceipt(app, party);
  const still = await rs.receiptListed(app, party);
  // 4. Outstanding
  r = await os.outstanding(app, party, 'FE_OS_073_after');
  const row = r.rows.find((x) => x.BillNo === bill);
  await app.note(`RECORD: delete answer "${said}"; receipt still listed: ${still}; bill row ${JSON.stringify(row ?? 'not listed')}`);
  if (still) {
    expect(row?.Outstanding ?? 0, 'refused: the bill stays adjusted').toBe(0);
  } else {
    expect(row, 'allowed: the bill is open again').toBeTruthy();
    expect(row!.Outstanding, 'allowed: the bill is back to 600').toBe(600);
  }
  await os.home(app);
});
