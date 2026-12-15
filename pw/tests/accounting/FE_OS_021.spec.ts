// FE_OS_021: Mode of Payment above the bill total does not create an advance   (P2, Negative; was TC_ACC_109)
// Expected: no advance is created from a bill (H7). Either the excess is refused or a refund row of -200 is placed
// (pos-counter-sale 5.2 tryAutoRefund). Outstanding for the bill: balance 0, no advance row
// CONFLICT (sheet): sources disagree (refund row vs a block) - the test accepts either and records which one happened.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0);
// Control Room 'Mode of Payment required in Sale' = Yes (put back after the test).
// Data fix (as FE_OS_001-020, found live): QA_Item_Nil is not in the company, so the 0% item is QA_Item_Exempt at rate 50
// and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts, lib/outstandingMoreSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Mode of Payment above the bill total makes no advance → Mode of Payment required in Sale = Yes → new debtor → Sale Bill 1,000 → Save → Mode Of Payment: Cash 1,200 → SAVE → refused, or saved with a refund row -200 → Outstanding: bill balance 0, no advance row',
  { tag: ['@FE_OS_021', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_021', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Sale = Yes');
  const party = os.freshName('QA_Party_OS_021');

  // 1. Sale bill 1,000 -> Save -> Mode of Payment: Cash 1,200
  await os.newSaleBill(app);
  await os.createParty(app, party);
  await os.itemLine(app, 1000);
  const bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await om.mopOpen(app);
  await om.mopCash(app, 1200);
  const mopText = (await om.windowsText(app)).replace(/\s+/g, ' ');
  await app.note(`Mode Of Payment window with Cash 1,200: ${mopText.slice(0, 600)}`);
  await app.screenshot('FE_OS_021_mop');

  // 2. Try to save; note any message or refund row
  const said = await om.mopSave(app);
  const saved = /Sale Bill Saved Successfully/i.test(said);
  await app.note(`Save with Cash 1,200: ${saved ? 'SAVED' : 'NOT saved'}; app said: ${said || '(nothing)'}; refund row -200 shown: ${/-\s*200/.test(mopText)}`);
  // TODO live: record which behaviour MargBooks has (refund row -200 vs a refusal) and tell the lead (sheet conflict)
  if (saved) {
    await os.home(app);
  } else {
    expect(said.length > 0 || /Tender|exceed|more than|greater/i.test(await om.windowsText(app)), 'a refused save shows a message').toBe(true);
    await os.leave(app);
  }

  // 3. Outstanding: the bill has balance 0 and there is no advance
  const r = await os.outstanding(app, party, 'FE_OS_021');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row ? row.Outstanding : 0, 'bill balance 0').toBe(0);
  expect(r.rows.filter((x) => x.Outstanding < 0).length, 'no advance row').toBe(0);
  expect(r.listed ? os.num(r.balance) : 0, 'party total 0 (no advance)').toBe(0);
  await os.home(app);
});
