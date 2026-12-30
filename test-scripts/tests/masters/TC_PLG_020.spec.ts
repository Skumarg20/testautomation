// TC_PLG_020: Change subgroup within Creditor   (P2)
// Source: D:\parentledger28_12.xlsx, Sheet1, row 25 (TC_20): steps "1. Select Creditor group. 2. Change between its available subgroups."; expected "Parent Ledger option should remain visible and enabled."; manual status Pass.
// Rule in the code (code-kb, createledger.component.ts:334 / .html:672-685): the Parent Ledger box (#ddlParentLedger) is
//   drawn when Control Room 4596 'Parent Ledger Required' = Yes; the code has no account-group check
//   (ParentLedger_Functional_Specification.md 'Visibility rule differs from FRD'). The case sets the setting Yes;
//   the fixture puts the old value (No) back. Live 28-Dec-2026 (probe): visible + enabled for every group tried.
// Company: QA GST Billing General. Setting: Parent Ledger Required = Yes (put back by the fixture).
// Test data: account groups QA_PLG_Creditor_Sub and QA_PLG_Creditor_Sub2 under Sundry Creditors (created once when missing, reused).
// Destructive: nothing is saved on the ledger form; one setting is changed and put back.
// Written 28-Dec-2026. Live status: Pass (29-12-2026, books6, ajay)
import { test, expect } from '../../lib/fixtures';
import * as pl from '../../lib/parentLedgerSteps';


test("Subgroup changes within Sundry Creditors keep Parent Ledger → Sundry Creditors → QA_PLG_Creditor_Sub → QA_PLG_Creditor_Sub2 → QA_PLG_Creditor_Sub → Parent Ledger stays visible and enabled each time",
  { tag: ['@TC_PLG_020', '@p2', '@masters', '@ledger', '@parent-ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_PLG_020', createsData: false });
  try {
    await test.step("1. QA GST Billing General; Parent Ledger Required = Yes; Master > Ledger (Alt+L) > Create (F2): Create Ledger opens; Party Name 'QA_PLG_Not_Saved' (the form keeps the cursor in an empty Party Name; never saved)", async () => {
      await pl.enterCompany(app);
      await pl.parentLedgerOn(app);
      await pl.ensureSheetData(app, { creditorSub: true, creditorSub2: true });
      await pl.openCreate(app);
    });

    await test.step('2. Account Group: select Sundry Creditors', async () => {
      await pl.pickGroup(app, 'Sundry Cr', 'Sundry Creditors');
    });

    await test.step('3. Parent Ledger is visible and enabled', async () => {
      await pl.expectShownEnabled(app, 'Sundry Creditors');
    });

    await test.step('4. Account Group: select QA_PLG_Creditor_Sub (subgroup of Sundry Creditors)', async () => {
      await pl.pickGroup(app, 'QA_PLG_Cre', 'QA_PLG_Creditor_Sub');
    });

    await test.step('5. Parent Ledger is visible and enabled', async () => {
      await pl.expectShownEnabled(app, 'QA_PLG_Creditor_Sub');
    });

    await test.step('6. Account Group: select QA_PLG_Creditor_Sub2 (another subgroup of Sundry Creditors)', async () => {
      await pl.pickGroup(app, 'QA_PLG_Cre', 'QA_PLG_Creditor_Sub2');
    });

    await test.step('7. Parent Ledger is visible and enabled', async () => {
      await pl.expectShownEnabled(app, 'QA_PLG_Creditor_Sub2');
    });

    await test.step('8. Account Group: select QA_PLG_Creditor_Sub again', async () => {
      await pl.pickGroup(app, 'QA_PLG_Cre', 'QA_PLG_Creditor_Sub');
    });

    await test.step('9. Parent Ledger is visible and enabled', async () => {
      await pl.expectShownEnabled(app, 'QA_PLG_Creditor_Sub again');
    });

    await test.step('10. Esc out without saving (close prompt: Yes)', async () => {
      await pl.leave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pl.leave(app);
    });
  }
});
