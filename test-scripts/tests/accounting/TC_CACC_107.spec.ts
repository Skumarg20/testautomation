// TC_CACC_107: Payment to a sundry creditor shows pending amounts as Cr in the adjustment window   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the case is trade:all). Test data the script makes itself: a NEW supplier
// (Sundry Creditors, created by om.purchaseBill when missing) and a 1,000 purchase bill (QA_Item_Exempt 20 x 50).
// Payment voucher steps copied from om.paymentAgainst (FE_OS_042); Outstanding Payable from om.outstandingPayable.
// Destructive: saves a purchase bill and a payment for the script's own new supplier (QA company only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

/** Type an amount key by key into the focused voucher cell (the grid keeps only typed keys, as os.receiptTo). */
async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.sleep(0.3); }
}

test("Payment to a sundry creditor shows pending amounts as Cr in the adjustment window → new Bill-By-Bill supplier with an unpaid purchase bill of 1,000 → Payment Cash Account 1,000 → the bill shows Cr → Space, F10, save → the bill leaves Outstanding Payable",
  { tag: ['@TC_CACC_107', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_107', createsData: true });
  const supplier = os.freshName('QA_Supplier_CACC_107');
  const inv = os.freshName('QA107').replace(/^QA107_/, 'Q107');
  let ref = '';

  await test.step("Precondition (sheet): Company: QA Billing General (the case is trade:all; any QA trade company can be used). Data: QA_Supplier_Reg (Sundry Creditors, Bill By Bill) with an unpaid purchase bill of 1000.", async () => {
    await app.useCompany(os.COMPANY);
    await om.purchaseBill(app, supplier, inv, 1000);
    const before = await om.outstandingPayable(app, supplier, 'TC_CACC_107_before');
    expect(before.rows.find((x) => x.text.includes(inv))?.Outstanding, 'the purchase bill of 1,000 is unpaid').toBe(1000);
  });

  await test.step("1-2. Open Accounting Trans. > Payment; the payment voucher list opens; Click Create (or press F2) to open a new payment", async () => {
    await os.home(app);
    await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create/F2' });
    await app.waitText('Payment Voucher');
    await app.sleep(3);
  });

  await test.step("3. In Payment Mode press Space, pick 'Cash Account' and press Enter", async () => {
    await app.press('Enter', { note: 'Payment Mode: Cash Account' });
    await app.sleep(1.5);
  });

  await test.step("4. Account = QA_Supplier_Reg, Enter; Date, Enter; Amount 1000, Enter", async () => {
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', supplier, { insideModal: true });
    await app.sleep(2);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: `Account ${supplier}` });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.press('Control+a');
    for (const ch of '1000') await app.press(ch, { note: 'Amount 1000' });
    await app.press('Enter');
    await app.sleep(1);
    await app.press('Enter', { note: 'Short amount 0' });
    await app.waitText('Bill Adjustment');
    await app.sleep(2);
  });

  await test.step("5. In Bill Adjustment read the side (Dr/Cr) of the purchase bill's pending amount", async () => {
    const rows = await os.adjRows(app);
    await app.note('Bill Adjustment rows: ' + JSON.stringify(rows));
    await app.screenshot('TC_CACC_107_side');
    const row = rows.find((r) => r.balance === 1000);
    expect(row, 'the purchase bill of 1,000 is offered').toBeTruthy();
    ref = row!.ref;
    expect(row!.balanceText, 'the pending amount shows Cr').toMatch(/Cr/);
    expect(row!.balanceText, 'not Dr').not.toMatch(/Dr/);
  });

  await test.step("6. Press Space on the bill, F10, then End to save", async () => {
    await os.adjTick(app, ref);
    expect((await os.adjFooter(app)).adjusted, 'the payment is adjusted against the bill').toBe(1000);
    await os.adjSave(app, 'Yes');
    await app.press('F10', { note: 'Save the payment' });
    await app.waitText('Saved Successfully');
    await app.click('role=button:Close', { optional: true, insideModal: true });
    await app.sleep(2);
    const after = await om.outstandingPayable(app, supplier, 'TC_CACC_107_after');
    expect(after.rows.filter((x) => x.text.includes(inv) && x.Outstanding !== 0).length, 'the bill leaves Outstanding Payable').toBe(0);
  });

  await os.home(app);
});
