// TC_CCG_020: The 'F10 Save' button saves a valid group   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_20 (1. Create Cost Centre Group popup).
// Sheet: scenario "Click F10 Save with valid details."; steps "Click F10 Save with valid details."; expected "Group should be saved successfully."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh group QA_CCG_020_<time>.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("F10 Save button → F2 → valid name → click 'F10 Save' → 'Record saved' toast, popup closes, group listed and saved",
  { tag: ['@TC_CCG_020', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_020', createsData: true });
  const name = os.freshName('QA_CCG_020');
  try {
    await test.step('1. Enter valid details and click F10 Save', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name, desc: 'saved by the Save button' });
      const out = await cc.savePopup(app, 'click');
      halt(app);
      await app.note(`save: ${out.text}`);
      expect(out.notes.some((n) => n.kind === 'success' && /saved successfully/i.test(n.text)), `success (${out.text})`).toBe(true);
      expect(out.closed, 'the popup closes').toBe(true);
    });
    await test.step('2. Expected: the group is saved', async () => {
      await cc.search(app, name);
      const r = await cc.listRow(app, name);
      const g = await cc.groupByName(app, name);
      halt(app);
      await app.screenshot('TC_CCG_020');
      expect(r, 'listed').toBeTruthy();
      expect(g?.Description, 'saved with its details').toBe('saved by the Save button');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
