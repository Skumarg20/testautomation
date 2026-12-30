// TC_CCG_003: Save without Group Name shows the validation message   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_03 (1. Create Cost Centre Group popup).
// Sheet: scenario "Click Save without entering Group Name."; steps "Click Save without entering Group Name."; expected "Validation message should appear."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: none.
// Destructive: none (nothing is saved).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Save without Group Name → F2 → click Save with the name empty → 'Cost Centre Group name is required!' → popup stays open",
  { tag: ['@TC_CCG_003', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_003', createsData: false });
  let before = 0;
  try {
    await test.step('1. Open Create Cost Centre Group', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
      before = (await cc.apiGroups(app)).length;
    });
    await test.step('2. Click Save without a Group Name', async () => {
      const out = await cc.savePopup(app, 'click');
      halt(app);
      await app.screenshot('TC_CCG_003');
      await app.note(`save: ${out.text}`);
      expect(out.notes.map((n) => n.text), "Expected: the validation message 'Cost Centre Group name is required!'").toContain(cc.MSG.groupRequired);
      expect(out.closed, 'the popup stays open').toBe(false);
      expect((await cc.apiGroups(app)).length, 'nothing saved').toBe(before);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      if (await cc.modalCount(app)) await cc.closePopup(app);
      await os.home(app);
    });
  }
});
