// TC_LOB_006: Enter partial Bill-by-Bill details   (P1)
// Source: D:\Ledger opening MBC-18465.xlsx, Sheet1, row TC_006 (manual status pass). Jira MBC-18465 (Done).
// Code: add.opening.balance.ledger.component.ts saveOpeningBalance - with Bill By Bill and an unallocated balance > 0
// it warns AlertMsg.InValidOpeningBal and returns (the window stays open).
// Incomplete details here: one bill of 400 (Bill Value and Balance Amount) for an opening of 1000 (600 not given bill-wise).
// Live run 1 (Balance Amount left at 1,000 by the app): warning 'You Can Not Add Balance Value More The Bill Value', window stayed open.
// Data: one new party ledger QA_LOB_006_<ddHHmmss> per run. It is NOT expected to be saved; the list check proves it.
// Destructive: none (QA GST Billing General only).
// Written 28-Dec-2026. Live status: Pass 28-Dec-2026 (warning 'Bill Balances Should Be Equal To Opening Balance') (artifacts/sheets_2026-12-28/ledger_opening/STATUS.md).
import { test, expect } from '../../lib/fixtures';
import * as lo from '../../lib/ledgerOpeningSteps';

test('Incomplete Bill-by-Bill details are refused → Create Party, Bill By Bill, Opening Balance 1000 Dr → bill-wise window: one bill LOB-006 of 400 only → window Save → validation message, the window stays open → leave → not in Ledger Master',
  { tag: ['@TC_LOB_006', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_LOB_006', createsData: true });
  const name = lo.ledgerName('006');
  const bill = `LOB-006-${name.slice(-4)}`;
  let refused = false;
  try {
    await test.step(`1. Open QA GST Billing General, Ledger Master (Alt+L), Create (F2); Party Name ${name}, Sundry Debtors, Station Others, Mobile No.`, async () => {
      await app.useCompany(lo.COMPANY);
      await lo.openCreateLedger(app);
      await lo.fillParty(app, name);
    });

    await test.step('2. Select Bill By Bill and enter Opening Balance 1000 Dr', async () => {
      await lo.setBalancing(app, 'Bill By Bill');
      await lo.setOpening(app, 1000, 'Dr');
    });

    await test.step(`3. Provide incomplete Bill-by-Bill details: bill-wise window, row 1 Bill No ${bill}, Bill Value 400 (600 left without a bill)`, async () => {
      await lo.openObWindow(app);
      await lo.obCell(app, 0, 'BillNo', bill);
      await lo.obCell(app, 0, 'BillValue', 400);
      // live 28-Dec-2026 run 1: the app left this bill's Balance Amount at the whole 1,000 (more than its Bill Value 400);
      // the bill's own Balance Amount is typed as 400 too, so only the 600 without a bill is missing
      await lo.obCell(app, 0, 'BalanceAmount', 400);
      if (app.failed) return;
      await app.note(`Bill-wise rows: ${JSON.stringify(await lo.obRows(app))}; footer ${JSON.stringify(await lo.obFooter(app))}`);
    });

    await test.step('4. Save (window Save / F10)', async () => {
      if (app.failed) return;
      const notes = lo.watchNotes(app);
      await lo.obSave(app);
      await app.sleep(1);
      const msgs = (await notes()).filter((n) => !/internet connection is very slow/i.test(n.text));
      const alert = await lo.alertWindowsText(app);
      const open = await lo.obWindowOpen(app);
      await app.screenshot('TC_LOB_006_after_window_save');
      await app.note(`After the window Save: messages=${JSON.stringify(msgs)}; alert='${alert}'; window still open=${open}`);
      const text = [...msgs.filter((n) => n.kind !== 'success').map((n) => n.text), alert].filter(Boolean).join(' | ');
      expect(text, 'a validation message for the incomplete bill-wise details is displayed').not.toBe('');
      expect(open, 'the incomplete details are not accepted: the bill-wise window stays open').toBe(true);
      refused = true;
    });
  } finally {
    await app.cleanup(async () => {
      await lo.leaveForm(app);
      if (refused) expect(await lo.ledgerRows(app, name), `${name} is not in Ledger Master (not saved)`).toBe(0);
    });
  }
});
