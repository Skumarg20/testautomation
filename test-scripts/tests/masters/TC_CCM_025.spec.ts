// TC_CCM_025: Cost Centre Applicable = No: the ledger needs no allocation in a voucher   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_025 (4. Ledger Master - Cost Centre Settings).
// Sheet: scenario "Disable Cost Centre applicability"; steps "Set Cost Centre Applicable = No and save."; expected "The ledger does not require new Cost Centre allocations."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres; a fresh ledger QA_CC_Led025_<time> made with Applicable = Yes, then set to No.
// Destructive: creates one ledger (fresh name, kept); a payment is typed and left unsaved.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Disable Cost Centre applicability → ledger QA_CC_Led025_<time> (Applicable = Yes) → Applicable = No → F10 → not a Cost Centre ledger (API) → new payment with it: no Allocation button, no popup on Enter",
  { tag: ['@TC_CCM_025', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_025', createsData: true });
  const led = os.freshName('QA_CC_Led025');
  try {
    await test.step('Precondition: a ledger with Cost Centre Applicable = Yes', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureKeyData(app, false);
      const said = await cc.createLedger(app, led, { applicable: true });
      halt(app);
      expect(said, `saved (${said})`).toMatch(/saved successfully/i);
      expect((await cc.apiCcLedgers(app)).some((l) => l.LedgerName === led), 'a Cost Centre ledger now').toBe(true);
    });
    await test.step('1. Set Cost Centre Applicable = No and save', async () => {
      await cc.ledgerModifyForm(app, led);
      await app.select(cc.CC_APPLICABLE, 'No', { note: 'Cost Centre Applicable = No' });
      await app.sleep(1);
      const said = await cc.ledgerSave(app);
      halt(app);
      await app.note(`save: ${said}`);
      expect(said, 'saved').toMatch(/(saved|updated) successfully/i);
      expect((await cc.apiCcLedgers(app)).some((l) => l.LedgerName === led), 'no longer a Cost Centre ledger').toBe(false);
    });
    await test.step('2. Expected: the ledger does not require new allocations (a new payment offers none)', async () => {
      await cc.newPayment(app);
      const opened = await cc.paymentLine(app, led, 1000);
      const cell = await cc.allocCell(app, 0);
      halt(app);
      await app.screenshot('TC_CCM_025');
      await app.note(`popup: ${opened}; Allocation cell: '${cell}'`);
      expect(opened, 'no allocation popup').toBe(false);
      expect(cell, 'no Allocate button on the line').not.toMatch(/Allocat/i);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
