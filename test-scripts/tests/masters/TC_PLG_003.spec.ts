// TC_PLG_003: Parent Ledger option for Debtor subgroup   (P2)
// Source: D:\parentledger28_12.xlsx, Sheet1, row 4 (TC_03): steps "1. Select a subgroup under Debtor. 2. Check Parent Ledger field."; expected "Parent Ledger option should be visible and enabled."; manual status Pass.
// Rule in the code (code-kb, createledger.component.ts:334 / .html:672-685): the Parent Ledger box (#ddlParentLedger) is
//   drawn when Control Room 4596 'Parent Ledger Required' = Yes; the code has no account-group check
//   (ParentLedger_Functional_Specification.md 'Visibility rule differs from FRD'). The case sets the setting Yes;
//   the fixture puts the old value (No) back. Live 28-Dec-2026 (probe): visible + enabled for every group tried.
// Company: QA GST Billing General. Setting: Parent Ledger Required = Yes (put back by the fixture).
// Test data: account group QA_PLG_Debtor_Sub under Sundry Debtors (created once when missing, reused).
// Destructive: nothing is saved on the ledger form; one setting is changed and put back.
// Written 28-Dec-2026. Live status: Pass (28-12-2026, books6, ajay)
import { test, expect } from '../../lib/fixtures';
import * as pl from '../../lib/parentLedgerSteps';


test("Parent Ledger for a Sundry Debtors subgroup → Create Ledger → Account Group QA_PLG_Debtor_Sub (under Sundry Debtors) → Parent Ledger is visible and enabled",
  { tag: ['@TC_PLG_003', '@p2', '@masters', '@ledger', '@parent-ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_PLG_003', createsData: false });
  try {
    await test.step("1. QA GST Billing General; Parent Ledger Required = Yes; Master > Ledger (Alt+L) > Create (F2): Create Ledger opens; Party Name 'QA_PLG_Not_Saved' (the form keeps the cursor in an empty Party Name; never saved)", async () => {
      await pl.enterCompany(app);
      await pl.parentLedgerOn(app);
      await pl.ensureSheetData(app, { debtorSub: true });
      await pl.openCreate(app);
    });

    await test.step('2. Account Group: select QA_PLG_Debtor_Sub (a subgroup under Sundry Debtors)', async () => {
      await pl.pickGroup(app, 'QA_PLG_Deb', 'QA_PLG_Debtor_Sub');
    });

    await test.step('3. Parent Ledger is visible and enabled', async () => {
      await pl.expectShownEnabled(app, 'QA_PLG_Debtor_Sub (under Sundry Debtors)');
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
