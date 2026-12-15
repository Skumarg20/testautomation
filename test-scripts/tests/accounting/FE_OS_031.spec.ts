// FE_OS_031: After un-adjusting the receipt the bill can be deleted and the receipt stays as advance   (P2; was TC_ACC_148)
// Expected: delete allowed; no bill row; advance 600
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
// Un-adjust steps as FE_OS_009 (Receipt list > Modify > Bill Adjustment > unselect > F10 > Yes (Advance) > Save).
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Un-adjust, then the bill can be deleted → new debtor → Sale Bill 1,000 → Receipt 600 Agst Ref → Receipt Modify → unselect the bill → Advance → Save → Bill list → Delete → Yes → allowed → Outstanding: no bill row, advance 600',
  { tag: ['@FE_OS_031', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_031', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_031');

  // 1-2. Sale bill 1,000; receipt 600 adjusted to it
  const bill = await os.saleBill(app, party, 1000, { create: true });
  await os.receipt(app, party, 600, [bill]);

  // 3. Edit receipt -> unselect the bill -> Advance -> Save
  await os.openReceipt(app, party);
  await os.receiptAmount(app, party, 600);
  await os.adjTick(app, bill);
  expect((await os.adjFooter(app)).adjusted, 'nothing adjusted after unselecting').toBe(0);
  const prompt = await os.adjSave(app, 'Yes');
  expect(prompt, 'prompt: the amount goes to Advance').toMatch(/Advance/i);
  await os.receiptCashAndSave(app, 600);

  // 4. Delete the bill
  const said = await os.deleteBill(app, bill);
  expect(said, 'delete allowed').not.toMatch(/Can't Delete|cannot be deleted|Adjustment Found/i);
  await os.saleBillList(app);
  expect(await os.inList(app, bill), 'the bill left the list').toBe(false);

  // 5. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_031');
  expect(r.rows.filter((x) => x.BillNo === bill).length, 'no bill row').toBe(0);
  expect(r.rows.some((x) => x.Outstanding === -600), 'advance 600').toBe(true);
  expect(os.num(r.balance), 'party 600').toBe(600);
  expect(r.balance, 'party 600 Cr').toContain('Cr');
  await os.home(app);
});
