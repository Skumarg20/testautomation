// TC_CCM_028: Preallocate cannot be set while Cost Centre Applicable = No   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_028 (4. Ledger Master - Cost Centre Settings).
// Sheet: scenario "Verify preallocation dependency"; steps "Attempt to enable Preallocate when Cost Centre Applicable = No."; expected "The system prevents or handles the conflicting configuration according to the defined business rules."; manual status: Pass.
// Rule (TD-25): Preallocate is shown only when Applicable = Yes; switching Applicable back to No hides it again.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: none (the ledger form is left unsaved).
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b3)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Preallocation dependency → Create Party, Indirect Expenses → Applicable = No: no Preallocate field → Applicable = Yes: Preallocate shown → back to No: Preallocate hidden again",
  { tag: ['@TC_CCM_028', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_028', createsData: false });
  try {
    await test.step('1. New ledger (Indirect Expenses) with Cost Centre Applicable = No', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ledgerCreateForm(app, os.freshName('QA_CC_Led028'));
      await app.select(cc.CC_APPLICABLE, 'No', { note: 'Applicable = No' });
      await app.sleep(1);
      const shown = await cc.visible(app, cc.CC_PREALLOCATE);
      halt(app);
      await app.screenshot('TC_CCM_028_no');
      expect(shown, 'Preallocate cannot be enabled: it is not offered while Applicable = No').toBe(false);
    });
    await test.step('2. Applicable = Yes shows Preallocate; No hides it again', async () => {
      await app.select(cc.CC_APPLICABLE, 'Yes', { note: 'Applicable = Yes' });
      await app.sleep(1);
      const yes = await cc.visible(app, cc.CC_PREALLOCATE);
      await app.select(cc.CC_APPLICABLE, 'No', { note: 'Applicable = No again' });
      await app.sleep(1);
      const back = await cc.visible(app, cc.CC_PREALLOCATE);
      halt(app);
      await app.screenshot('TC_CCM_028_back');
      expect(yes, 'Preallocate is offered with Applicable = Yes').toBe(true);
      expect(back, 'the conflicting configuration is prevented (hidden again)').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
