// FE_OS_011: One receipt split across two bills closes both   (P2; was TC_ACC_081)
// Expected: footer Selected Bills 2, Adjusted 1,000, Pending 0; both bills balance 0 (party not listed); no advance
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('One receipt closes two bills → new debtor → Sale Bill 600 → Sale Bill 400 → Receipt 1,000 → Bill Adjustment: Space on both (600 + 400), Selected Bills 2, Adjusted 1,000, Pending 0 → F10 → Save → Outstanding: nothing left, no advance',
  { tag: ['@FE_OS_011', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_011', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_011');

  const bill1 = await os.saleBill(app, party, 600, { create: true });
  const bill2 = await os.saleBill(app, party, 400);
  expect(bill2, 'two different bills').not.toBe(bill1);

  // 3. Receipt 1,000 -> Space on Bill-1 (600) then Bill-2 (400)
  await os.receiptTo(app, party, 1000);
  await os.adjTick(app, bill1);
  await os.adjTick(app, bill2);
  const f = await os.adjFooter(app);
  await app.screenshot('FE_OS_011_adjustment');
  expect(f.selected, 'Selected Bills').toBe(2);
  expect(f.adjusted, 'Adjusted Amount').toBe(1000);
  expect(f.pending, 'Pending Amount').toBe(0);
  const prompt = await os.adjSave(app);
  expect(prompt, 'no advance prompt').toBe('');
  await os.saveReceipt(app);

  // 4. Outstanding: both closed, no advance
  const r = await os.outstanding(app, party, 'FE_OS_011');
  expect(r.rows.filter((x) => x.Outstanding !== 0).length, 'no open bill and no advance row').toBe(0);
  expect(r.listed ? os.num(r.balance) : 0, 'party not listed / 0').toBe(0);
  await os.home(app);
});
