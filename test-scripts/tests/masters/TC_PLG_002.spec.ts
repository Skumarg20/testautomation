// TC_PLG_002: Parent Ledger option for Creditor group   (P2)
// Source: D:\parentledger28_12.xlsx, Sheet1, row 3 (TC_02): steps "1. Open Ledger Creation. 2. Select Creditor group."; expected "Parent Ledger option should be visible and enabled."; manual status Pass.
// Rule in the code (code-kb, createledger.component.ts:334 / .html:672-685): the Parent Ledger box (#ddlParentLedger) is
//   drawn when Control Room 4596 'Parent Ledger Required' = Yes; the code has no account-group check
//   (ParentLedger_Functional_Specification.md 'Visibility rule differs from FRD'). The case sets the setting Yes;
//   the fixture puts the old value (No) back. Live 28-Dec-2026 (probe): visible + enabled for every group tried.
// Company: QA GST Billing General. Setting: Parent Ledger Required = Yes (put back by the fixture).
// Test data: none (nothing is saved).
// Destructive: nothing is saved; one setting is changed and put back.
// Written 28-Dec-2026. Live status: Pass (28-12-2026, books6, ajay)
import { test, expect } from '../../lib/fixtures';
import * as pl from '../../lib/parentLedgerSteps';


test("Parent Ledger for Sundry Creditors → Create Ledger → Account Group Sundry Creditors → Parent Ledger is visible and enabled",
  { tag: ['@TC_PLG_002', '@p2', '@masters', '@ledger', '@parent-ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_PLG_002', createsData: false });
  try {
    await test.step("1. QA GST Billing General; Parent Ledger Required = Yes; Master > Ledger (Alt+L) > Create (F2): Create Ledger opens; Party Name 'QA_PLG_Not_Saved' (the form keeps the cursor in an empty Party Name; never saved)", async () => {
      await pl.enterCompany(app);
      await pl.parentLedgerOn(app);
      await pl.openCreate(app);
    });

    await test.step('2. Account Group: select Sundry Creditors', async () => {
      await pl.pickGroup(app, 'Sundry Cr', 'Sundry Creditors');
    });

    await test.step('3. Parent Ledger is visible and enabled', async () => {
      await pl.expectShownEnabled(app, 'Sundry Creditors');
    });

    await test.step('4. Esc out without saving (close prompt: Yes)', async () => {
      await pl.leave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pl.leave(app);
    });
  }
});
