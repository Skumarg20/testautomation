// TC_CCM_024: Cost Centre Applicable = Yes on a ledger makes it take part in Cost Centre allocation   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_024 (4. Ledger Master - Cost Centre Settings).
// Sheet: scenario "Enable Cost Centre applicability"; steps "Open a ledger and set Cost Centre Applicable = Yes. Save."; expected "Cost Centre allocation is applicable to the ledger."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh ledger QA_CC_Led024_<time> (Indirect Expenses) made with Applicable = No first.
// Destructive: creates one ledger (fresh name, kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Enable Cost Centre applicability → ledger QA_CC_Led024_<time> (Applicable = No) → open it → Cost Centre Applicable = Yes → F10 → saved → the ledger is a Cost Centre ledger (API: Applicable 1, eligible)",
  { tag: ['@TC_CCM_024', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_024', createsData: true });
  const led = os.freshName('QA_CC_Led024');
  try {
    await test.step('Precondition: a ledger with Cost Centre Applicable = No', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      const said = await cc.createLedger(app, led, { applicable: false });
      halt(app);
      expect(said, `the ledger is saved (${said})`).toMatch(/saved successfully/i);
      expect((await cc.apiCcLedgers(app)).some((l) => l.LedgerName === led), 'not a Cost Centre ledger yet').toBe(false);
    });
    await test.step('1. Open the ledger and set Cost Centre Applicable = Yes; save', async () => {
      await cc.ledgerModifyForm(app, led);
      await app.select(cc.CC_APPLICABLE, 'Yes', { note: 'Cost Centre Applicable = Yes' });
      await app.sleep(1);
      const said = await cc.ledgerSave(app);
      halt(app);
      await app.screenshot('TC_CCM_024');
      await app.note(`save: ${said}`);
      expect(said, 'the ledger is saved').toMatch(/(saved|updated) successfully/i);
    });
    await test.step('2. Expected: Cost Centre allocation is applicable to the ledger', async () => {
      const l = (await cc.apiCcLedgers(app)).find((x) => x.LedgerName === led);
      expect(l, 'listed among the Cost Centre ledgers').toBeTruthy();
      const cfg = (await cc.apiLedgerConfig(app, [l!.LedgerLinkid]))[0];
      await app.note(`config: ${JSON.stringify(cfg)}`);
      expect(cfg?.CostCentreApplicable, 'Applicable = 1').toBe(1);
      expect(cfg?.eligible, 'eligible').toBe(true);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
