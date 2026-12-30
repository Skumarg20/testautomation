// TC_VLA_001: Amount column is displayed in all accounting voucher lists   (P2)
// Source: D:\journallist.xlsx, Sheet2, row TC_01 ("Verify Amount column is displayed in all accounting voucher lists";
// manual status Pass).
// Code: every accounting list is VoucherListComponent; its Amount column is field tmp_amount with the header
// '<currency symbol>   ' + translation 'ReceiptvoucherList.Amount' (voucher.list.component.ts columnDefs).
// Lists checked (Accounting Trans.): Receipt, Payment, Debit Note, Credit Note, Contra, Journal. Each list must show the
// tmp_amount column captioned 'Amount'. A list that shows its empty page ('No ... Created Yet', no grid) gets one
// journal made by the script (Dr QA_Exp_VLA001_<time> 100 / Cr Cash Account 100), deleted at the end.
// Lists are opened from the side menu as a user does. Live 28-Dec-2026: when a list is loaded by its URL (page load or
// reload) every list captions its columns 'Tmp_ledgername', 'Tmp_instype', 'Tmp_insno' and the amount '₹ undefined';
// opened from the menu the receipt/payment/debit/credit lists showed '₹ Amount'.
// Company: QA GST Billing General. Destructive: at most one ledger (kept) and one journal (deleted at the end).
// Written 28-Dec-2026 by the journal-list sheet agent. Live status: see artifacts/sheets_2026-12-28/journal_list/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as vl from '../../lib/voucherListSteps';

const KINDS: vl.Kind[] = ['receipt', 'payment', 'debit_note', 'credit_note', 'contra', 'journal'];

test('Amount column in every accounting voucher list → open Receipt, Payment, Debit Note, Credit Note, Contra and Journal lists → each grid has the Amount column (tmp_amount) captioned "Amount"',
  { tag: ['@TC_VLA_001', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_VLA_001', createsData: true });
  const exp = os.freshName('QA_Exp_VLA001');
  let made = false;
  const seen: Record<string, string> = {};
  try {
    await test.step('Precondition: QA GST Billing General', async () => {
      await app.useCompany(vl.COMPANY);
    });
    await test.step('1-2. Navigate to each accounting voucher list and check the available columns', async () => {
      for (const kind of KINDS) {
        await vl.openListViaMenu(app, kind);
        let h = await vl.listHeaders(app);
        if (!Object.keys(h).length && kind === 'journal') {
          await app.note('The Journal list shows its empty page: one journal is made so the grid is drawn');
          await vl.newLedger(app, exp);
          await vl.doubleEntry(app, 'journal', [{ side: 'Dr', ledger: exp, amount: 100 }, { side: 'Cr', ledger: vl.CASH, amount: 100 }]);
          made = true;
          await vl.openListViaMenu(app, kind);
          h = await vl.listHeaders(app);
        }
        await app.screenshot(`TC_VLA_001_${kind}`);
        seen[kind] = h.tmp_amount ?? '(no Amount column)';
      }
      await app.note(`Amount column captions: ${JSON.stringify(seen)}`);
      for (const kind of KINDS) {
        expect.soft(seen[kind], `${vl.LIST_TITLE[kind]}: the Amount column (tmp_amount) is shown and captioned 'Amount'`).toMatch(/\bAmount\b/);
      }
    });
  } finally {
    await app.cleanup(async () => { if (made) await vl.cleanupVouchers(app, 'journal', exp); });
  }
});
