// TC_PLG_005: Parent Ledger selection under Debtor   (P2)
// Source: D:\parentledger28_12.xlsx, Sheet1, row 6 (TC_05): steps "1. Select Debtor group. 2. Open Parent Ledger dropdown."; expected "Relevant parent ledger selection should be available."; manual status Pass.
// Rule in the code (code-kb, createledger.component.ts:334 / .html:672-685): the Parent Ledger box (#ddlParentLedger) is
//   drawn when Control Room 4596 'Parent Ledger Required' = Yes; the code has no account-group check
//   (ParentLedger_Functional_Specification.md 'Visibility rule differs from FRD'). The case sets the setting Yes;
//   the fixture puts the old value (No) back. Live 28-Dec-2026 (probe): visible + enabled for every group tried.
// 'Relevant' = a ledger of the same group (code: getParentLedger(fixedID) lists the ledgers of the chosen group).
// Company: QA GST Billing General. Setting: Parent Ledger Required = Yes (put back by the fixture).
// Test data: ledgers QA_PLG_Parent_Debtor (Sundry Debtors) and QA_PLG_Parent_Creditor (Sundry Creditors), created once when missing, reused.
// Destructive: nothing is saved on the ledger form; one setting is changed and put back.
// Written 28-Dec-2026. Live status: Pass (29-12-2026, books6, ajay)
import { test, expect } from '../../lib/fixtures';
import * as pl from '../../lib/parentLedgerSteps';


test("Parent Ledger list under Sundry Debtors → Create Ledger → Sundry Debtors → open Parent Ledger → the debtor ledger QA_PLG_Parent_Debtor is offered (the creditor QA_PLG_Parent_Creditor is not) and can be selected",
  { tag: ['@TC_PLG_005', '@p2', '@masters', '@ledger', '@parent-ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_PLG_005', createsData: false });
  try {
    await test.step("1. QA GST Billing General; Parent Ledger Required = Yes; Master > Ledger (Alt+L) > Create (F2): Create Ledger opens; Party Name 'QA_PLG_Not_Saved' (the form keeps the cursor in an empty Party Name; never saved)", async () => {
      await pl.enterCompany(app);
      await pl.parentLedgerOn(app);
      await pl.ensureSheetData(app, { parentDebtor: true, parentCreditor: true });
      await pl.openCreate(app);
    });

    await test.step('2. Account Group: select Sundry Debtors', async () => {
      await pl.pickGroup(app, 'Sundry Deb', 'Sundry Debtors');
    });

    await test.step('3. Open the Parent Ledger list: typing QA_PLG_Parent offers the debtor ledger QA_PLG_Parent_Debtor; typing the full name QA_PLG_Parent_Creditor does not offer the creditor ledger', async () => {
      const offered = await pl.parentOptions(app, 'QA_PLG_Parent');
      expect(offered, 'Sundry Debtors: the debtor ledger QA_PLG_Parent_Debtor can be selected as Parent Ledger').toContain(pl.PARENT_DEBTOR);
      // the list puts matching names first (live 28-Dec-2026), so the full name would be at the top if it were offered
      const forOther = await pl.parentOptions(app, pl.PARENT_CREDITOR);
      expect(forOther, 'Sundry Debtors: the creditor ledger QA_PLG_Parent_Creditor is not offered (not relevant)').not.toContain(pl.PARENT_CREDITOR);
    });

    await test.step('4. Select QA_PLG_Parent_Debtor as Parent Ledger: the box holds it', async () => {
      await pl.chooseParent(app, pl.PARENT_DEBTOR);
    });

    await test.step('5. Esc out without saving (close prompt: Yes)', async () => {
      await pl.leave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pl.leave(app);
    });
  }
});
