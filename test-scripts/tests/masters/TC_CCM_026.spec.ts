// TC_CCM_026: Applicable = Yes and Preallocate = Yes: the default allocation is offered in the voucher   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_026 (4. Ledger Master - Cost Centre Settings).
// Sheet: scenario "Enable preallocation"; steps "Set Cost Centre Applicable = Yes and Preallocate = Yes."; expected "The configured default allocation is available during voucher entry."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres; a fresh ledger QA_CC_Led026_<time> with Preallocate = Yes: Department R&D 50 %, Store 50 %.
// Destructive: creates one ledger (fresh name, kept); a payment is typed and left unsaved.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b3)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Enable preallocation → new ledger QA_CC_Led026_<time>: Applicable = Yes, Preallocate = Yes → Define %: Department R&D 50, Store 50 → Submit → F10 → payment 1,000 with it → Enter → the popup comes filled: R&D 50 % 500, Store 50 % 500",
  { tag: ['@TC_CCM_026', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_026', createsData: true });
  const led = os.freshName('QA_CC_Led026');
  try {
    await test.step('1. Set Cost Centre Applicable = Yes and Preallocate = Yes (defaults R&D 50 %, Store 50 %)', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureKeyData(app, false);
      const said = await cc.createLedger(app, led, { applicable: true, preallocate: true, defaults: [{ group: cc.DEPT, rows: [{ centre: 'R&D', pct: 50 }, { centre: 'Store', pct: 50 }] }] });
      halt(app);
      await app.note(`save: ${said}`);
      expect(said, 'saved').toMatch(/saved successfully/i);
    });
    await test.step('2. Expected: the default allocation is available during voucher entry', async () => {
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, led, 1000);
      halt(app);
      expect(opened, 'the allocation popup opens').toBe(true);
      const t = await cc.allocToggles(app);
      await cc.allocTab(app, cc.DEPT);
      const rows = await cc.allocRows(app);
      const st = await cc.allocState(app);
      halt(app);
      await app.screenshot('TC_CCM_026');
      await app.note(`toggles ${JSON.stringify(t)}; rows ${JSON.stringify(rows.map((r) => [r.centre, r.pct, r.amount]))}; ${st.text.slice(0, 200)}`);
      expect(t[cc.DEPT], 'Department is switched on from the defaults').toBe(true);
      expect(rows.map((r) => [r.centre, r.pct, r.amount]), 'the default rows with their amounts').toEqual([['R&D', 50, 500], ['Store', 50, 500]]);
      expect(st.pending, 'nothing pending').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
