// TC_CCM_021: Cancel Cost Centre creation: nothing is saved   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_021 (3. Cost Centre Master).
// Sheet: scenario "Cancel Cost Centre creation"; steps "Enter details and cancel."; expected "The unsaved Cost Centre is not created."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres (made when absent).
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b1)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Cancel Cost Centre creation → F2 → name, Under Group → Esc → popup closes → no Cost Centre of that name",
  { tag: ['@TC_CCM_021', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_021', createsData: false });
  const name = os.freshName('QA_CC_021');
  try {
    await test.step('1. Enter details', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureKeyData(app, false);
      await cc.openList(app, 'centre');
      await cc.openCreate(app, 'centre');
      await cc.fillPopup(app, { name, under: cc.DEPT });
    });
    await test.step('2. Cancel (Esc)', async () => {
      await cc.closePopup(app);
      halt(app);
      expect(await cc.modalCount(app), 'the popup is closed').toBe(0);
    });
    await test.step('3. Expected: the unsaved Cost Centre is not created', async () => {
      await cc.search(app, name);
      const r = await cc.listRow(app, name);
      const c = await cc.centreByName(app, name);
      halt(app);
      expect(r, 'not listed').toBeFalsy();
      expect(c, 'not saved').toBeFalsy();
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
