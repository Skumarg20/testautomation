// FE_OS_037: Payment to supplier against the purchase clears payable and lowers cash   (P1, Integration; was TC_COTH_178, absorbs TC_CACC_056, TC_COTH_173)
// Expected (sheet "Outstanding", D:/TestCases.xlsx, "Verified" 21-Dec-2026): payable outstanding 0; supplier ledger 0;
// cash book - the payment. Steps as TC_COTH_178 (payment keys as outstandingMoreSteps.paymentAgainst, FE_OS_043).
// The sheet's 1,120 is the TC_COTH_172 chain bill: the script makes its own unpaid purchase bill of 1,000 for a NEW
// supplier per run and pays the full value. Company QA GST Billing General. Destructive: a purchase bill and a payment.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const AMOUNT = 1000;
const CASH = 'Cash Account';   // the cash ledger's name in Ledger Master (FE_OS_023 passed with it)
const LAST = '(//ngb-modal-window)[last()]';
const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);

test('Payment to supplier against the purchase clears payable and lowers cash → new supplier, purchase ₹1,000 → Payment Cash 1,000 against the bill (Adjusted 1,000.00) → saved → supplier balance 0, payable 0 → Cash - 1,000',
  { tag: ['@FE_OS_037', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_037', createsData: true });
  const supplier = os.freshName('QA_Sup_OS_037');
  const inv = `QA037-${String(Date.now()).slice(-6)}`;
  let cash0 = 0;

  await test.step('Precondition: the purchase bill to the test supplier is unpaid; note the Cash book closing balance', async () => {
    await app.useCompany(os.COMPANY);
    await om.purchaseBill(app, supplier, inv, AMOUNT);
    cash0 = signed(await om.ledgerBalance(app, CASH));
    await app.note(`Cash before: ${cash0}`);
  });

  await test.step('1. Open Accounting Trans. > Payment > Create (the case gives shortcut Ctrl+F2)', async () => {
    await os.home(app);
    await app.press('Control+F2', { note: 'Payment (Ctrl+F2)' });
    await app.waitText('Payment Voucher');
    await app.press('F2', { ifText: 'Payment Voucher List', note: 'Create' });
    await app.sleep(2);
  });

  await test.step("2. Keep Payment Mode 'Cash Account' (Enter)", async () => {
    await app.press('Enter', { note: 'Payment Mode: Cash Account' });
    await app.sleep(1.5);
  });

  await test.step('3. In the ledger cell press Space, pick the supplier, Enter', async () => {
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.fill(`xpath=${LAST}//input[@id="SearchBox"]`, supplier, { insideModal: true });
    await app.sleep(2);
    await app.click(`xpath=${LAST}//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: supplier });
    await app.press('Enter');
    await app.sleep(1.5);
  });

  await test.step('4. Amount 1000 (the bill value), Enter, Enter', async () => {
    await app.press('Control+a');
    for (const ch of String(AMOUNT)) await app.press(ch, { note: `Amount ${AMOUNT}` });
    await app.press('Enter');
    await app.sleep(1);
    await app.press('Enter', { note: 'Short amount 0' });
    await app.waitText('Bill Adjustment');
    await app.sleep(2);
  });

  await test.step("5. In the 'Bill Adjustment' window tick the purchase bill; check Adjusted Amount = the bill value 1,000.00", async () => {
    await app.click(`xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"${inv}")]]`, { insideModal: true, note: `Bill ${inv}` });
    await app.press('Space', { note: 'Tick the bill' });
    await app.sleep(1.5);
    expect((await os.adjFooter(app)).adjusted, `Adjusted Amount ${AMOUNT.toFixed(2)}`).toBe(AMOUNT);
  });

  await test.step('6. Press F10 to save the adjustment and F10 to save the payment', async () => {
    await os.adjSave(app, 'Yes');
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save the payment' });
    for (let t = 0; t < 30 && !/Saved Successfully/i.test(await toasts()) && !(await os.seen(app, 'Saved Successfully')); t++) await app.sleep(0.5);
    expect(`${await toasts()} ${await app.page.innerText('body')}`, 'Payment saved (success message)').toMatch(/Saved Successfully/i);
    await app.click('role=button:Close', { optional: true, insideModal: true });
    await os.home(app);
  });

  await test.step('7. Master > Ledger: search the supplier, read the balance; press F8', async () => {
    expect(signed(await om.ledgerBalance(app, supplier)), 'supplier balance 0.00').toBe(0);
  });

  await test.step('8. Report > Outstanding Report > Payable > Ledger Wise: find the supplier', async () => {
    const p = await om.outstandingPayable(app, supplier, 'FE_OS_037_payable');
    expect(p.rows.filter((r) => r.text.includes(inv) && r.Outstanding !== 0).length, 'payable outstanding no longer lists the bill').toBe(0);
    expect(p.rows.reduce((s, r) => s + r.Outstanding, 0), 'payable outstanding 0').toBe(0);
  });

  await test.step("9. Report > Accounts Report > Cash/Bank Books > Cash: read today's closing", async () => {
    const cash1 = signed(await om.ledgerBalance(app, CASH));
    expect(Math.round((cash0 - cash1) * 100) / 100, 'Cash closing = noted figure - 1,000.00 (the payment is a credit)').toBe(AMOUNT);
  });

  await os.home(app);
});
