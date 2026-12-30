// TC_CCM_027: Applicable = Yes, Preallocate = No: allocation is typed by hand in the voucher   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_027 (4. Ledger Master - Cost Centre Settings).
// Sheet: scenario "Disable preallocation"; steps "Set Cost Centre Applicable = Yes and Preallocate = No."; expected "The user can enter allocations manually, subject to the applicable rules."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres; a fresh ledger QA_CC_Led027_<time> (Applicable = Yes, Preallocate = No); one payment of 1,000 (R&D 1,000).
// Destructive: creates one ledger and saves one payment of 1,000 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b3)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Disable preallocation → new ledger QA_CC_Led027_<time>: Applicable = Yes, Preallocate = No → payment 1,000 with it → Enter → the popup opens empty (no group on) → Department: R&D 1,000 → Submit → F10 → saved with that allocation",
  { tag: ['@TC_CCM_027', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_027', createsData: true });
  const led = os.freshName('QA_CC_Led027');
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Set Cost Centre Applicable = Yes and Preallocate = No', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureKeyData(app, false);
      const said = await cc.createLedger(app, led, { applicable: true, preallocate: false });
      halt(app);
      expect(said, `saved (${said})`).toMatch(/saved successfully/i);
    });
    await test.step('2. In a payment the popup opens without defaults', async () => {
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, led, 1000);
      halt(app);
      expect(opened, 'the allocation popup opens').toBe(true);
      const t = await cc.allocToggles(app);
      halt(app);
      await app.note(`toggles: ${JSON.stringify(t)}`);
      expect(Object.values(t).some((v) => v), 'no group is switched on (no defaults)').toBe(false);
    });
    await test.step('3. Expected: the allocation can be entered manually and saved', async () => {
      await cc.allocFill(app, cc.DEPT, [{ centre: 'R&D', amount: 1000 }]);
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `the manual allocation is accepted (${sub.text})`).toBe(true);
      const s = await cc.savePayment(app);
      halt(app);
      await app.screenshot('TC_CCM_027');
      expect(s.ok, `saved (${s.said})`).toBe(true);
      const rows = await cc.apiVoucherAllocation(app, s.voucherLinkid);
      expect(rows.map((r) => [r.costCentreLinkid, r.amount]), 'saved: R&D 1,000').toEqual([[ids['R&D'], 1000]]);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
