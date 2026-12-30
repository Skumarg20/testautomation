// TC_LOB_003: Save ledger with zero opening balance   (P1)
// Source: D:\Ledger opening MBC-18465.xlsx, Sheet1, row TC_003 (manual status Pass). Jira MBC-18465 (Done).
// Rule: with Bill By Bill and opening 0 there is nothing to split into bills, so the ledger saves without bill-wise
// details (createledger.component.ts saveLedger only stops when the bill rows do not match a changed opening).
// Data: one new party ledger QA_LOB_003_<ddHHmmss> per run (Sundry Debtors, Station Others, test mobile); it IS saved
// and stays (a fresh name every run). Destructive: none (QA GST Billing General only).
// Written 28-Dec-2026. Live status: Pass 28-Dec-2026 (artifacts/sheets_2026-12-28/ledger_opening/STATUS.md).
import { test, expect } from '../../lib/fixtures';
import * as lo from '../../lib/ledgerOpeningSteps';

test('Zero opening with Bill By Bill saves without bill-wise details → Create Party, Balancing Method Bill By Bill, Opening Balance 0.00 → F10 → Record Saved Successfully, no bill-wise window → listed in Ledger Master, reopened: Bill By Bill, opening 0',
  { tag: ['@TC_LOB_003', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_LOB_003', createsData: true });
  const name = lo.ledgerName('003');
  let o: lo.SaveOutcome | undefined;
  try {
    await test.step('1. Open QA GST Billing General, Ledger Master (Alt+L), Create (F2): the Create Party page opens', async () => {
      await app.useCompany(lo.COMPANY);
      await lo.openCreateLedger(app);
    });

    await test.step(`2. Create a party ledger: Party Name ${name}, Sundry Debtors, Station Others, Mobile No.`, async () => {
      await lo.fillParty(app, name);
    });

    await test.step('3. Select Balancing Method = Bill By Bill', async () => {
      await lo.setBalancing(app, 'Bill By Bill');
    });

    await test.step('4. Keep Opening Balance as zero (0.00)', async () => {
      await lo.setOpening(app, 0, 'Dr');
    });

    await test.step('5. Save (F10) without Bill-by-Bill details', async () => {
      o = await lo.saveAndRead(app, 'TC_LOB_003_after_save');
    });

    await test.step('6. Expected: the ledger is saved (bill-wise details are not required for a zero balance)', async () => {
      if (app.failed || !o) return;
      expect(o.obWindow, 'no bill-wise Opening Balance window is asked for with a zero opening').toBe(false);
      expect(o.saved, "'Record Saved Successfully' after F10").toBe(true);
      await lo.leaveForm(app);
      const s = await lo.readSaved(app, name);
      expect(s.method, 'saved Balancing Method').toBe('Bill By Bill');
      expect(s.opening, 'saved Opening Balance').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await lo.leaveForm(app);
    });
  }
});
