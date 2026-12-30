// TC_CCM_030: Default percentages of a ledger fill a new voucher with the right percentages and amounts   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_030 (4. Ledger Master - Cost Centre Settings).
// Sheet: scenario "Verify default allocation values"; steps "Configure default percentages for a ledger and open a new applicable voucher."; expected "Default percentages and amounts are populated correctly."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres; ensure-step: ledger QA_CC_Salary_Prealloc with Department defaults 30 / 7.5 / 15 / 30 / 17.5 %.
// Destructive: a payment is typed and left unsaved (the ledger is made only when absent).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b3)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Default allocation values → QA_CC_Salary_Prealloc (Department R&D 30, Accounts 7.5, Support 15, Product Divisions 30, Store 17.5 %) → payment 20,00,000 → Enter → rows 6,00,000 / 1,50,000 / 3,00,000 / 6,00,000 / 3,50,000, pending 0",
  { tag: ['@TC_CCM_030', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_030', createsData: true });
  try {
    await test.step('1. The ledger has default percentages (ensure-step)', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
    });
    await test.step('2. Open a new applicable voucher: payment 20,00,000 with the ledger', async () => {
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_PRE, cc.AMOUNT);
      halt(app);
      expect(opened, 'the allocation popup opens').toBe(true);
    });
    await test.step('3. Expected: default percentages and amounts are populated correctly', async () => {
      await cc.allocTab(app, cc.DEPT);
      const rows = await cc.allocRows(app);
      const st = await cc.allocState(app);
      halt(app);
      await app.screenshot('TC_CCM_030');
      await app.note(`rows: ${JSON.stringify(rows.map((r) => [r.centre, r.pct, r.amount]))}`);
      const want = cc.DEPT_CENTRES.map((c, i) => [c, cc.DEPT_PCTS[i], cc.DEPT_AMOUNTS[i]]);
      expect(rows.map((r) => [r.centre, r.pct, r.amount]).sort(), 'centre, % and amount of each default row').toEqual(want.sort());
      expect(st.allocated, 'allocated 20,00,000').toBe(cc.AMOUNT);
      expect(st.pending, 'pending 0').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
