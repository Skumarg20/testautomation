// TC_CACC_056: Bill shown as partly adjusted in outstanding when it was never adjusted (MB-037419)   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW supplier QA_Supplier_New_<time> (Sundry Creditors, made from the purchase
// bill's Select Party window by om.createSupplier) with one purchase bill of 1,000 (QA_Item_Exempt 20 x 50, Invoice No.
// QA056_<time>), no payment.
// Data notes: company QA GST Billing General (os.COMPANY). Purchase bill, Outstanding Payable (/partymaster/outstanding-payable-report)
// and the payment voucher steps come from lib/outstandingMoreSteps.ts (FE_OS_041/042, seen live 14-Dec-2026). The
// payment is written out here (om.paymentAgainst does not read the Bill Adjustment rows).
// QUESTION: the new ledger's Balancing Method is left at its default (Bill By Bill for a new debtor, FE_OS_*); not seen for a supplier.
// Destructive: creates a supplier, a purchase bill and a payment in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

/** The bill-wise payable rows of `supplier` that belong to the invoice `inv`. */
async function payable(app: App, supplier: string, inv: string, shot: string): Promise<om.PayRow[]> {
  const r = await om.outstandingPayable(app, supplier, shot);
  return r.rows.filter((x) => x.text.includes(inv));
}

test('Bill shown as partly adjusted in outstanding when it was never adjusted (MB-037419)',
  { tag: ['@TC_CACC_056', '@p2', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_056', createsData: true });
  const supplier = os.freshName('QA_Supplier_New');
  const inv = os.freshName('QA056').replace('_', '');
  let adjusted = 0;

  await test.step('Precondition: new supplier QA_Supplier_New (Sundry Creditors, Bill By Bill) with one purchase bill of 1000 and no payment', async () => {
    await app.useCompany(os.COMPANY);
    await om.purchaseBill(app, supplier, inv, 1000);
  });

  await test.step('1-2. Open Report > Outstanding Report > Payable > Ledger Wise and open QA_Supplier_New; note the bill\'s BillAmt, Adjustment and Outstanding', async () => {
    const rows = await payable(app, supplier, inv, 'TC_CACC_056_before');
    expect(rows.length, `the bill ${inv} is listed once`).toBe(1);
    expect(rows[0].BillAmt, 'BillAmt 1000').toBe(1000);
    expect(rows[0].Adjustment, 'before payment: Adjustment is blank / 0 (not partly adjusted)').toBe(0);
    expect(rows[0].Outstanding, 'before payment: Outstanding 1000').toBe(1000);
  });

  await test.step('3-4. Open Accounting Trans. > Payment; the payment voucher list opens; click Create (or press F2) to open a new payment', async () => {
    await os.home(app);
    await app.openScreen('payment');
    await app.waitText('Payment Voucher');
    await app.press('F2', { ifText: 'Payment Voucher List', note: 'Create/F2' });
    await app.sleep(2);
  });

  await test.step("5. In Payment Mode press Space, pick 'Cash Account' and press Enter", async () => {
    // the mode box offers Cash Account first (om.paymentAgainst / os.receiptTo: Enter keeps it)
    await app.press('Enter', { note: 'Payment Mode: Cash Account' });
    await app.sleep(1.5);
  });

  await test.step('6. Account = QA_Supplier_New, Enter; Date today, Enter; Amount 1000, Enter', async () => {
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
    await app.sleep(2);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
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

  await test.step('7. In Bill Adjustment press Space on the purchase bill (Adjusted Amt. fills 1000)', async () => {
    await app.click(`xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"${inv}")]]`, { insideModal: true, note: `Bill ${inv}` });
    await app.press('Space', { note: 'Select the bill' });
    await app.sleep(1.5);
    const rows = await os.adjRows(app);
    // the new supplier has this one bill only: its row is found by the invoice number, else it is the only row
    const row = rows.find((r) => inv.startsWith(r.ref) || r.ref.startsWith(inv.slice(0, 12))) ?? (rows.length === 1 ? rows[0] : undefined);
    await app.note(`Bill Adjustment rows: ${JSON.stringify(rows)}`);
    expect(row, `the purchase bill ${inv} is in Bill Adjustment`).toBeTruthy();
    adjusted = row!.adjusted;
    expect(adjusted, 'Bill Adjustment accepts the full 1000 (Adjusted Amt. 1000)').toBe(1000);
    expect((await os.adjFooter(app)).pending, 'nothing is left pending').toBe(0);
  });

  await test.step('8. Press F10 to close the window, then End to save the payment', async () => {
    await os.adjSave(app, 'Yes');
    const toasts = os.watchToasts(app);
    await app.press('End', { note: 'End: save the payment' });
    await app.sleep(3);
    if (!/Saved Successfully/i.test(await toasts())) await app.press('F10', { optional: true, unlessText: 'Saved Successfully', note: 'F10 save (End did not save)' });
    await app.waitText('Saved Successfully');
    await app.click('role=button:Close', { optional: true, insideModal: true });
    await app.sleep(2);
    await os.home(app);
  });

  await test.step('9. Open Outstanding Payable for the supplier again', async () => {
    const rows = await payable(app, supplier, inv, 'TC_CACC_056_after');
    expect(rows.length, 'after saving the bill is gone from the outstanding (zero balance rows are dropped)').toBe(0);
  });

  await os.home(app);
});
