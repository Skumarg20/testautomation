// TC_CCM_002: With Cost Centre Management = Yes the Cost Centre submenu is in Master > Accounts Master   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_002 (1. Control Room - Enable/Disable Cost Centre).
// Sheet: scenario "Verify Cost Centre submenu"; steps "Enable the feature and navigate to Master -> Accounts Master."; expected "The Cost Centre submenu becomes available."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: none.
// Destructive: no data; one setting changed and put back by the fixture.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b3)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Cost Centre submenu → Cost Centre Management = Yes → Master > Accounts Master > Cost Centre offers Cost Centre Group and Cost Centre Master → both open their lists",
  { tag: ['@TC_CCM_002', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_002', createsData: false });
  try {
    await test.step('1. Enable the feature (Cost Centre Management = Yes)', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      await app.reload({ note: 'Reload so the menu reads the setting' });
      await app.sleep(3);
    });
    await test.step('2. Navigate to Master -> Accounts Master -> Cost Centre', async () => {
      const menu = await cc.menuEntries(app);
      halt(app);
      await app.note(`menu entries: ${menu.join(' ; ')}`);
      expect(menu, 'Master > Accounts Master > Cost Centre > Cost Centre Group is offered').toContain(cc.MENU_ENTRY('Cost Centre Group'));
      expect(menu, 'Master > Accounts Master > Cost Centre > Cost Centre Master is offered').toContain(cc.MENU_ENTRY('Cost Centre Master'));
    });
    await test.step('3. Expected: the Cost Centre submenu is available (both entries open their lists)', async () => {
      await cc.openFromMenu(app, 'Cost Centre Group');
      await app.assertText('Cost Centre Group List');
      await cc.openFromMenu(app, 'Cost Centre Master');
      await app.assertText('Cost Centre List');
      await app.screenshot('TC_CCM_002');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
