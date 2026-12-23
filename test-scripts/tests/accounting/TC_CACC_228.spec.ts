// TC_CACC_228: In a payment only the Dr party line opens bill adjustment   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it used the shared QA_Party_Debtor without making sure the
// party is Bill By Bill with an open bill, and did not check the sheet's third expected result (Dr line in a payment).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_CACC_228_<time>) with one open credit
// sale bill of ₹1,000 (QA_Item_Exempt 20 x 50, lib/outstandingSteps.saleBill, live-verified by FE_OS_004).
// Data notes: company QA GST Billing General (the proven sale-bill data is there; the sheet allows any QA company).
// Settings: Is double entry required = Yes (put back by the fixture after the test).
// Destructive: saves one sale bill (left in place); the payment and the journal are cancelled with Esc, nothing else saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const LAST = '(//ngb-modal-window)[last()]';
const CASH = 'Cash';

async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill(`xpath=${LAST}//input[@id="SearchBox"]`, name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=${LAST}//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
}

async function line(app: App, i: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list to set Cr/Dr' });
  await app.click(`xpath=(//div[@row-index="${i}"]//div[@col-id="creditOrDebit"])[1]`, { note: `Cr/Dr of line ${i + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { note: side });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, ledger);
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  await app.click(`xpath=(//div[@row-index="${i}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${i + 1}` });
  await app.sleep(1);
  await digits(app, `#txt-${col}-${i}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${i}`, note: `${side} ${amount}` });
}

/** Is the Bill Adjustment window open within `ms`? */
async function adjustmentOpens(app: App, ms = 5000): Promise<boolean> {
  for (let t = 0; t < ms; t += 500) {
    if (/Bill Adjustment/.test(await om.windowsText(app))) return true;
    await app.page.waitForTimeout(500);
  }
  return /Bill Adjustment/.test(await om.windowsText(app));
}

async function newVoucher(app: App, screen: 'payment' | 'journal', title: string): Promise<void> {
  await os.home(app);
  await app.openScreen(screen, { note: `Accounting Trans. > ${title}` });
  await app.waitText(`${title} Voucher List`);
  await app.sleep(3);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText(`${title} Voucher`);
  await app.sleep(2);
}

test('In a payment only the Dr party line opens bill adjustment → new Bill-By-Bill debtor with an open bill → Payment (double) Cr party 200: no Bill Adjustment → Journal Cr party 200: Bill Adjustment → Payment Dr party: Bill Adjustment',
  { tag: ['@TC_CACC_228', '@p3', '@accounting', '@bill-adjustment'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_228', createsData: true });
  const party = os.freshName('QA_Party_CACC_228');

  await test.step('Precondition: Double Entry Required = Yes; the test debtor is Bill By Bill with an open bill', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Is double entry required = Yes');
    const bill = await os.saleBill(app, party, 1000, { create: true });
    expect(bill, 'the open bill of the test debtor is saved').toBeTruthy();
  });

  await test.step('1. Open Accounting Trans. > Payment > Create; switch the radio to Double.', async () => {
    await newVoucher(app, 'payment', 'Payment');
    await app.clickText('Double Entry', { note: 'Radio: Double' });
    await app.sleep(2);
    await app.assertVisible('[formcontrolname="voucherNo"]', { note: 'double entry: Voucher No. is shown' });
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
  });

  await test.step('2. Line 1: choose Cr and QA_Party_Debtor, Amount 200, press Enter.', async () => {
    await line(app, 0, 'Cr', party, 200);
  });

  await test.step('3. Look whether the Bill Adjustment window opens.', async () => {
    const opened = await adjustmentOpens(app);
    await app.screenshot('TC_CACC_228_payment_cr');
    expect(opened, 'Payment: no bill adjustment opens on the Cr party line').toBe(false);
  });

  await test.step('4. Press Esc to cancel the payment.', async () => {
    await os.home(app);
  });

  await test.step('5. Open Accounting Trans. > Journal > Create.', async () => {
    await newVoucher(app, 'journal', 'Journal');
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
  });

  await test.step('6. Line 1: Dr Cash 200; Line 2: Cr QA_Party_Debtor 200, press Enter.', async () => {
    await line(app, 0, 'Dr', CASH, 200);
    await app.sleep(2);
    await line(app, 1, 'Cr', party, 200);
  });

  await test.step('7. Look whether the Bill Adjustment window opens.', async () => {
    const opened = await adjustmentOpens(app, 8000);
    await app.screenshot('TC_CACC_228_journal_cr');
    expect(opened, 'Journal: the Cr party line does open the bill adjustment').toBe(true);
  });

  await test.step('8. Press Esc to cancel.', async () => {
    await os.home(app);
  });

  await test.step('Expected 3: A Dr party line in a payment (normal case) does open it (Payment > Create, Dr the party 200, Enter; Esc)', async () => {
    await newVoucher(app, 'payment', 'Payment');
    await app.clickText('Double Entry', { note: 'Radio: Double' });
    await app.sleep(2);
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
    await line(app, 0, 'Dr', party, 200);
    const opened = await adjustmentOpens(app, 8000);
    await app.screenshot('TC_CACC_228_payment_dr');
    expect(opened, 'Payment: the Dr party line opens the bill adjustment').toBe(true);
    await os.home(app);
  });

  await os.home(app);
});
