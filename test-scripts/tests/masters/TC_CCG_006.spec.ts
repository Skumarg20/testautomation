// TC_CCG_006: Duplicate Group Name shows the duplicate-name message   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_06 (1. Create Cost Centre Group popup).
// Sheet: scenario "Enter duplicate Group Name."; steps "Enter duplicate Group Name."; expected "System should display an appropriate duplicate-name validation message."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: a fresh group QA_CCG_006_<time>.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Duplicate Group Name → create QA_CCG_006_<time> → F2, same name → F10 → 'Cost Centre Group already exists!' → still one",
  { tag: ['@TC_CCG_006', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_006', createsData: true });
  const name = os.freshName('QA_CCG_006');
  try {
    await test.step('Precondition: the group exists', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureGroup(app, name);
    });
    await test.step('1. Enter the duplicate Group Name and save', async () => {
      await cc.openList(app, 'group');
      await cc.openCreate(app, 'group');
      await cc.fillPopup(app, { name });
      const out = await cc.savePopup(app);
      halt(app);
      await app.screenshot('TC_CCG_006');
      await app.note(`save: ${out.text}`);
      expect(out.notes.map((n) => n.text), "Expected: 'Cost Centre Group already exists!'").toContain(cc.MSG.groupExists);
      expect((await cc.apiGroups(app)).filter((g) => g.GroupName === name).length, 'still one group of that name').toBe(1);
      if (!out.closed) await cc.closePopup(app);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', name);
      await os.home(app);
    });
  }
});
