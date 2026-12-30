// TC_CCG_012: Description is optional and can be edited   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_12 (1. Create Cost Centre Group popup).
// Sheet: scenario "Verify Description field."; steps "Verify Description field."; expected "Description should be optional and editable."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh group QA_CCG_012_<time>.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Description optional and editable → F2 → name only, Description empty → F10 → saved → edit → Description 'QA description' → Update → saved description",
  { tag: ['@TC_CCG_012', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_012', createsData: true });
  const name = os.freshName('QA_CCG_012');
  try {
    await test.step('1. Save a group with the Description left empty (optional)', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name });
      const out = await cc.savePopup(app);
      halt(app);
      expect(out.notes.some((n) => /saved successfully/i.test(n.text)), `saved without a description (${out.text})`).toBe(true);
      expect((await cc.groupByName(app, name))?.Description ?? 'x', 'saved with an empty description').toBe('');
    });
    await test.step('2. Edit the Description and save', async () => {
      const out = await cc.editRecord(app, 'group', name, { desc: 'QA description' });
      halt(app);
      await app.screenshot('TC_CCG_012');
      await app.note(`update: ${out.text}`);
      expect((await cc.groupByName(app, name))?.Description, 'Expected: the description is editable (saved)').toBe('QA description');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
