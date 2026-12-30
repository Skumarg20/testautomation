// TC_CCM_031: Default percentages that do not total 100 % are refused   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_031 (4. Ledger Master - Cost Centre Settings).
// Sheet: scenario "Validate default percentages"; steps "Configure allocation percentages that do not total 100%, if the business rules require 100%."; expected "The system validates the configuration or prevents saving according to the specified rules."; manual status: pass.
// Rule: each switched-on group must total 100.00 % ('Each selected group must total 100.00 %' in the window; server
// 'The percentages of each selected Cost Centre Group must total 100.00!').
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres; the ledger form is left unsaved.
// Destructive: none (nothing is saved).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Default % not 100 → new ledger: Applicable = Yes, Preallocate = Yes → Define %: Department R&D 50 % only → Submit → refused (must add up to 100.00, pending 50.00) → the ledger cannot be saved with it",
  { tag: ['@TC_CCM_031', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_031', createsData: false });
  const led = os.freshName('QA_CC_Led031');
  try {
    await test.step('1. Configure percentages that total 50 % (R&D 50 %)', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureKeyData(app, false);
      await cc.ledgerCreateForm(app, led);
      await app.select(cc.CC_APPLICABLE, 'Yes', { note: 'Applicable = Yes' });
      await app.sleep(1);
      await app.select(cc.CC_PREALLOCATE, 'Yes', { note: 'Preallocate = Yes' });
      await app.sleep(1.5);
      await cc.allocFill(app, cc.DEPT, [{ centre: 'R&D', pct: 50 }]);
    });
    await test.step('2. Submit: the configuration is validated', async () => {
      const sub = await cc.allocSubmit(app);
      halt(app);
      await app.screenshot('TC_CCM_031');
      await app.note(`submit: closed=${sub.closed}; ${sub.text.slice(0, 300)}`);
      expect(sub.closed, 'the window refuses to close').toBe(false);
      expect(sub.text, 'it says the percentages must add up to 100.00').toMatch(/must add up to 100\.00/);
    });
    await test.step('3. Expected: saving is prevented (the ledger is not saved with an incomplete distribution)', async () => {
      await cc.allocClose(app);
      await app.screenshot('TC_CCM_031_after_close');
      await app.note(`after closing the window: Preallocate = ${await cc.selected(app, cc.CC_PREALLOCATE).catch(() => '?')}`);
      await cc.ledgerMandatories(app);
      const said = await cc.ledgerSave(app);
      await app.note(`ledger save: ${said}`);
      const made = (await cc.apiCcLedgers(app)).find((x) => x.LedgerName === led);
      if (made) {
        const cfg = (await cc.apiLedgerConfig(app, [made.LedgerLinkid]))[0];
        expect(cfg.defaults.length === 0 || Math.abs(cfg.defaults.reduce((s, d) => s + d.allocationPer, 0) - 100) < 0.005, 'no 50 % distribution was saved').toBe(true);
      } else {
        expect(said, 'the save is refused').not.toMatch(/saved successfully/i);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
