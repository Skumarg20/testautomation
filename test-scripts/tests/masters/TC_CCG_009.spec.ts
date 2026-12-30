// TC_CCG_009: Under Group lists the available parent groups   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_09 (1. Create Cost Centre Group popup).
// Sheet: scenario "Click Under Group dropdown."; steps "Click Under Group dropdown."; expected "Available parent groups should be displayed."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: groups QA_CC_Department and QA_CC_Zone.
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Under Group list → F2 → open Under Group → 'Primary (no parent)' and every active group (QA_CC_Department, QA_CC_Zone, ...) are offered",
  { tag: ['@TC_CCG_009', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_009', createsData: false });
  try {
    await test.step('1. Open Create Cost Centre Group and the Under Group drop-down', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await cc.ensureGroup(app, cc.DEPT);
      await cc.ensureGroup(app, cc.ZONE);
      await cc.openList(app, 'group');
      await cc.openCreate(app, 'group');
      await app.click(cc.UNDER, { insideModal: true, note: 'Open Under Group' });
    });
    await test.step('2. Expected: the available parent groups are displayed', async () => {
      const opts = await cc.options(app, cc.UNDER);
      const active = (await cc.apiGroups(app)).filter((g) => g.Status === 1).map((g) => g.GroupName);
      halt(app);
      await app.screenshot('TC_CCG_009');
      await app.note(`options: ${opts.join(' | ')}`);
      expect(opts[0], 'first option').toBe('Primary (no parent)');
      expect(opts, 'every active group is offered as a parent').toEqual(expect.arrayContaining(active));
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await app.press('Escape', { optional: true });
      if (await cc.modalCount(app)) await cc.closePopup(app);
      await os.home(app);
    });
  }
});
