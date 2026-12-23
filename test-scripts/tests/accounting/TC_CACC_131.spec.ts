// TC_CACC_131: Delete payment asks confirmation and shows 'Voucher Record deleted successfully'   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it paid to the shared
// ledger 'Additional Charges On Free Items'). List / delete selectors as lib/outstandingSteps.deleteReceipt (seen live):
// row col-id tmp_ledgername, Enter, Del, the window's Yes. Day Book route /report/daybook/db-default
// (backend/knowledge: Report > Accounts Report > Day Book).
// Company: QA Billing General (the sheet's and the YAML's company).
// Test data the script makes itself: a NEW expense ledger (QA_Exp_CACC_131_<time>, Indirect Expenses) for QA_Exp_Txn and a
// payment of 100 dated today from the company's 'Cash Account' to it; both balances are noted before the payment.
// Destructive: creates a ledger and a payment; the payment is deleted by the case itself.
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
const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);

test("Delete payment asks confirmation and shows 'Voucher Record deleted successfully'",
  { tag: ['@TC_CACC_131', '@p1', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_131', createsData: true });
  const ledger = os.freshName('QA_Exp_CACC_131');
  let expBefore = 0;
  let cashBefore = 0;
  let toasts: () => Promise<string> = async () => '';

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
    await newLedger(app, ledger, 'Indirect Exp', 'Indirect Expenses');
    expBefore = signed(await om.ledgerBalance(app, ledger));
    cashBefore = signed(await om.ledgerBalance(app, CASH));
    await payment(app, ledger, 100);   // precondition: a payment of 100 dated today
  });

  await test.step('2. Open Accounting Trans. > Payment and select the voucher', async () => {
    await paymentList(app);
    await app.click(`xpath=${rowX(ledger)}//div[@col-id="tmp_ledgername"]`, { note: `Payment of ${ledger}` });
  });

  await test.step("3. Press Enter ('Modify Payment Voucher' opens)", async () => {
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    expect(await os.seen(app, 'Modify Payment Voucher'), "'Modify Payment Voucher' opens").toBe(true);
  });

  await test.step('4. Click Delete (or press the Delete key)', async () => {
    toasts = os.watchToasts(app);
    await app.press('Delete', { note: 'Del Delete' });
    await app.sleep(1.5);
  });

  await test.step("5. In the confirmation 'Are you sure you want to delete the selected record' click Yes", async () => {
    expect(await om.windowsText(app), 'the confirmation asks first').toMatch(/Are you sure you want to delete the selected record/i);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Yes' });
    for (let t = 0; t < 16 && !/deleted/i.test(await toasts()); t++) await app.sleep(0.5);
    expect(await toasts(), "message 'Voucher Record deleted successfully'").toMatch(/Voucher Record deleted successfully/i);
  });

  await test.step('6. Look at the Payment Voucher List', async () => {
    await paymentList(app);
    expect(await app.page.locator(`xpath=${rowX(ledger)}`).count(), 'the voucher is gone from the Payment list').toBe(0);
  });

  await test.step('7. Open Report > Day Book (today) and Report > Ledger for Cash', async () => {
    await os.home(app);
    await app.goto('/report/daybook/db-default', { note: 'Report > Day Book (today)' });
    await app.waitText('Day Book');
    await app.sleep(5);
    await app.screenshot('TC_CACC_131_daybook');
    expect(await os.seen(app, ledger), 'the voucher is gone from the Day Book').toBe(false);
    expect(signed(await om.ledgerBalance(app, ledger)), `${ledger} balance is back to the value noted before`).toBe(expBefore);
    expect(signed(await om.ledgerBalance(app, CASH)), 'Cash balance is back to the value noted before').toBe(cashBefore);
  });

  await os.home(app);
});
