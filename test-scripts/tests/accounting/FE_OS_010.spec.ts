// FE_OS_010: Receipt with no bill selected is saved as an advance   (P2; was TC_ACC_080)
// Expected: no bill rows; one advance row 600 Cr for the party; the advance is offered under Agst Ref in later adjustments
// Reviewer's flow for the adjustment window of a sale bill: it opens only when the bill is saved with the Tab key,
// so step 3 saves a small bill (QA_Item_Exempt 2 x 50 = 100) with Tab, reads the window, and closes it with Esc.
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Receipt without a bill is an advance → new debtor → Receipt 600, no bill selected → F10 → Yes (Advance) → Save → Outstanding: no bill row, 600 Cr → Sale Bill saved with Tab → Bill Adjustment → Agst Ref offers the 600 Cr advance → Esc',
  { tag: ['@FE_OS_010', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_010', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_010');

  // precondition: the new party (made from the Select Party window of a sale bill that is not saved)
  await os.newSaleBill(app);
  await os.createParty(app, party);
  await os.leave(app);

  // 1. Receipt 600 -> Bill Adjustment: no bill -> F10 -> Advance; Save
  await os.receiptTo(app, party, 600);
  const prompt = await os.adjSave(app, 'Yes');
  await app.note('Advance prompt: ' + prompt);
  await os.saveReceipt(app);

  // 2. Outstanding: no bill rows, 600 Cr
  const r = await os.outstanding(app, party, 'FE_OS_010');
  expect(r.rows.filter((x) => x.Outstanding > 0).length, 'no bill rows').toBe(0);
  if (r.listed) {
    expect(os.num(r.balance), 'party 600').toBe(600);
    expect(r.balance, 'party 600 Cr').toContain('Cr');
  }

  // 3. Sale bill for the party up to the Bill Adjustment window (Tab save): the advance is offered under Agst Ref
  await os.newSaleBill(app);
  await os.pickParty(app, party);
  await os.itemLine(app, 100);
  const said = await os.tabSave(app);
  expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save. App said: ' + said).toBe(true);
  await os.adjRefType(app, 'Agst Ref');
  const rows = await os.adjRows(app);
  await app.note('Agst Ref rows: ' + JSON.stringify(rows));
  await app.screenshot('FE_OS_010_adjustment');
  expect(rows.some((x) => x.balance === 600 && /Cr/.test(x.balanceText)), 'the 600 Cr advance is offered under Agst Ref').toBe(true);
  await os.leave(app);
});
