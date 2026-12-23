// FE_OS_042: Supplier outstanding after bill 5,000, returns 1,000 + 1,500 and payment 1,000   (P2; was TC_CPUR_134)
// Expected: bill balance 1,500
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General; Control Room 'Mode of Payment required in Purchase' = Yes (put back after the test).
// Data: 'Fresh QA supplier' -> QA_Supplier_Reg (Bill-By-Bill supplier of TC_CPUR_134); this run's rows are found by
// its own Invoice No. / Dr. Note numbers. Item QA_Item_Exempt at 50 (5,000 = 100 x 50; 1,000 = 20 x 50; 1,500 = 30 x 50).
// TODO live: (as TC_CPUR_134's FIXME) where the returns are adjusted inside a MODIFIED purchase bill: this spec
// expects the bill's Bill Adjustment window after the Mode Of Payment SAVE (Agst Ref -> tick both returns -> F10).
// TODO live: whether a purchase return opens Bill Adjustment on save (it is kept unadjusted: F10 -> advance Yes).
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";
import * as om from "../../lib/outstandingMoreSteps";

test('Supplier outstanding after returns and payment → Mode of Payment required in Purchase = Yes → Purchase Bill QA_Supplier_Reg 5,000 → Purchase Return 1,000 → Purchase Return 1,500 → modify the bill → MOP Cash 1,000 → Bill Adjustment Agst Ref tick both returns → F10 → Outstanding Payable: bill balance 1,500',
  { tag: ['@FE_OS_042', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_042', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('Mode of Payment required in Purchase = Yes');
  const inv = os.freshName('QA042');

  // 1. Purchase bill 5,000 (nothing paid)
  await om.purchaseBill(app, om.SUPPLIER, inv, 5000);
  // 2. Purchase return 1,000; return 1,500 (unadjusted)
  const r1 = await om.purchaseReturn(app, om.SUPPLIER, 1000);
  const r2 = await om.purchaseReturn(app, om.SUPPLIER, 1500);

  // 3. Modify the bill and adjust both returns; pay 1,000 by MOP
  await om.openPurchaseBill(app, inv);
  // Live 15-Dec-2026: 'Mode Of Payment' text was on the page before its window was drawn: F10 until the window's cash
  // box shows (om.mopOpen)
  await om.mopOpen(app);
  await om.mopCash(app, 1000);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'SAVE in Mode Of Payment' });
  await app.waitText('Bill Adjustment');
  await os.adjRefType(app, 'Agst Ref');
  const rows = await os.adjRows(app);
  await app.note('Bill Adjustment of the purchase bill: ' + JSON.stringify(rows));
  await os.adjTick(app, r1);
  await os.adjTick(app, r2);
  expect((await os.adjFooter(app)).adjusted, 'both returns adjusted (2,500)').toBe(2500);
  // Live 15-Dec-2026: the bill was updated (list status Partial) but the short toast was gone before waitText read it:
  // the toasts are watched from before the save
  const saveToasts = os.watchToasts(app);
  await os.adjSave(app, 'Yes');
  // Live 15-Dec-2026 (rerun): os.adjSave arms its own toast watch, which resets this one (same page store), so the
  // toast text can come back empty although the bill is updated. The hard proof is the Outstanding Payable check
  // below (bill balance 1,500 = 5,000 - 1,000 cash - 2,500 returns): it only holds if the update was saved.
  for (let t = 0; t < 20 && !/Purchase Bill Updated Successfully/i.test(await saveToasts()); t++) await app.sleep(0.5);
  await app.note(`Purchase bill update toast: ${(await saveToasts()) || '(not caught; the Outstanding check below proves the save)'}`);
  await os.home(app);

  // 4. Outstanding Payable
  const r = await om.outstandingPayable(app, om.SUPPLIER, 'FE_OS_042');
  const row = r.rows.find((x) => x.text.includes(inv));
  expect(row, `the bill ${inv} is outstanding`).toBeTruthy();
  expect(row!.Outstanding, 'bill balance 1,500 (5,000 - 1,000 - 1,500 - 1,000)').toBe(1500);
  await os.home(app);
});
