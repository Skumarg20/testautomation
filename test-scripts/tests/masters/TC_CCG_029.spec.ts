// TC_CCG_029: F9 key clears the form   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_29 (Keyboard Shortcut Test Cases).
// Sheet: scenario "Press F9"; steps "Press F9"; expected "Form fields should be cleared/reset."; manual status: Pass.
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

test("Press F9 → F2 → name, Under Group, Description, Status Inactive → F9 key → all fields back to empty / 'Primary (no parent)' / Active",
  { tag: ['@TC_CCG_029', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_029', createsData: false });
  try {
    await test.step('1. Enter details', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureGroup(app, cc.DEPT);
      await cc.openList(app, 'group');
      await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name: os.freshName('QA_CCG_029'), under: cc.DEPT, desc: 'to be cleared', status: 'Inactive' });
    });
    await test.step('2. Press F9', async () => {
      await app.press('F9', { target: cc.NAME, note: 'F9' });
      await app.sleep(1);
    });
    await test.step('3. Expected: the form fields are cleared / reset', async () => {
      const v = { name: await cc.value(app, cc.NAME), under: await cc.selected(app, cc.UNDER), desc: await cc.value(app, cc.DESC), status: await cc.selected(app, cc.STATUS) };
      halt(app);
      await app.screenshot('TC_CCG_029');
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
