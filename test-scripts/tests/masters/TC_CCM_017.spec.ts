// TC_CCM_017: Cost Centre without a name or without a group is refused with a message   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_017 (3. Cost Centre Master).
// Sheet: scenario "Validate mandatory fields"; steps "Attempt to save without entering the required centre name or group."; expected "Appropriate validation is displayed."; manual status: Pass.
// Messages from the code: 'Cost Centre name is required!' and 'Select a Cost Centre Group!'.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres (made when absent).
// Destructive: none (nothing is saved).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b1)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Mandatory centre fields → F2 → no name → F10 → 'Cost Centre name is required!' → a name but no group → F10 → 'Select a Cost Centre Group!' → nothing saved",
  { tag: ['@TC_CCM_017', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_017', createsData: false });
  const name = os.freshName('QA_CC_017');
  let before = 0;
  try {
    await test.step('1. Attempt to save without a centre name', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureKeyData(app, false);
      before = (await cc.apiCentres(app)).length;
      await cc.openList(app, 'centre');
      await cc.openCreate(app, 'centre');
      await cc.fillPopup(app, { under: cc.DEPT });
      const out = await cc.savePopup(app);
      halt(app);
      await app.note(`no name: ${out.text}`);
      expect(out.notes.map((n) => n.text), "Expected: 'Cost Centre name is required!'").toContain(cc.MSG.centreRequired);
      expect(out.closed, 'saving prevented (popup open)').toBe(false);
    });
    await test.step('2. Attempt to save without a group', async () => {
      await cc.fillPopup(app, { name, under: 'Select Cost Centre Group' });
      const out = await cc.savePopup(app);
      halt(app);
      await app.screenshot('TC_CCM_017');
      await app.note(`no group: ${out.text}`);
      expect(out.notes.map((n) => n.text), "Expected: 'Select a Cost Centre Group!'").toContain(cc.MSG.selectGroup);
      expect(out.closed, 'saving prevented (popup open)').toBe(false);
      await cc.closePopup(app);
    });
    await test.step('3. Expected: nothing is saved', async () => {
      expect((await cc.apiCentres(app)).length, 'no Cost Centre was added').toBe(before);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
