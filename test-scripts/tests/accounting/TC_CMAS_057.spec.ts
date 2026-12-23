// TC_CMAS_057: Cost Centre Management = No: Payment voucher opens no allocation window   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it depended on QA_Exp_Rent being in the company and did
// not prove the second expected result (the voucher saves without any allocation).
// Test data the script makes itself: an expense ledger QA_Exp_Rent_CMAS_057_<time> under Indirect Expenses (made from the
// Create/F2 of a sale bill's 'Select Party' window, as os.createParty; the bill is left unsaved).
// Data notes: company QA GST Billing General (the sheet's QA Billing General; any QA company, Cost Centre is
// trade-independent). Payment voucher keys as outstandingMoreSteps.paymentAgainst (Ctrl+F2, Payment Mode Enter = Cash
// Account, Space = Ledger Master).
// Settings: Cost Centre Management = No (put back by the fixture after the test).
// Destructive: saves one payment of ₹500 and deletes it again (sheet step 7: "save it and delete it afterwards").
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const LAST = '(//ngb-modal-window)[last()]';
const COST_CENTRE = /Cost\s*Cent(re|er)|Allocation/i;

/** A ledger `name` in the account group `group`, made from the Create/F2 of a sale bill's Select Party; ends on the dashboard. */
async function newLedgerInGroup(app: App, name: string, group: string): Promise<void> {
  await os.newSaleBill(app);
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { insideModal: true, note: `Ledger Name ${name}` });
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', group.slice(0, 11), { insideModal: true, note: `Account Group ${group}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a or self::span or self::div][normalize-space()="${group}"]`, { insideModal: true, note: group });
  await app.assertValue('#drpAccountGroup', group);
  await app.press('F10', { target: '#txtlegername', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** Payment list > the payment of `ledger` > Enter > Del > Yes. Returns the app's answer. */
async function deletePayment(app: App, ledger: string): Promise<string> {
  await os.home(app);
  await app.openScreen('payment', { note: 'Payment Voucher List' });
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  await app.click(`xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${ledger}"]])[1]//div[@col-id="tmp_ledgername"]`, { note: `Payment of ${ledger}` });
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
  const toasts = os.watchToasts(app);
  await app.press('Delete', { note: 'Del' });
  await app.sleep(1.5);
  await app.click(`xpath=${LAST}//button[normalize-space()="Yes"]`, { insideModal: true, note: 'Yes, delete' });
  for (let t = 0; t < 20 && !/deleted/i.test(await toasts()); t++) await app.sleep(0.5);
  const said = await toasts();
  await os.home(app);
  return said;
}

test('Cost Centre Management = No: Payment voucher opens no allocation window → Payment > Create → Cr Cash, Dr new expense ledger 500 → no Cost Centre window → saves without allocation (then deleted)',
  { tag: ['@TC_CMAS_057', '@p2', '@accounting', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_057', createsData: true });
  const expense = os.freshName('QA_Exp_Rent_CMAS_057');

  await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Cost Centre Management = No');
    await newLedgerInGroup(app, expense, 'Indirect Expenses');
  });

  await test.step('2. Open Accounting Trans. > Payment and press F2 / Create', async () => {
    await os.home(app);
    await app.press('Control+F2', { note: 'Payment (Ctrl+F2)' });
    await app.waitText('Payment Voucher');
    await app.press('F2', { ifText: 'Payment Voucher List', note: 'F2 / Create' });
    await app.sleep(2);
  });

  await test.step('3. Enter the Cr line: Cash', async () => {
    await app.press('Enter', { note: 'Payment Mode: Cash Account (the Cr side)' });
    await app.sleep(1.5);
  });

  await test.step('4. On the Dr line pick the expense ledger QA_Exp_Rent', async () => {
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.fill(`xpath=${LAST}//input[@id="SearchBox"]`, expense, { insideModal: true, note: `Search ${expense}` });
    await app.sleep(2);
    await app.click(`xpath=${LAST}//div[@col-id][normalize-space()="${expense}"]`, { insideModal: true, note: expense });
    await app.press('Enter');
    await app.sleep(1.5);
  });

  await test.step('5. Type amount 500 and press Enter', async () => {
    await app.press('Control+a');
    for (const ch of '500') await app.press(ch, { note: 'Amount 500' });
    await app.press('Enter');
    await app.sleep(1);
    await app.press('Enter', { optional: true, unlessText: 'Cost Cent', note: 'Short amount 0' });
    await app.sleep(2.5);
  });

  await test.step("6. Look whether any 'Cost Centre' allocation window opens", async () => {
    const txt = await om.windowsText(app);
    await app.screenshot('TC_CMAS_057_no_allocation');
    expect(txt, 'no cost centre allocation window opens').not.toMatch(COST_CENTRE);
  });

  await test.step('7. Press Esc and discard the voucher (or save it and delete it afterwards)', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save the payment (F10)' });
    for (let t = 0; t < 30 && !/Saved Successfully/i.test(await toasts()) && !(await os.seen(app, 'Select Format')); t++) await app.sleep(0.5);
    const said = `${await toasts()} ${await om.windowsText(app)}`;
    expect(said, 'the save asks for no cost centre allocation').not.toMatch(COST_CENTRE);
    expect(said, 'the voucher can be saved without any allocation').toMatch(/Saved Successfully|Select Format/i);
    await os.home(app);
    expect(await deletePayment(app, expense), 'the test payment is deleted afterwards').toMatch(/deleted/i);
  });

  await os.home(app);
});
