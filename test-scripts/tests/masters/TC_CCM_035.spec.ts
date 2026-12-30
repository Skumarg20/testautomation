// TC_CCM_035: The allocation popup shows the groups and, per group, only its Cost Centres   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_035 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Open allocation modal"; steps "Select an applicable ledger and open the allocation window."; expected "The allocation modal opens and displays the relevant groups and centres."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %).
// Destructive: none: the payment is typed and left unsaved (the ensure-steps make the QA data only when absent).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Open the allocation modal → payment QA_CC_Salary_Expense 20,00,000 → Enter → popup with Amount 20,00,000.00 and the active groups → QA_CC_Department on: its five centres → QA_CC_Zone on: its four centres",
  { tag: ['@TC_CCM_035', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_035', createsData: false });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Select the applicable ledger and open the allocation window', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, cc.AMOUNT);
      halt(app);
      expect(opened, 'the allocation modal opens').toBe(true);
    });
    await test.step('2. Expected: the relevant groups are displayed', async () => {
      const st = await cc.allocState(app);
      const t = await cc.allocToggles(app);
      const active = (await cc.apiGroups(app)).filter((g) => g.Status === 1 && !g.UnderCostCentreGroupLinkID).map((g) => g.GroupName);
      halt(app);
      await app.note(`header ${st.header}; groups ${Object.keys(t).join(' | ')}`);
      expect(st.header, 'the line amount').toBe('20,00,000.00');
      expect(Object.keys(t).sort(), 'every active top-level group is offered').toEqual(active.sort());
    });
    await test.step('3. Expected: each group shows its own centres', async () => {
      await cc.allocGroupOn(app, cc.DEPT);
      await cc.allocTab(app, cc.DEPT);
      const d = (await cc.allocRows(app))[0]?.centreOptions ?? [];
      await cc.allocGroupOn(app, cc.ZONE);
      await cc.allocTab(app, cc.ZONE);
      const z = (await cc.allocRows(app))[0]?.centreOptions ?? [];
      halt(app);
      await app.screenshot('TC_CCM_035');
      expect(d.filter((o) => o !== 'Select Cost Centre').sort(), 'Department centres').toEqual([...cc.DEPT_CENTRES].sort());
      expect(z.filter((o) => o !== 'Select Cost Centre').sort(), 'Zone centres').toEqual([...cc.ZONE_CENTRES].sort());
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
