// TC_CACC_128: Payment list shows Date, Voucher No., Party, Inst. Type, Inst. No., Amount; Enter opens Modify   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose selectors it reuses
// (ag-header-cell texts, row col-ids tmp_ledgername / tmp_amount, buttons 'F3 Modify' / 'Del Delete' / Print).
// Company: QA Billing General (the sheet's and the YAML's company).
// Test data the script makes itself: a NEW expense ledger (QA_Exp_CACC_128_<time>, Indirect Expenses) for QA_Exp_Txn and
// a payment of 100 from Cash to it with the narration 'QA narration 128' (the sheet's precondition payment).
// Destructive: creates a ledger and a payment of 100; the payment is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const NARRATION = 'QA narration 128';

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

/** Payment > Create: Cash Account -> `ledger` `amount`, narration, F10 (single entry). */
async function payment(app: App, ledger: string, amount: number, narration: string): Promise<void> {
  await os.home(app);
  await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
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
  await app.fill('#remark', narration, { note: `Narration '${narration}'` });
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: save' });
  for (let t = 0; t < 16 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), `the payment of ${amount} is saved`).toMatch(/Payment Voucher Saved Successfully/i);
  await os.home(app);
}

const rowX = (ledger: string) => `(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${ledger}"]])[1]`;

test('Payment list shows Date, Voucher No., Party, Inst. Type, Inst. No., Amount; Enter opens Modify',
  { tag: ['@TC_CACC_128', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_128', createsData: true });
  const ledger = os.freshName('QA_Exp_CACC_128');

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
    await newLedger(app, ledger, 'Indirect Exp', 'Indirect Expenses');
    await payment(app, ledger, 100, NARRATION);   // precondition: a payment exists today
  });

  await test.step('2. Open Accounting Trans. > Payment', async () => {
    await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
  });

  await test.step("3. Read the column headers of the 'Payment Voucher List'", async () => {
    const heads = (await app.page.locator('.ag-header-cell:visible').allInnerTexts()).map((h) => h.replace(/\s+/g, ' ').trim()).filter(Boolean);
    await app.note(`Payment Voucher List columns: ${heads.join(' | ')}`);
    for (const [name, re] of [['Date', /^Date$/i], ['Voucher No.', /^Voucher No/i], ['Party', /^Party/i], ['Inst. Type', /^Inst\.? ?Type/i],
      ['Inst. No.', /^Inst\.? ?No/i], ['Amount', /^Amount/i]] as [string, RegExp][]) {
      expect(heads.some((h) => re.test(h)), `the list has the column ${name}`).toBe(true);
    }
  });

  await test.step('4. Select the voucher and press Enter (or double-click it)', async () => {
    await app.click(`xpath=${rowX(ledger)}//div[@col-id="tmp_ledgername"]`, { note: `Payment of ${ledger}` });
    await app.sleep(1.5);
    expect(await os.seen(app, NARRATION), 'the narration of the selected voucher shows below the list').toBe(true);
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
  });

  await test.step('5. Read the window title and its buttons', async () => {
    await app.screenshot('TC_CACC_128_modify');
    expect(await os.seen(app, 'Modify Payment Voucher'), "Enter opens 'Modify Payment Voucher'").toBe(true);
    await app.assertVisible('role=button:F3 Modify', { note: 'Modify button' });
    await app.assertVisible('role=button:Del Delete', { note: 'Delete button' });
    await app.assertVisible('xpath=//button[contains(normalize-space(.),"Print")]', { note: 'Print button' });
  });

  await test.step('6. Press Esc / Close to return to the list', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Close? Yes' });
    await app.waitText('Payment Voucher List');
  });

  await test.step('(clean-up) Delete the test payment', async () => {
    await os.home(app);
    await app.openScreen('payment');
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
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
