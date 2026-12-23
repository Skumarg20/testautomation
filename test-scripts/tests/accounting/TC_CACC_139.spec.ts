// TC_CACC_139: Picking a voucher date does not jump to a date of last month   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose calendar selectors
// it reuses (icon .btnpicker / calendar-icon / mydp, today's cell .markcurrday / currday; date box input[id^="txtEntryDate"]
// or [formcontrolname="entryDate"]). TODO live: the calendar's icon and today's cell.
// Company: QA Billing General (the sheet's and the YAML's company).
// Test data: none (the vouchers are opened and closed with Esc).
// QUESTION: "the voucher number is generated for today's date" - the single entry Payment / Receipt has no Voucher No.
// box (backend/knowledge/accounts.yaml: double entry only); it is checked where a Voucher No. box is shown (Journal).
// Destructive: no.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { dmy, today } from '../../lib/render';

const DATE = 'xpath=(//input[starts-with(@id,"txtEntryDate")] | //input[@formcontrolname="entryDate"] | //*[@formcontrolname="entryDate"]//input)[1]';

async function newVoucher(app: App, kind: 'payment' | 'receipt' | 'journal', title: string): Promise<void> {
  await os.home(app);
  await app.openScreen(kind, { note: `Accounting Trans. > ${title}` });
  await app.waitText(`${title} Voucher List`);
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.waitText(`${title} Voucher`);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
}

/** Steps 3-5 on the open voucher: calendar -> today -> Tab -> the Date shown. */
async function pickToday(app: App, title: string): Promise<void> {
  const want = dmy(today());
  await app.click('xpath=(//*[contains(@class,"btnpicker") or contains(@class,"calendar-icon") or contains(@class,"mydp")])[1]', { note: 'Calendar icon of Date' });
  await app.sleep(1.5);
  await app.click('xpath=(//*[contains(@class,"markcurrday") or contains(@class,"currday")])[1]', { note: "Pick today's date" });
  await app.sleep(1);
  await app.press('Tab', { target: DATE, note: 'Tab to the next field' });
  await app.sleep(1.5);
  const shown = (await app.page.locator(DATE).first().inputValue().catch(() => '')).trim();
  await app.note(`${title}: Date shows ${shown}`);
  await app.screenshot(`TC_CACC_139_${title}`);
  expect(shown, `${title}: the Date field shows exactly today's date (${want}), not a date of last month`).toBe(want);
  const vno = app.page.locator('[formcontrolname="voucherNo"]:visible');
  if (await vno.count()) {
    expect((await vno.first().inputValue()).trim(), `${title}: the voucher number is generated for today's date`).not.toBe('');
  }
}

test('Picking a voucher date does not jump to a date of last month',
  { tag: ['@TC_CACC_139', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_139', createsData: false });

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
  });

  await test.step('2. Open Accounting Trans. > Payment > Create', async () => {
    await newVoucher(app, 'payment', 'Payment');
  });

  await test.step("3-5. Click the calendar icon of Date; pick today's date; press Tab to the next field and read the Date field", async () => {
    await pickToday(app, 'Payment');
  });

  await test.step('6. Repeat in Receipt and Journal', async () => {
    await newVoucher(app, 'receipt', 'Receipt');
    await pickToday(app, 'Receipt');
    await newVoucher(app, 'journal', 'Journal');
    await pickToday(app, 'Journal');
  });

  await os.home(app);
});
