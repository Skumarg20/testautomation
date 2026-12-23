// TC_CACC_212: A saved single-entry payment reopens for modify in double-entry layout   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) used the shared supplier QA_Supplier_Reg, whose older 750 payments could be opened instead
// of this run's; it is overwritten here (its selectors [id^="txtVoucherNo"], #drp-creditOrDebit-0 are kept, TODO live).
// Test data the script makes itself: a NEW supplier QA_Supp_C212_<time> (Sundry Creditors, Masters > Ledger; the case's
// QA_Supplier_Reg) and the precondition's single-entry payment: Payment Mode Cash Account, the supplier, Amount 750, F10.
// A new Bill-By-Bill supplier has no bill: its Bill Adjustment is saved with nothing ticked and the 750 goes to advance.
// Data notes: company QA GST Billing General (os.COMPANY); the cash ledger is 'Cash Account' (seen live 11-Dec-2026).
// Destructive: creates a ledger and a payment; the payment is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** Masters > Ledger (Alt+L) > F2: a new ledger in the group (steps of tests/accounting/DATA_ACC_contra_ledgers). */
async function createLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create ledger' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped);
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: `Group ${groupLabel}` });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(1.5);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.sleep(0.3); }
}

/** Payment list -> the supplier's payment (Enter): the voucher is open. */
async function openPayment(app: App, supplier: string): Promise<void> {
  await os.home(app);
  await app.openScreen('payment');
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  await app.fill('input[name="SearchBox"] >> visible=true', supplier, { optional: true, note: `Search ${supplier}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//div[@role="row"][contains(.,"${supplier}")][contains(.,"750.00")])[1]//div[@col-id][1]`, { note: `Payment of ${supplier}` });
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
}

test('A saved single-entry payment reopens for modify in double-entry layout',
  { tag: ['@TC_CACC_212', '@p3', '@accounting', '@edit'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_212', createsData: true });
  const supplier = os.freshName('QA_Supp_C212');

  await app.useCompany(os.COMPANY);
  // precondition: a saved single-entry QA_ payment (Payment Mode Cash, the supplier, Amount 750, F10 Save)
  await createLedger(app, supplier, 'Sundry Cred', 'Sundry Creditors');
  await os.home(app);
  await app.press('Control+F2', { note: 'Payment single entry (Ctrl+F2)' });
  await app.waitText('Payment Voucher');
  await app.press('F2', { ifText: 'Payment Voucher List', note: 'Create' });
  await app.sleep(3);
  expect(app.page.url(), 'the new payment is single entry (51)').toMatch(/payment\/51/);
  await app.press('Enter', { note: 'Payment Mode: Cash Account' });
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await pickLedger(app, supplier);
  await digits(app, '#txt-drAmount-0', 750);
  await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 750' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short amount 0' });
  await app.sleep(3);
  if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app, 'Yes');   // no bill: the 750 goes to advance
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.press('F10', { note: 'Save the payment' });
  await app.waitText('Payment Voucher Saved Successfully');
  await app.sleep(2);
  await os.home(app);

  await test.step('1-2. Open Accounting Trans. > Payment (list) and find the QA_ payment; open it for Modify (Enter / Edit icon).', async () => {
    await openPayment(app, supplier);
    await app.press('F3', { note: 'F3 Modify' });
    await app.sleep(3);
  });

  await test.step('3. Look at the header and grid layout.', async () => {
    await app.assertVisible('[id^="txtVoucherNo"]', { note: 'Double-entry header: Voucher No.' });
    await app.assertVisible('input[id^="txtEntryDate"]', { note: 'Double-entry header: Date' });
    await app.assertVisible('#drp-creditOrDebit-0', { note: 'Dr/Cr grid (double-entry layout)' });
    expect(await os.seen(app, 'Payment Mode'), 'the single-entry Payment Mode box is not used for modify').toBe(false);
  });

  await test.step('4. Look at the grid lines: party row and cash row with Dr / Cr.', async () => {
    const line = (name: string, col: 'drAmount' | 'crAmount') =>
      `xpath=//div[@role="row"][.//div[@col-id="ledgerLinkID" and contains(normalize-space(.),"${name}")]]//div[@col-id="${col}" and contains(normalize-space(.),"750.00")]`;
    await app.assertVisible(line(supplier, 'drAmount'), { note: `${supplier} is Dr 750` });
    await app.assertVisible(line('Cash', 'crAmount'), { note: 'Cash is Cr 750' });
    // total Dr = total Cr = 750: the two lines above are the only lines with an amount
    const amounts = await app.page.locator('xpath=//div[@role="row"][@row-index]//div[@col-id="drAmount" or @col-id="crAmount"][normalize-space(.)!=""]').allInnerTexts();
    const nums = amounts.map((t) => os.num(t)).filter((n) => n !== 0);
    expect(nums.sort(), 'one Dr 750 and one Cr 750').toEqual([750, 750]);
  });

  await test.step('5. Press Esc without changes.', async () => {
    await os.home(app);
  });

  // clean-up: delete the payment
  await openPayment(app, supplier);
  await app.click('role=button:Del Delete', { note: 'Delete' });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await os.home(app);
});
