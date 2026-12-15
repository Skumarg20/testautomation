// FE_OS_066: Paise in a partial receipt: report balance is in whole rupees while the ledger keeps paise   (P1, Edge)
// Expected: per code the report balance = cast(1000.60 as decimal(20)) - cast(400.40 as decimal(20)) = 1001 - 400 = 601 while the
//           ledger closing = 600.20; record both; ANY difference is a money-display defect (asserted soft: report = ledger)
// CONFLICT (sheet): code gives whole units; testers and careportal expect the report to equal the ledger (TC_CACC_050).
// TODO live: CONFLICT 601 vs 600.20 - the lead decides whether it is accepted.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; 'Round off Required in Sale?' = None for the test (put back automatically); a NEW Bill-By-Bill
// debtor per run (QA_Party_OS_N01_<run>). Data fix: bill 1,000.60 = QA_Item_Exempt 20.012 x 50 (rate 1000.60 is above the item's
// M.R.P.). TODO live: a quantity with 3 decimals is accepted for this item's unit.
// Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Paise in the outstanding → Round off None → new debtor → bill 1,000.60 → receipt 400.40 Agst the bill → Outstanding bill balance and ledger closing recorded → ledger 600.20 Dr; report balance equals the ledger',
  { tag: ['@FE_OS_066', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_066', createsData: true });
  await app.useCompany(os.COMPANY);
  // 1. Round off None
  await app.ensureSetting('Round off Required in Sale? = None');
  const party = os.freshName('QA_Party_OS_N01');

  // 2. Bill 1,000.60
  const bill = await os.saleBill(app, party, 1000.6, { create: true });
  // 3. Receipt 400.40 Agst the bill, Adjusted Amt. 400.40
  await os.receiptTo(app, party, 400.4);
  await os.adjRefType(app, 'Agst Ref');
  await os.adjTick(app, bill);
  await os.adjType(app, bill, 400.4);
  await os.adjSave(app);
  await os.saveReceipt(app);

  // 4. Outstanding; 5. ledger closing
  const r = await os.outstanding(app, party, 'FE_OS_066');
  const row = r.rows.find((x) => x.BillNo === bill);
  const led = await rs.ledgerBalance(app, party);
  await app.note(`RECORD: report balance ${row?.Outstanding} (code predicts 601), list ${r.balance}; ledger closing ${led} (600.20 expected)`);
  expect(os.num(led), 'ledger closing keeps paise').toBe(600.2);
  expect(led).toContain('Dr');
  expect.soft(row?.Outstanding, 'report balance = ledger (a difference is a money-display defect)').toBe(600.2);
  expect.soft(os.num(r.balance), 'party total = ledger').toBe(600.2);
  await rs.home(app);
});
