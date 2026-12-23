// TC_CACC_130: Modify payment amount shows 'Payment Voucher updated successfully' and updates the ledger   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose selectors it reuses
// (Payment list row col-ids tmp_ledgername / tmp_amount, 'F3 Modify', grid drAmount / crAmount cells, the message).
// Company: QA Billing General (the sheet's and the YAML's company).
// Test data the script makes itself: a NEW expense ledger (QA_Exp_CACC_130_<time>, Indirect Expenses) for QA_Exp_Txn,
// and the payment of 500 from the company's 'Cash Account' to it. A new ledger has no other entry, so "one entry of
// 800 Dr, not 1300" is its closing balance (Ledger list, Alt+L) being exactly 800 Dr. Cash is compared with the balance
// noted before the payment was saved (Cash moved by 800 Cr).
// TODO live: a single entry payment may reopen in Modify as double entry (backend/knowledge/accounts.yaml, unverified):
// the Cash line's Credit is then changed to 800 too.
// Destructive: creates a ledger and a payment; the payment is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const CASH = 'Cash Account';

async function newLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped, { note: `Account Group ${groupLabel}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: groupLabel });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
}

async function paymentList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
}

/** Payment > Create: Cash Account -> `ledger` `amount`, F10 (single entry). */
async function payment(app: App, ledger: string, amount: number): Promise<void> {
  await paymentList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.press('Enter', { note: 'Payment Mode: Cash Account' });
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', ledger, { insideModal: true, note: `Search ${ledger}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${ledger}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await digits(app, '#txt-drAmount-0', amount);
  await app.press('Enter', { target: '#txt-drAmount-0', note: `Amount ${amount}` });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short amount 0' });
  await app.sleep(1.5);
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: save' });
  for (let t = 0; t < 16 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), `the payment of ${amount} is saved`).toMatch(/Payment Voucher Saved Successfully/i);
  await os.home(app);
}

const rowX = (ledger: string) => `(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${ledger}"]])[1]`;
/** '1,200.00 Dr' -> 1200, '50.00 Cr' -> -50 */
const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);

/** Type `amount` into a grid amount cell of the open voucher. */
async function setCell(app: App, cell: string, amount: number): Promise<void> {
  await app.click(cell, { note: 'Amount cell' });
  await app.sleep(1);
  await digits(app, `${cell}//input`, amount);
  await app.press('Enter', { target: `${cell}//input`, note: `Amount ${amount}` });
  await app.sleep(1.5);
}

test("Modify payment amount shows 'Payment Voucher updated successfully' and updates the ledger",
  { tag: ['@TC_CACC_130', '@p1', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_130', createsData: true });
  const ledger = os.freshName('QA_Exp_CACC_130');
  let cashBefore = 0;

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
    await newLedger(app, ledger, 'Indirect Exp', 'Indirect Expenses');
    // precondition: balances before the payment, then the payment of 500 (Cash -> the ledger)
    expect(signed(await om.ledgerBalance(app, ledger)), `${ledger} starts at 0`).toBe(0);
    cashBefore = signed(await om.ledgerBalance(app, CASH));
    await payment(app, ledger, 500);
  });

  await test.step('2. Open Accounting Trans. > Payment and select the 500 voucher', async () => {
    await paymentList(app);
    await app.click(`xpath=${rowX(ledger)}//div[@col-id="tmp_ledgername"]`, { note: `Payment of ${ledger}` });
    expect(os.num(await app.page.locator(`xpath=${rowX(ledger)}//div[@col-id="tmp_amount"]`).innerText()), 'the voucher is the 500 one').toBe(500);
  });

  await test.step('3. Press Enter and click Modify', async () => {
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    await app.click('role=button:F3 Modify', { note: 'F3 Modify' });
    await app.sleep(2);
  });

  await test.step('4. Change Amount from 500 to 800', async () => {
    await setCell(app, `xpath=(//div[@role="row"][.//div[@col-id="ledgerLinkID" and normalize-space()="${ledger}"]]//div[@col-id="drAmount"])[1]`, 800);
    await app.press('Escape', { optional: true, ifText: 'Bill Adjustment', note: 'no bill adjustment for an expense ledger' });
    const cashCr = `xpath=(//div[@role="row"][.//div[@col-id="ledgerLinkID" and contains(normalize-space(),"Cash")]]//div[@col-id="crAmount"])[1]`;
    if (await app.page.locator(cashCr).count()) await setCell(app, cashCr, 800);   // double entry view: the Cash line too
  });

  await test.step('5. Click Update or press F10 / End and read the message', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End: Update' });
    for (let t = 0; t < 16 && !/successfully/i.test(await toasts()); t++) await app.sleep(0.5);
    const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ');
    await app.note(`Update: ${said}`);
    expect(said, "message 'Payment Voucher updated successfully'").toMatch(/Payment Voucher updated successfully/i);
    await os.home(app);
  });

  await test.step(`6. Open Report > Ledger for ${ledger} and for Cash`, async () => {
    const exp = signed(await om.ledgerBalance(app, ledger));
    const cash = signed(await om.ledgerBalance(app, CASH));
    expect(exp, `${ledger} shows 800 Dr for this voucher (moved by 800 in total, not 1300)`).toBe(800);
    expect(Math.round((cash - cashBefore) * 100) / 100, 'Cash moved by 800 Cr').toBe(-800);
    await paymentList(app);
    expect(os.num(await app.page.locator(`xpath=${rowX(ledger)}//div[@col-id="tmp_amount"]`).innerText()), 'the list shows the voucher with Amount 800').toBe(800);
  });

  await test.step('(clean-up) Delete the test payment', async () => {
    await app.click(`xpath=${rowX(ledger)}//div[@col-id="tmp_ledgername"]`, { note: `Payment of ${ledger}` });
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    await app.press('Delete', { note: 'Del Delete' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
    await app.waitText('deleted successfully');
  });

  await os.home(app);
});
