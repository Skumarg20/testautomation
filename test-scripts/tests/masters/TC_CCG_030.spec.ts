// TC_CCG_030: Esc key closes the popup   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Cost Centre Group List", row TC_30 (Keyboard Shortcut Test Cases).
// Sheet: scenario "Press Esc"; steps "Press Esc"; expected "Popup should close."; manual status: Pass.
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

test("Press Esc → F2 → Esc key → the popup closes",
  { tag: ['@TC_CCG_030', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCG_030', createsData: false });
  try {
    await test.step('1. Open Create Cost Centre Group', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
    await cc.openList(app, 'group');
    await cc.openCreate(app, 'group');
    });
    await test.step('2. Press Esc: the popup closes', async () => {
      await cc.closePopup(app, 'Escape', false);
      halt(app);
      expect(await cc.modalCount(app), 'the popup is closed').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
