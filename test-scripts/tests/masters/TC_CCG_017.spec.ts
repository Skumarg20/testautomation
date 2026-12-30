// TC_CCG_017: F9 Clear resets every field of the popup   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_17 (1. Create Cost Centre Group popup).
// Sheet: scenario "Click F9 Clear after entering details."; steps "Click F9 Clear after entering details."; expected "All entered values should be cleared/reset."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: group QA_CC_Department.
// Destructive: none (nothing is saved).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Clear → F2 → name, Under Group QA_CC_Department, Description, Status Inactive → click F9 Clear → name and Description empty, Under Group 'Primary (no parent)', Status Active",
  { tag: ['@TC_CCG_017', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_017', createsData: false });
  try {
    await test.step('1. Enter details', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureGroup(app, cc.DEPT);
      await cc.openList(app, 'group');
      await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name: os.freshName('QA_CCG_017'), under: cc.DEPT, desc: 'to be cleared', status: 'Inactive' });
    });
    await test.step('2. Click F9 Clear', async () => {
      await app.click(`${cc.MODAL} #btn-Clear`, { insideModal: true, note: 'F9 Clear' });
      await app.sleep(1);
    });
    await test.step('3. Expected: all entered values are cleared / reset', async () => {
      const v = { name: await cc.value(app, cc.NAME), under: await cc.selected(app, cc.UNDER), desc: await cc.value(app, cc.DESC), status: await cc.selected(app, cc.STATUS) };
      halt(app);
      await app.screenshot('TC_CCG_017');
      expect(v).toEqual({ name: '', under: 'Primary (no parent)', desc: '', status: 'Active' });
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      if (await cc.modalCount(app)) await cc.closePopup(app);
      await os.home(app);
    });
  }
});
