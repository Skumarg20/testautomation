// TC_CCM_006: Cost Centre Management = Yes is kept after a page refresh   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_006 (1. Control Room - Enable/Disable Cost Centre).
// Sheet: scenario "Verify setting persistence"; steps "Enable the feature, refresh the page, and reopen Accounting Features."; expected "The saved setting is retained."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: none.
// Destructive: no data; one setting changed and put back by the fixture.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b2)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Setting persistence → Cost Centre Management = Yes, save → refresh the page → reopen the Control Room → still Yes",
  { tag: ['@TC_CCM_006', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_006', createsData: false });
  try {
    await test.step('1. Enable the feature (Cost Centre Management = Yes)', async () => {
      await cc.enterCompany(app);
      await app.setSetting('Cost Centre Management = Yes');
    });
    await test.step('2. Refresh the page', async () => {
      await app.reload({ note: 'Refresh (reload)' });
      await app.sleep(3);
    });
    await test.step('3. Reopen Accounting Features: the saved setting is retained', async () => {
      await app.assertSetting('Cost Centre Management = Yes');
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
