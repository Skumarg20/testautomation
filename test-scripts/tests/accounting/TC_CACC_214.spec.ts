// TC_CACC_214: Voucher No. accepts at most 16 characters and asks for a number when left empty   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) is overwritten; its selector [id^="txtVoucherNo"] is kept (TODO live).
// Test data: none (nothing is saved). Data notes: company QA GST Billing General (os.COMPANY); Journal is always double
// entry, so the Voucher No. box is shown (voucher-flow.md 4.1: maxlength 16, asks for a number on focus when empty).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const VNO = '[id^="txtVoucherNo"]';

test('Voucher No. accepts at most 16 characters and asks for a number when left empty',
  { tag: ['@TC_CACC_214', '@p3', '@accounting', '@numbering'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_214', createsData: false });
  const toasts = os.watchToasts(app);

  await test.step('1. Open Accounting Trans. > Journal > Create.', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.openScreen('journal');
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create' });
    await app.waitText('Journal Voucher');
    await app.sleep(2);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list that opens by itself' });
  });

  await test.step("2-3. Click the 'Voucher No.' box and select all its text; type 17 characters: JV-QA-1234567890A.", async () => {
    await app.click(VNO, { note: 'Voucher No.' });
    await app.press('Control+A', { target: VNO });
    // typed key by key (a user types; maxlength is a typing limit), over the selected text
    for (const ch of 'JV-QA-1234567890A') await app.press(ch, { target: VNO, note: 'Type JV-QA-1234567890A (17 characters)' });
  });

  await test.step('4. Look at the value kept in the box and count the characters.', async () => {
    const kept = await app.readValue(VNO, 'kept');
    expect(kept.length, 'only 16 characters are kept').toBe(16);
    expect(kept, 'the first 16 characters (JV-QA-1234567890); the 17th is not accepted').toBe('JV-QA-1234567890');
  });

  await test.step('5. Clear the box completely, press Tab to leave, then click back into it.', async () => {
    await app.press('Control+A', { target: VNO });
    await app.press('Delete', { target: VNO });
    await app.press('Tab', { target: VNO });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Tab may open the account list: close it' });
    await app.click(VNO, { note: 'Back into Voucher No.' });
    await app.sleep(2);
  });

  await test.step('6. Look whether the screen asks for / fills a number.', async () => {
    const asked = await app.page.locator('ngb-modal-window:visible').count();
    const filled = (await app.page.locator(VNO).first().inputValue().catch(() => '')).trim();
    await app.note(`Empty Voucher No. on focus: ${asked ? 'a window asks' : 'no window'}; box now ${JSON.stringify(filled)}`);
    await app.screenshot('TC_CACC_214_empty');
    expect(asked > 0 || filled !== '', 'with the box empty, focusing it asks for a number (or fills the next number)').toBe(true);
  });

  await test.step('7. Press Esc to close without saving.', async () => {
    await os.home(app);
    expect(await toasts(), 'nothing is saved').not.toMatch(/Saved Successfully/i);
  });
});
