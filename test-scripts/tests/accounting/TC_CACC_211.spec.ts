// TC_CACC_211: Payment opens in single entry with Payment Mode; the radio switches to double entry with Voucher No.   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) is overwritten; its selectors ([formcontrolname="voucherNo"], creditOrDebit column, the
// 'Single Entry' / 'Double Entry' radio texts) are kept and are still TODO live.
// Test data: none (nothing is saved).
// Setting: Control Room 'Is double entry required' (field 4071, the sheet's 'Double Entry Required') = Yes during the test
// (QA value No); the fixture puts every changed setting back after the test, pass or fail.
// Data notes: company QA GST Billing General (os.COMPANY; any QA trade company works).
// Destructive: no data; changes one Control Room setting and puts it back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const VNO = '[formcontrolname="voucherNo"]';

/** Accounting Trans. > Payment list -> Create (F2): the new payment opens. */
async function newPayment(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('payment');
  await app.waitText('Payment Voucher');
  await app.press('F2', { ifText: 'Payment Voucher List', note: 'Create' });
  await app.sleep(3);
}

test('Payment opens in single entry with Payment Mode; the radio switches to double entry with Voucher No.',
  { tag: ['@TC_CACC_211', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_211', createsData: false });
  const toasts = os.watchToasts(app);

  await app.useCompany(os.COMPANY);
  await app.setSetting('Is double entry required = Yes', { note: "Precondition: 'Double Entry Required' = Yes (shows the radio)" });

  await test.step('1. Open Accounting Trans. > Payment > Create (opens in single entry, type 51).', async () => {
    await newPayment(app);
    expect(app.page.url(), 'the payment opens as type 51 (single entry)').toMatch(/payment\/51/);
  });

  await test.step("2. Look at the header: note the 'Payment Mode' box and the grid columns (each line has its own date).", async () => {
    await app.assertText('Payment Mode', { note: "Single entry header: 'Payment Mode'" });
    await app.assertNotVisible(VNO, { note: 'No Voucher No. in single entry' });
    await app.assertVisible('xpath=(//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Date")])[1]', { note: 'Grid lines carry a date column' });
  });

  await test.step('3. Click the Single / Double radio and choose Double.', async () => {
    await app.clickText('Double Entry', { exact: false, note: 'Radio: Double' });
    await app.sleep(2);
  });

  await test.step("4. Look at the header again: Date picker and 'Voucher No.' box; the grid has a Cr/Dr column.", async () => {
    await app.assertVisible(VNO, { note: 'Voucher No. shown' });
    await app.assertVisible('input[id^="txtEntryDate"]', { note: 'Date shown' });
    await app.assertVisible('xpath=(//div[@col-id="creditOrDebit"])[1]', { note: 'Cr/Dr column' });
  });

  await test.step('5. Switch back to Single and check the single layout returns.', async () => {
    await app.clickText('Single Entry', { exact: false, note: 'Radio: Single' });
    await app.sleep(2);
    await app.assertText('Payment Mode');
    await app.assertNotVisible(VNO, { note: 'Voucher No. hidden again' });
  });

  await test.step('6. Press Esc to close without saving.', async () => {
    await os.home(app);   // Esc, 'Transaction data will be loss?' Yes
    expect(await toasts(), 'nothing is saved').not.toMatch(/Saved Successfully/i);
    // expected: the radio is visible only because 'Double Entry Required' = Yes; with No it is hidden
    await app.setSetting('Is double entry required = No', { note: "'Double Entry Required' = No" });
    await newPayment(app);
    await app.assertText('Payment Mode');
    expect(await os.seen(app, 'Double Entry'), "with 'Double Entry Required' = No the radio is hidden").toBe(false);
    await os.home(app);
  });
});
