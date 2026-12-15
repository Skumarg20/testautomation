// FE_OS_034: Master end-to-end: MOP + receipt + return exceeding the remainder   (P1, Integration; was TC_ACC_166)
// Expected: bill balance 0; advance 100; party ledger 100 Cr; outstanding total = ledger
// Reviewer remark (applied): "Step 5 does not need" - the party ledger / Trial Balance step is left out, so the ledger
// part of the Expected is not checked; the outstanding total (advance 100 Cr) is.
// Return adjustment as the reviewer's sale-return remark: the return is saved, opened again and saved with Tab.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
// Control Room 'Mode of Payment required in Sale' = Yes (put back after the test).
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('End to end MOP + receipt + return over the remainder → Mode of Payment required in Sale = Yes → new debtor → Sale Bill 1,000 + MOP 300 → Receipt 200 Agst Ref → Sale Return 600 saved → open → Tab save → Agst Ref tick the bill (500) → F10 → 100 to Advance: Yes → Outstanding: bill 0, advance 100 Cr',
  { tag: ['@FE_OS_034', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_034', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  const party = os.freshName('QA_Party_OS_034');

  // 1. Sale bill 1,000 -> MOP 300 -> Save
  const bill = await om.saleBillCash(app, party, 1000, 300, { create: true });
  // 2. Receipt 200 Agst Ref the bill -> Save
  await os.receipt(app, party, 200, [bill]);
  // 3. Sale Return 600 -> adjust 500 -> Yes to Advance -> Save
  const cn = await os.saleReturn(app, party, 600);
  const rows = await om.openAdjustment(app, 'return', cn);
  expect(rows.find((x) => x.ref === bill)?.balance, 'bill balance before the return: 500').toBe(500);
  await os.adjTick(app, bill);
  expect((await os.adjFooter(app)).adjusted, 'the return adjusts 500').toBe(500);
  const prompt = await os.adjSave(app, 'Yes');
  // Live 14-Dec-2026: MargBooks says "100.00 Amount will be transfered into New Ref. Want to proceed ?" (Proceed): the
  // sheet says "Yes to Advance". The amount is checked; the wording softly, so the balances below still run.
  expect(prompt, 'prompt: 100 moves on').toMatch(/100(\.00)?\s+Amount will be transfer+ed into/i);
  expect.soft(prompt, 'prompt: 100 to Advance (sheet wording)').toMatch(/100(\.00)?\s+Amount will be transfer+ed into Advance/i);
  await os.home(app);

  // 4. Outstanding
  const r = await os.outstanding(app, party, 'FE_OS_034', { showAll: true });
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row ? row.Outstanding : 0, 'bill balance 0').toBe(0);
  expect(r.rows.some((x) => x.Outstanding === -100), 'advance 100').toBe(true);
  expect(os.num(r.balance), 'outstanding total 100').toBe(100);
  expect(r.balance, 'outstanding total Cr').toContain('Cr');
  await os.home(app);
});
