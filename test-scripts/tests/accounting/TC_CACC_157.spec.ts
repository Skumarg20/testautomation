// TC_CACC_157: Debit note against a purchase bill reduces the bill balance in payment adjustment   (P1; jira MBC-15772)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) used the shared supplier QA_Supplier_Reg, a 1,120 bill and a 120 debit note, not the
// sheet's 56,700 / 1,575 / 55,125; it is overwritten here.
// Test data the script makes itself (fresh names per run):
//   - a NEW supplier QA_Supp_C157_<time> (Sundry Creditors, created in the purchase bill's Select Party window by
//     lib/outstandingMoreSteps.purchaseBill; the case's QA_Supplier_Reg);
//   - purchase bill 56,700 = QA_Item_Exempt (0% GST) 1,134 x 50, Invoice No. QA<time>;
//   - debit note 1,575 adjusted against it (Dr supplier, Cr 'Purchase', as the YAML's debit-note steps).
// Data notes: company QA GST Billing General (os.COMPANY). Payment single entry (Ctrl+F2), Cash Account mode.
// Payable report: lib/outstandingMoreSteps.outstandingPayable (route seen live 14-Dec-2026, FE_OS_041).
// Destructive: creates a supplier, a purchase bill, a debit note and a payment in the QA company. They are kept: the
// supplier is this run's own and nothing else refers to it.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const BILL = 56700;
const DEBIT = 1575;
const NET = BILL - DEBIT;   // 55,125

/** Ledger Master window of a voucher line: search and take the ledger. */
async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.sleep(0.3); }
}

/** Accounting Trans. > Debit Note > Create: Dr supplier `amount` -> Bill Adjustment: the bill of `billAmount` -> F10; Cr Purchase -> F10. */
async function debitNote(app: App, supplier: string, amount: number, billAmount: number): Promise<void> {
  await os.home(app);
  await app.openScreen('debit_note');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  await app.press('F2', { note: 'Create' });
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]', note: 'Date: today' });
  await pickLedger(app, supplier);                                   // line 1 Dr
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Dr of line 1' });
  await digits(app, '#txt-drAmount-0', amount);
  await app.press('Enter', { target: '#txt-drAmount-0', note: `Dr ${amount}` });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  await os.adjRefType(app, 'Agst Ref');
  const row = (await os.adjRows(app)).find((r) => r.invoice === billAmount);
  expect(row, `the purchase bill of ${billAmount} is offered to the debit note`).toBeTruthy();
  await os.adjTick(app, row!.ref);
  await os.adjSave(app);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2 (Cr)' });
  await pickLedger(app, 'Purchase');
  await app.assertVisible(`xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(translate(normalize-space(.),",",""),"${amount.toFixed(2)}")]`);
  await app.press('F10', { note: 'Save the debit note' });
  await app.waitText('Format', { note: 'Saved: print window' });
  await app.click('role=button:Close', { insideModal: true, optional: true });
  await app.sleep(2);
  await os.home(app);
}

test('Debit note against a purchase bill reduces the bill balance in payment adjustment',
  { tag: ['@TC_CACC_157', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_157', createsData: true });
  const supplier = os.freshName('QA_Supp_C157');
  const inv = os.freshName('QAINV').replace(/^QAINV_/, 'QA');

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    // precondition: purchase bill 56,700 for the supplier and a debit note of 1,575 adjusted against it
    await om.purchaseBill(app, supplier, inv, BILL);
    await debitNote(app, supplier, DEBIT, BILL);
  });

  await test.step('2-3. Open Accounting Trans. > Payment > Create (Double Entry if asked); Dr QA_Supplier_Reg, amount 55125, Enter: Bill Adjustment opens', async () => {
    await os.home(app);
    await app.press('Control+F2', { note: 'Payment (Ctrl+F2)' });
    await app.waitText('Payment Voucher');
    await app.press('F2', { ifText: 'Payment Voucher List', note: 'List opened: Create' });
    await app.sleep(2);
    await app.press('Enter', { note: 'Payment Mode: Cash Account' });
    await app.sleep(1.5);
    await app.press('Space', { target: '#txt-ledgerLinkID-0', optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await pickLedger(app, supplier);
    await digits(app, '#txt-drAmount-0', NET);
    await app.press('Enter', { target: '#txt-drAmount-0', note: `Amount ${NET}` });
    await app.sleep(1.5);
    await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short amount 0' });
    await app.waitText('Bill Adjustment');
    await app.sleep(1.5);
  });

  let ref = '';
  await test.step('4. Read the Balance of the purchase bill', async () => {
    const rows = await os.adjRows(app);
    await app.note(`Bill Adjustment rows: ${JSON.stringify(rows)}`);
    const row = rows.find((r) => r.invoice === BILL);
    expect(row, `the purchase bill of ${BILL} is listed`).toBeTruthy();
    expect(row!.balance, 'the bill balance shows 55,125 (56,700 - 1,575)').toBe(NET);
    ref = row!.ref;
  });

  await test.step('5. Tick the bill (Space), Adjusted 55125, F10', async () => {
    await os.adjTick(app, ref);
    const foot = await os.adjFooter(app);
    expect(foot.adjusted, 'Adjusted Amount 55,125').toBe(NET);
    await os.adjSave(app);
  });

  await test.step('6. Cr Cash or QA_Bank_1, F10 / End', async () => {
    // single entry: the Cr side is the Payment Mode (Cash Account) chosen in step 2
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save the payment' });
    await app.waitText('Saved Successfully', { note: "'Payment Voucher Saved Successfully'" });
    expect(await toasts(), 'the payment is saved').toMatch(/Payment Voucher Saved Successfully/i);
    await app.click('role=button:Close', { optional: true, insideModal: true });
    await app.sleep(2);
    await os.home(app);
  });

  await test.step('7. Open Outstanding Report > Payable for QA_Supplier_Reg', async () => {
    const r = await om.outstandingPayable(app, supplier, 'TC_CACC_157_payable');
    const open = r.rows.filter((x) => x.Outstanding !== 0);
    expect(open, 'after the payment the bill is closed (outstanding 0)').toEqual([]);
    await os.home(app);
  });
});
