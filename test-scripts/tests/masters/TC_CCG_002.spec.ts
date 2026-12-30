// TC_CCG_002: Group Name shows its label and the mandatory (*) mark   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_02 (1. Create Cost Centre Group popup).
// Sheet: scenario "Verify Group Name field."; steps "Verify Group Name field."; expected "Group Name label and mandatory (*) indicator should be displayed."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: none.
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Group Name field → F2 → the label reads \"Group Name\" with a red * mandatory mark next to the name box",
  { tag: ['@TC_CCG_002', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_002', createsData: false });
  try {
    await test.step('1. Open Create Cost Centre Group', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
    });
    await test.step('2. Expected: the Group Name label and its mandatory (*) mark are displayed', async () => {
      const lab = app.page.locator(`xpath=(//ngb-modal-window)[last()]//label[.//following::input[1][@id="txtCcName"]][starts-with(normalize-space(),"Group Name")]`).first();
      const text = ((await lab.textContent().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
      const star = await lab.locator('span.text-danger').textContent().catch(() => '');
      halt(app);
      await app.screenshot('TC_CCG_002');
      expect(text, 'label text').toBe('Group Name *');
      expect((star || '').trim(), 'the mandatory mark').toBe('*');
      expect(await lab.locator('span.text-danger').isVisible(), 'the mark is shown').toBe(true);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      if (await cc.modalCount(app)) await cc.closePopup(app);
      await os.home(app);
    });
  }
});
