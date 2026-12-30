// TC_PLG_022: Save ledger without Parent Ledger for other groups   (P2)
// Source: D:\parentledger28_12.xlsx, Sheet1, row 27 (TC_22): steps "1. Select Assets/Expenses group. 2. Create ledger without Parent Ledger. 3. Save."; expected "Ledger should save successfully without requiring Parent Ledger."; manual status Pass.
// Rule in the code (code-kb, createledger.component.ts:334 / .html:672-685): the Parent Ledger box (#ddlParentLedger) is
//   drawn when Control Room 4596 'Parent Ledger Required' = Yes; the code has no account-group check
//   (ParentLedger_Functional_Specification.md 'Visibility rule differs from FRD'). The case sets the setting Yes;
//   the fixture puts the old value (No) back. Live 28-Dec-2026 (probe): visible + enabled for every group tried.
// The sheet's top group 'Expenses' cannot be picked: the Account Group list of Create Ledger has no group named 'Expenses'
//   (live 28-Dec-2026, all 43 groups listed; primary groups are not offered). Its real subgroup 'Indirect Expenses' is used instead.
// Company: QA GST Billing General. Setting: Parent Ledger Required = Yes (put back by the fixture).
// Test data: a fresh ledger QA_PLG_T22_<ddHHmmss> (Indirect Expenses) is saved and deleted at the end.
// Destructive: saves one fresh ledger and deletes it in the clean-up; one setting is changed and put back.
// Written 28-Dec-2026. Live status: Pass (29-12-2026, books6, ajay)
import { test, expect } from '../../lib/fixtures';
import * as pl from '../../lib/parentLedgerSteps';
import * as os from '../../lib/outstandingSteps';


test("Ledger of Indirect Expenses saves without a Parent Ledger → Create Ledger → Indirect Expenses, Parent empty → F10 → Record Saved Successfully → listed in Ledger Master",
  { tag: ['@TC_PLG_022', '@p2', '@masters', '@ledger', '@parent-ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_PLG_022', createsData: true });
  const name = os.freshName('QA_PLG_T22');
  try {
    await test.step('1. QA GST Billing General; Parent Ledger Required = Yes; Master > Ledger (Alt+L) > Create (F2): Create Ledger opens; Party Name the fresh name', async () => {
      await pl.enterCompany(app);
      await pl.parentLedgerOn(app);
      await pl.openCreate(app, name);
    });

    await test.step("2. (Party Name fresh QA_PLG_T22_<ddHHmmss>) Account Group Indirect Expenses (the sheet's 'Expenses'); Parent Ledger left empty", async () => {
      await pl.pickGroup(app, 'Indirect Exp', 'Indirect Expenses');
      const s = await pl.parentState(app);
      await app.note(`Parent Ledger before the save: ${s.shown ? `visible, '${s.value}'` : 'hidden'}`);
      expect(s.value, 'no Parent Ledger is chosen').toBe('');
    });

    await test.step('3. Save (F10): Record Saved Successfully, no message asking for a Parent Ledger', async () => {
      await pl.fillMandatory(app);
      const said = await pl.save(app);
      expect(said, 'the ledger saves without a Parent Ledger').toMatch(/Record Saved Successfully/i);
      expect(said, 'no message asks for a Parent Ledger').not.toMatch(/parent/i);
      await pl.leave(app);
    });

    await test.step('4. Ledger Master lists the new ledger', async () => {
      expect(await pl.ledgerListed(app, name), `${name} is listed in Ledger Master`).toBe(true);
      await app.screenshot('TC_PLG_022_listed');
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
