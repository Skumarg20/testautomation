// TC_CCG_015: Group saved with Status Active   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_15 (1. Create Cost Centre Group popup).
// Sheet: scenario "Select Active status and save."; steps "Select Active status and save."; expected "Group should be created with Active status."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh group QA_CCG_015_<time>.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Active status → F2 → name, Status Active → F10 → listed Active, saved with Status 1",
  { tag: ['@TC_CCG_015', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_015', createsData: true });
  const name = os.freshName('QA_CCG_015');
  try {
    await test.step('1. Select Active status and save', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name, status: 'Active' });
      const out = await cc.savePopup(app);
      halt(app);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `saved (${out.text})`).toBe(true);
    });
    await test.step('2. Expected: the group is created with Active status', async () => {
      await cc.search(app, name);
      const r = await cc.listRow(app, name);
      const g = await cc.groupByName(app, name);
      halt(app);
      await app.screenshot('TC_CCG_015');
      expect(r?.cus_StatusText, 'listed Active').toBe('Active');
      expect(g?.Status, 'saved Active (1)').toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
