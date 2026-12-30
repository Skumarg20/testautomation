// TC_CCM_074: A centre of another group cannot be chosen in a group   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_074 (9. Negative, Security, and Data Integrity Testing).
// Sheet: scenario "Prevent invalid centre selection"; steps "Attempt to allocate to a centre that does not belong to the selected group."; expected "Invalid group-centre combinations are rejected."; manual status: (none).
// In the popup each group tab offers only its own Cost Centres (costcentre.allocation.component.ts), so a Zone centre cannot be
// picked in the Department tab; the attempt to select it is refused by the drop-down.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %).
// Destructive: none (the payment is left unsaved).
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Invalid centre → payment QA_CC_Salary_Expense 1,074 → popup → Department tab: Cost Centre drop-down has only R&D, Accounts, Support, Product Divisions, Store → selecting East there is refused (not an option) → Zone tab: only East, North, South, West",
  { tag: ['@TC_CCM_074', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_074', createsData: false });
  test.setTimeout(15 * 60_000);
  try {
    await test.step('1. Open the allocation of an applicable line', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, cc.LEDGER_MANUAL, 1074);
      halt(app);
      expect(opened, 'the popup opens').toBe(true);
    });
    await test.step('2. Attempt to pick a Zone centre in the Department group', async () => {
      await cc.allocGroupOn(app, cc.DEPT);
      await cc.allocTab(app, cc.DEPT);
      const d = ((await cc.allocRows(app))[0]?.centreOptions ?? []).filter((o) => o !== 'Select Cost Centre');
      const sel = `xpath=${cc.POP}//table//tbody/tr[1]/td[1]//select`;
      const refused = await app.page.locator(sel).selectOption({ label: 'East' }, { timeout: 3000 }).then(() => false, () => true);
      await cc.allocGroupOn(app, cc.ZONE);
      await cc.allocTab(app, cc.ZONE);
      const z = ((await cc.allocRows(app))[0]?.centreOptions ?? []).filter((o) => o !== 'Select Cost Centre');
      halt(app);
      await app.screenshot('TC_CCM_074');
      await app.note(`Department offers ${d.join(' | ')}; Zone offers ${z.join(' | ')}; East in Department refused: ${refused}`);
      expect(d.sort(), 'Department offers only its own centres').toEqual([...cc.DEPT_CENTRES].sort());
      expect(refused, 'Expected: East cannot be chosen in the Department group').toBe(true);
      expect(z.sort(), 'Zone offers only its own centres').toEqual([...cc.ZONE_CENTRES].sort());
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
