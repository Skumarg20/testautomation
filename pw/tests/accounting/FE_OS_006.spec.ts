// FE_OS_006: Receipt larger than the bill: bill closes and the excess becomes an advance after confirmation   (P1; was TC_ACC_075)
// Expected: prompt '300 Amount will be transfered into Advance. Want to proceed ?'; after save the bill balance is 0
// (row gone); an advance of 300 (Cr) exists for the party and is offered in the next adjustment window
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Excess receipt becomes an advance → new debtor → Sale Bill 1,000 → Receipt 1,300 Agst Ref the bill (1,000) → F10 → prompt 300 to Advance → Yes → Save → Outstanding: bill gone, advance 300 Cr → next Sale Bill saved with Tab → Bill Adjustment Agst Ref offers the 300 Cr advance → Esc',
  { tag: ['@FE_OS_006', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_006', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_006');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  // 2. Receipt 1,300 -> Agst Ref, Space on the bill (fills 1,000) -> F10
  await os.receiptTo(app, party, 1300);
  await os.adjTick(app, bill);
  expect((await os.adjFooter(app)).adjusted, 'the bill takes 1,000').toBe(1000);
  // 3. Yes to the prompt about the pending amount; Save
  const prompt = await os.adjSave(app, 'Yes');
  await app.note('Advance prompt: ' + prompt);
  expect(prompt, 'prompt about moving the pending 300 to Advance').toMatch(/300(\.00)?\s+Amount will be transfer+ed into Advance/i);
  await os.saveReceipt(app);

  // 4. Outstanding: bill row gone, advance 300 Cr
  const r = await os.outstanding(app, party, 'FE_OS_006');
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row ? row.Outstanding : 0, 'bill balance 0 (row gone)').toBe(0);
  expect(os.num(r.balance), 'party net 300').toBe(300);
  expect(r.balance, 'party net is Cr (advance)').toContain('Cr');

  // 5. Next adjustment window: a sale bill for the party saved with Tab (reviewer: the window opens on the Tab save) ->
  //    Agst Ref offers the advance. (A new receipt is Cr itself: its window lists only Dr bills, so the advance is not there.)
  await os.newSaleBill(app);
  await os.pickParty(app, party);
  await os.itemLine(app, 100);
  const said = await os.tabSave(app);
  expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens after the Tab save. App said: ' + said).toBe(true);
  await os.adjRefType(app, 'Agst Ref');
  const rows = await os.adjRows(app);
  await app.note('Agst Ref rows: ' + JSON.stringify(rows));
  await app.screenshot('FE_OS_006_adjustment');
  expect(rows.some((x) => x.balance === 300 && /Cr/.test(x.balanceText)), 'the 300 Cr advance is offered').toBe(true);
  await os.leave(app);
});
