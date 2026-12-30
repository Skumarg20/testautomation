// TC_CCM_001: Enable Cost Centre Management in the Control Room   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_001 (1. Control Room - Enable/Disable Cost Centre).
// Sheet: scenario "Enable Cost Centre Management"; steps "Open Control Room -> Accounting Features. Set Cost Centre = Yes and save."; expected "Cost Centre Management is enabled successfully."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = No first (precondition), then Yes; the fixture puts the old value back.
// Test data: none.
// Destructive: no data; one setting changed and put back by the fixture.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Enable Cost Centre Management → Control Room: Cost Centre Management = No (precondition) → set Yes and save → reads Yes after a reload and the Cost Centre masters are offered in the menu",
  { tag: ['@TC_CCM_001', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_001', createsData: false });
  try {
    await test.step('1. Open Control Room -> Accounting Features (Cost Centre Management = No before, precondition)', async () => {
      await cc.enterCompany(app);
      await app.ensureSetting('Cost Centre Management = No');
    });
    await test.step('2. Set Cost Centre Management = Yes and save', async () => {
      await app.setSetting('Cost Centre Management = Yes');
    });
    await test.step('3. Expected: Cost Centre Management is enabled (Yes after a reload; Master > Accounts Master > Cost Centre is offered)', async () => {
      await app.reload({ note: 'Reload the page' });
      await app.sleep(3);
      await app.assertSetting('Cost Centre Management = Yes');
      const menu = await cc.menuEntries(app);
      halt(app);
      await app.note(`menu entries: ${menu.join(' ; ')}`);
      expect(menu, 'Cost Centre Group is offered').toContain(cc.MENU_ENTRY('Cost Centre Group'));
      expect(menu, 'Cost Centre Master is offered').toContain(cc.MENU_ENTRY('Cost Centre Master'));
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
