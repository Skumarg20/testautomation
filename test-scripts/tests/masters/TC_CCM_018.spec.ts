// TC_CCM_018: A second Cost Centre of the same name in the same group is refused ('Cost Centre already exists!')   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_018 (3. Cost Centre Master).
// Sheet: scenario "Validate duplicate Cost Centre"; steps "Create a centre with an existing name in the same group."; expected "Duplicate handling follows the defined business rules."; manual status: Pass.
// Rule (code): a Cost Centre name is unique per company among non-deleted rows -> 'Cost Centre already exists!'.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres (made when absent); a fresh Cost Centre QA_CC_018_<time>.
// Destructive: creates one Cost Centre (fresh name) and deletes it at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b1)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Duplicate Cost Centre → create QA_CC_018_<time> in QA_CC_Department → create it again in the same group → 'Cost Centre already exists!' → still one",
  { tag: ['@TC_CCM_018', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_018', createsData: true });
  const name = os.freshName('QA_CC_018');
  try {
    await test.step('1. Create a centre', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureKeyData(app, false);
      const out = await cc.createCentre(app, { name, group: cc.DEPT });
      halt(app);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `first save (${out.text})`).toBe(true);
    });
    await test.step('2. Create a centre with the same name in the same group', async () => {
      const out = await cc.createCentre(app, { name, group: cc.DEPT });
      halt(app);
      await app.screenshot('TC_CCM_018');
      await app.note(`second save: ${out.text}`);
      expect(out.notes.map((n) => n.text), "Expected: 'Cost Centre already exists!'").toContain(cc.MSG.centreExists);
    });
    await test.step('3. Expected: the duplicate is not created', async () => {
      expect((await cc.apiCentres(app)).filter((c) => c.CostCentreName === name).length, 'one Cost Centre of that name').toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'centre', name);
      await os.home(app);
    });
  }
});
