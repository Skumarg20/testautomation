// TC_CCG_016: Group saved with Status Inactive; no Cost Centre can be created under it   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_16 (1. Create Cost Centre Group popup).
// Sheet: scenario "Select Inactive status and save."; steps "Select Inactive status and save."; expected "Group should be created with Inactive status. Software should not allow to create with inactve group"; manual status: Pass.
// Both halves of the expected text are checked: the group is saved Inactive, and the Create Cost Centre popup does not offer it
// (so no Cost Centre can be created under an inactive group).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh group QA_CCG_016_<time>.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Inactive status → F2 → name, Status Inactive → F10 → listed Inactive, saved with Status 0 → Create Cost Centre does not offer it",
  { tag: ['@TC_CCG_016', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_016', createsData: true });
  const name = os.freshName('QA_CCG_016');
  try {
    await test.step('1. Select Inactive status and save', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name, status: 'Inactive' });
      const out = await cc.savePopup(app);
      halt(app);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `saved (${out.text})`).toBe(true);
    });
    await test.step('2. Expected: the group is created with Inactive status', async () => {
      await cc.search(app, name);
      const r = await cc.listRow(app, name);
      const g = await cc.groupByName(app, name);
      halt(app);
      expect(r?.cus_StatusText, 'listed Inactive').toBe('Inactive');
      expect(g?.Status, 'saved Inactive (0)').toBe(0);
    });
    await test.step('3. Expected: no Cost Centre can be created under the inactive group (not offered)', async () => {
      await cc.openList(app, 'centre');
      await cc.openCreate(app, 'centre');
      const opts = await cc.options(app, cc.UNDER);
      halt(app);
      await app.screenshot('TC_CCG_016');
      expect(opts, 'the inactive group is not offered for a new Cost Centre').not.toContain(name);
      await cc.closePopup(app);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
