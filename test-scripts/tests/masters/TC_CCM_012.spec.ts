// TC_CCM_012: Cancel Cost Centre Group creation: nothing is saved   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_012 (2. Cost Centre Group Master).
// Sheet: scenario "Cancel group creation"; steps "Enter group details and cancel without saving."; expected "No new group is created."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: none (the name typed is never saved).
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Cancel group creation → F2 → Group Name, Description → Esc (Close) → popup closes → no group of that name",
  { tag: ['@TC_CCM_012', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_012', createsData: false });
  const name = os.freshName('QA_CCG_012');
  try {
    await test.step('1. Enter group details', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.openList(app, 'group');
      await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name, desc: 'cancel test' });
    });
    await test.step('2. Cancel without saving (Esc)', async () => {
      await cc.closePopup(app);
      halt(app);
      expect(await cc.modalCount(app), 'the popup is closed').toBe(0);
    });
    await test.step('3. Expected: no new group is created', async () => {
      await cc.openList(app, 'group');
      await cc.search(app, name);
      const listed = await cc.listRow(app, name);
      const g = await cc.groupByName(app, name);
      halt(app);
      expect(listed, 'not listed').toBeFalsy();
      expect(g, 'not saved').toBeFalsy();
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
