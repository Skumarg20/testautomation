// TC_CCM_032: A Payment voucher with an expense ledger and an amount is saved   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_032 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Create a Payment Voucher"; steps "Create a Payment Voucher with a valid expense ledger and amount."; expected "The voucher is created according to existing accounting rules."; manual status: Pass.
// Expense ledger without Cost Centre (QA_CC_Rent_NoCC, Applicable = No): the plain payment rules apply.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: ledger QA_CC_Rent_NoCC (Indirect Expenses, Applicable = No); one payment of 5,000.
// Destructive: saves one payment of 5,000 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Create a Payment Voucher → Ctrl+F2 → F2 → Cash → QA_CC_Rent_NoCC 5,000 → F10 → \"Saved Successfully\" → listed in the Payment Voucher List with 5,000.00",
  { tag: ['@TC_CCM_032', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_032', createsData: true });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Create a Payment Voucher: Cash, QA_CC_Rent_NoCC 5,000', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app, { nocc: true });
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_NOCC, 5000);
      halt(app);
      expect(opened, 'no allocation popup for a ledger without Cost Centre').toBe(false);
      await app.press('Enter', { optional: true, note: 'Short amount 0' });
      await app.sleep(1);
    });
    await test.step('2. Save (F10)', async () => {
      const s = await cc.savePayment(app);
      halt(app);
      await app.note(`save: ${s.said}`);
      expect(s.ok, `Expected: the voucher is created (${s.said})`).toBe(true);
    });
    await test.step('3. The voucher is in the Payment Voucher List', async () => {
      const listed = await cc.paymentListed(app, cc.LEDGER_NOCC, 5000);
      halt(app);
      expect(listed, 'listed with 5,000.00').toBe(true);
      await app.screenshot('TC_CCM_032');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
