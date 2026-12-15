// FE_OS_024: Full sale return on a part-paid bill leaves the paid amount as party credit   (P1, Edge; was TC_ACC_114)
// Expected: bill balance 0; party credit 300 (advance); ledger 300 Cr
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale return is created. The return is
// saved first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
// Control Room 'Mode of Payment required in Sale' = Yes (put back after the test).
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Full return on a part-paid bill leaves 300 credit → Mode of Payment required in Sale = Yes → new debtor → Sale Bill 1,000 → MOP Cash 300 → Sale Return 1,000 saved → open the return → Tab save → Bill Adjustment Agst Ref: bill Balance 700 → tick (700) → F10 → 300 to Advance: Yes → Outstanding: bill 0, advance 300 → ledger 300 Cr',
  { tag: ['@FE_OS_024', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_024', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  const party = os.freshName('QA_Party_OS_024');

  // 1. Sale bill 1,000 -> MOP Cash 300 -> Save
  const bill = await om.saleBillCash(app, party, 1000, 300, { create: true });

  // 2. Sale Return 1,000 (saved unadjusted) -> open it -> Tab save -> Bill Adjustment: bill Balance 700; adjust 700 -> F10 -> Yes (300 to Advance)
  const cn = await os.saleReturn(app, party, 1000);
  const rows = await om.openAdjustment(app, 'return', cn);
  const b = rows.find((x) => x.ref === bill);
  expect(b, 'the bill is offered').toBeTruthy();
  expect(b!.balance, 'bill shows Balance 700').toBe(700);
  await os.adjTick(app, bill);
  expect((await os.adjFooter(app)).adjusted, 'adjusted 700').toBe(700);
  const prompt = await os.adjSave(app, 'Yes');
  await app.note('Advance prompt: ' + prompt);
  // Live 14-Dec-2026: the app says '300.00 Amount will be transfered into New Ref.'; the sheet says 'to Advance'. The
  // amount is checked; the wording softly, so the balances below still run (as FE_OS_034).
  expect(prompt, 'prompt: 300 to be transferred').toMatch(/300(\.00)?\s+Amount will be transfer+ed into/i);
  expect.soft(prompt, 'prompt: 300 to Advance (sheet wording)').toMatch(/300(\.00)?\s+Amount will be transfer+ed into Advance/i);
  await os.home(app);

  // 3. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_024', { showAll: true });
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row ? row.Outstanding : 0, 'bill balance 0').toBe(0);
  expect(r.rows.some((x) => x.Outstanding === -300), 'party credit 300 (advance row)').toBe(true);
  expect(os.num(r.balance), 'party 300').toBe(300);
  expect(r.balance, 'party 300 Cr').toContain('Cr');

  // ledger 300 Cr
  const led = await om.ledgerBalance(app, party);
  expect(os.num(led), 'ledger 300').toBe(300);
  expect(led, 'ledger Cr').toContain('Cr');
});
