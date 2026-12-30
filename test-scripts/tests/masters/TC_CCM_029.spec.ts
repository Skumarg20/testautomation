// TC_CCM_029: Ledger Cost Centre settings are kept after save and reopen   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_029 (4. Ledger Master - Cost Centre Settings).
// Sheet: scenario "Save and reopen ledger settings"; steps "Update applicability and preallocation, save, and reopen the ledger."; expected "The saved configuration is retained."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres; a fresh ledger QA_CC_Led029_<time>: Applicable = Yes, Preallocate = Yes, Zone East/North/South/West 25 % each.
// Destructive: creates one ledger (fresh name, kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Save and reopen → new ledger QA_CC_Led029_<time>: Applicable = Yes, Preallocate = Yes, Zone 25 % x 4 → F10 → reopen → Applicable Yes, Preallocate Yes; the saved percentages are the same (API)",
  { tag: ['@TC_CCM_029', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_029', createsData: true });
  const led = os.freshName('QA_CC_Led029');
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Set applicability and preallocation, save', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureKeyData(app);
      const said = await cc.createLedger(app, led, { applicable: true, preallocate: true, defaults: [{ group: cc.ZONE, rows: cc.ZONE_CENTRES.map((c) => ({ centre: c, pct: 25 })) }] });
      halt(app);
      expect(said, `saved (${said})`).toMatch(/saved successfully/i);
    });
    await test.step('2. Reopen the ledger', async () => {
      await cc.ledgerModifyForm(app, led);
    });
    await test.step('3. Expected: the saved configuration is retained', async () => {
      const a = await cc.selected(app, cc.CC_APPLICABLE);
      const p = await cc.selected(app, cc.CC_PREALLOCATE);
      halt(app);
      await app.screenshot('TC_CCM_029');
      expect(a, 'Cost Centre Applicable').toBe('Yes');
      expect(p, 'Preallocate').toBe('Yes');
      const l = (await cc.apiCcLedgers(app)).find((x) => x.LedgerName === led);
      const cfg = (await cc.apiLedgerConfig(app, [l!.LedgerLinkid]))[0];
      await app.note(`config: ${JSON.stringify(cfg)}`);
      expect(cfg.defaults.map((d) => [d.costCentreLinkid, d.allocationPer]).sort(), 'the saved percentages')
        .toEqual(cc.ZONE_CENTRES.map((c) => [ids[c], 25]).sort());
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
