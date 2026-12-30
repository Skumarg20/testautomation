// TC_CCG_004: A valid Group Name is accepted as typed   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_04 (1. Create Cost Centre Group popup).
// Sheet: scenario "Enter a valid Group Name."; steps "Enter a valid Group Name."; expected "Text should be accepted."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: none (the popup is closed without saving).
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Valid Group Name → F2 → type QA_CCG_004_<time> → the box holds exactly the text, no message",
  { tag: ['@TC_CCG_004', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_004', createsData: false });
  const name = os.freshName('QA_CCG_004');
  try {
    await test.step('1. Open Create Cost Centre Group', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
    });
    await test.step('2. Enter a valid Group Name: the text is accepted', async () => {
      const read = cc.watchNotes(app);
      await cc.fillPopup(app, { name });
      await app.sleep(1);
      const v = await cc.value(app, cc.NAME);
      const notes = await read();
      halt(app);
      await app.screenshot('TC_CCG_004');
      expect(v, 'the box holds the name typed').toBe(name);
      expect(notes.length, `no validation message (${cc.notesText(notes)})`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      if (await cc.modalCount(app)) await cc.closePopup(app);
      await os.home(app);
    });
  }
});
