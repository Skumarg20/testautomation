// TC_CCM_015: Create a Cost Centre under a selected group   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_015 (3. Cost Centre Master).
// Sheet: scenario "Create a Cost Centre"; steps "Select a group, enter a centre name such as R&D, and save."; expected "The Cost Centre is created under the selected group."; manual status: Pass.
// The sheet's R&D already exists in QA_CC_Department (key data; names are unique per company), so the case makes R&D_<time>.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department / QA_CC_Zone with the key-data centres (made when absent); a fresh Cost Centre R&D_<time>.
// Destructive: creates one Cost Centre (fresh name) and deletes it at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b1)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Create a Cost Centre → Cost Centre List → F2 → Under Group QA_CC_Department, name R&D_<time> → F10 → saved → listed under QA_CC_Department (list and API)",
  { tag: ['@TC_CCM_015', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_015', createsData: true });
  const name = os.freshName('R&D');
  let ids: Record<string, number> = {};
  try {
    await test.step('1. Select a group and enter a centre name', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      ids = await cc.ensureKeyData(app, false);
      await cc.openList(app, 'centre');
      await cc.openCreate(app, 'centre');
      await cc.fillPopup(app, { under: cc.DEPT, name });
    });
    await test.step('2. Save (F10)', async () => {
      const out = await cc.savePopup(app);
      halt(app);
      await app.note(`save: ${out.text}`);
      expect(out.notes.some((n) => n.kind === 'success' && /saved successfully/i.test(n.text)), `saved (${out.text})`).toBe(true);
    });
    await test.step('3. Expected: the Cost Centre is created under the selected group', async () => {
      await cc.search(app, name);
      const r = await cc.listRow(app, name);
      const c = await cc.centreByName(app, name);
      halt(app);
      await app.screenshot('TC_CCM_015');
      expect(r?.cus_UnderGroupName, 'listed under QA_CC_Department').toBe(cc.DEPT);
      expect(c?.UnderCostCentreGroupLinkID, 'saved under QA_CC_Department').toBe(ids[cc.DEPT]);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'centre', name);
      await os.home(app);
    });
  }
});
