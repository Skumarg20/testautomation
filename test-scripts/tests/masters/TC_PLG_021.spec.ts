// TC_PLG_021: Previously selected Parent Ledger is not kept for an ineligible group   (P2)
// Source: D:\parentledger28_12.xlsx, Sheet1, row 26 (TC_21): steps "1. Select Debtor group. 2. Choose a Parent Ledger. 3. Change group to Assets."; expected "Parent Ledger should not remain selected or be saved for an ineligible group."; manual status Pass.
// Rule in the code (code-kb, createledger.component.ts:334 / .html:672-685): the Parent Ledger box (#ddlParentLedger) is
//   drawn when Control Room 4596 'Parent Ledger Required' = Yes; the code has no account-group check
//   (ParentLedger_Functional_Specification.md 'Visibility rule differs from FRD'). The case sets the setting Yes;
//   the fixture puts the old value (No) back. Live 28-Dec-2026 (probe): visible + enabled for every group tried.
// The sheet's top group 'Assets' cannot be picked: the Account Group list of Create Ledger has no group named 'Assets'
//   (live 28-Dec-2026, all 43 groups listed; primary groups are not offered). Its real subgroup 'Current Assets' is used instead.
// Stored parent: read from the app's own JSON answer when the saved ledger is opened (field parentledgerlinkid),
//   because the reopened form lists only parents of the ledger's own group and would not show a debtor parent.
// Company: QA GST Billing General. Setting: Parent Ledger Required = Yes (put back by the fixture).
// Test data: ledger QA_PLG_Parent_Debtor (Sundry Debtors, created once when missing); a fresh ledger QA_PLG_T21_<ddHHmmss> (Current Assets) is saved and deleted at the end.
// Destructive: saves one fresh ledger and deletes it in the clean-up; one setting is changed and put back.
// Written 28-Dec-2026. Live status: Pass (28-12-2026, books6, ajay)
import { test, expect } from '../../lib/fixtures';
import * as pl from '../../lib/parentLedgerSteps';
import * as os from '../../lib/outstandingSteps';


test("Parent chosen under Sundry Debtors is dropped on a change to Current Assets → Sundry Debtors, Parent QA_PLG_Parent_Debtor → Current Assets → parent not selected → Save → reopen: no parent stored",
  { tag: ['@TC_PLG_021', '@p2', '@masters', '@ledger', '@parent-ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_PLG_021', createsData: true });
  const name = os.freshName('QA_PLG_T21');
  try {
    await test.step('1. QA GST Billing General; Parent Ledger Required = Yes; Master > Ledger (Alt+L) > Create (F2): Create Ledger opens; Party Name the fresh name', async () => {
      await pl.enterCompany(app);
      await pl.parentLedgerOn(app);
      await pl.ensureSheetData(app, { parentDebtor: true });
      await pl.openCreate(app, name);
    });

    await test.step('2. (Party Name fresh QA_PLG_T21_<ddHHmmss>) Account Group Sundry Debtors; Parent Ledger QA_PLG_Parent_Debtor', async () => {
      await pl.pickGroup(app, 'Sundry Deb', 'Sundry Debtors');
      await pl.chooseParent(app, pl.PARENT_DEBTOR);
    });

    await test.step("3. Change Account Group to Current Assets (the sheet's 'Assets'): the parent no longer stays selected", async () => {
      await pl.pickGroup(app, 'Current A', 'Current Assets');
      const s = await pl.parentState(app);
      await app.note(`After the change: Parent Ledger ${s.shown ? `visible, holds '${s.value}'` : 'hidden'}`);
      expect.soft(s.shown ? s.value : '', 'the parent chosen under Sundry Debtors does not stay selected').not.toBe(pl.PARENT_DEBTOR);
    });

    await test.step('4. Save (F10): Record Saved Successfully; the ledger is in Ledger Master', async () => {
      await pl.fillMandatory(app);
      const said = await pl.save(app);
      expect(said, 'the Current Assets ledger saves').toMatch(/Record Saved Successfully/i);
      await pl.leave(app);
      expect(await pl.ledgerListed(app, name), `${name} is listed in Ledger Master`).toBe(true);
    });

    await test.step('5. Reopen the ledger (Edit): no Parent Ledger is stored (parentledgerlinkid 0 / empty) and none is shown', async () => {
      const m = await pl.openModify(app, name);
      expect(m.parentLinkId, 'the app loaded the saved ledger (its parentledgerlinkid was read)').not.toBeNull();
      const st = await pl.parentState(app);
      await app.note(`Reopened: Parent Ledger ${st.shown ? `shows '${st.value}'` : 'hidden'}; stored parentledgerlinkid ${m.parentLinkId}`);
      await app.screenshot('TC_PLG_021_reopened');
      expect(st.shown ? st.value : '', 'no Parent Ledger shown on the reopened ledger').toBe('');
      expect(['0', 'null', ''], `no Parent Ledger stored for the Current Assets ledger (parentledgerlinkid = ${m.parentLinkId})`).toContain(String(m.parentLinkId));
      await pl.leave(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pl.leave(app);
      await pl.deleteLedger(app, name);
      await pl.leave(app);
    });
  }
});
