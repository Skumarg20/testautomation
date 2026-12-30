// TC_CCM_034: A ledger without Cost Centre in a payment offers no allocation   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_034 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Verify allocation option for non-applicable ledger"; steps "Select a ledger with Cost Centre Applicable = No."; expected "Cost Centre allocation is not required or offered for that ledger."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: ledger QA_CC_Rent_NoCC (Applicable = No).
// Destructive: none: the payment is typed and left unsaved (the ensure-steps make the QA data only when absent).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Allocation option for a non-applicable ledger → payment: Cash → QA_CC_Rent_NoCC 1,000 → no Allocate button on the line → Enter opens no allocation popup",
  { tag: ['@TC_CCM_034', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_034', createsData: false });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Select the ledger with Cost Centre Applicable = No', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app, { nocc: true });
      await cc.newPayment(app);
      await cc.paymentLine(app, cc.LEDGER_NOCC, 1000, 0, false);
    });
    await test.step('2. Expected: Cost Centre allocation is not offered', async () => {
      const cell = await cc.allocCell(app, 0);
      await app.press('Enter', { target: cc.AMOUNT_CELL(0), note: 'Enter on the amount' });
      await app.sleep(2.5);
      const open = await cc.allocOpen(app);
      halt(app);
      await app.screenshot('TC_CCM_034');
      await app.note(`cell '${cell}'; popup ${open}`);
      expect(cell, 'no Allocate button').not.toMatch(/Allocat/i);
      expect(open, 'no allocation popup').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
