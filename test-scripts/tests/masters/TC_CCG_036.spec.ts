// TC_CCG_036: A group cannot be moved under its own subgroup (no circular hierarchy)   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_36 (3. Hierarchy and Validation Test Cases).
// Sheet: scenario "Attempt to create a circular hierarchy, if applicable."; steps "Attempt to create a circular hierarchy, if applicable."; expected "System should prevent invalid hierarchy creation."; manual status: Pass.
// Prevented = the parent's Modify popup does not offer itself or its subgroup in Under Group, or the save is refused with
// 'A Cost Centre Group cannot be placed under itself or under one of its own sub-groups!' (StringResource).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: fresh groups QA_CCG_P36_<time> > _C.
// Destructive: creates Cost Centre Group(s) with fresh names and deletes them at the end.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Circular hierarchy → QA_CCG_P36_<time> with subgroup _C → Modify the parent → Under Group does not offer _C or itself (or the save is refused) → the parent stays at the root",
  { tag: ['@TC_CCG_036', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_036', createsData: true });
  const p = os.freshName('QA_CCG_P36');
  const c = `${p}_C`;
  try {
    await test.step('1. A parent with a subgroup', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureGroup(app, p);
      await cc.ensureGroup(app, c, p);
    });
    await test.step('2. Attempt to put the parent under its own subgroup', async () => {
      await cc.openEdit(app, 'group', p);
      const opts = await cc.options(app, cc.UNDER);
      await app.note(`Under Group options of ${p}: ${opts.join(' | ')}`);
      await app.screenshot('TC_CCG_036');
      if (opts.includes(c)) {
        await cc.fillPopup(app, { under: c });
        const out = await cc.savePopup(app);
        await app.note(`save: ${out.text}`);
        halt(app);
        expect(out.notes.map((n) => n.text), 'the circular move is refused').toContain(cc.MSG.circular);
        if (!out.closed) await cc.closePopup(app);
      } else {
        halt(app);
        expect(opts, 'the group itself is not offered as its own parent').not.toContain(p);
        await cc.closePopup(app);
      }
    });
    await test.step('3. Expected: the invalid hierarchy was not created', async () => {
      const g = await cc.groupByName(app, p);
      expect(g?.UnderCostCentreGroupLinkID || 0, `${p} is still at the root`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await cc.deleteRecord(app, 'group', c);
      await cc.deleteRecord(app, 'group', p);
      await os.home(app);
    });
  }
});
