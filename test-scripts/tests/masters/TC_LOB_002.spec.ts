// TC_LOB_002: Save ledger with valid Bill-by-Bill details   (P1)
// Source: D:\Ledger opening MBC-18465.xlsx, Sheet1, row TC_002 (manual status Pass). Jira MBC-18465 (Done).
// The bill-wise window "Opening Balance" (add.opening.balance.ledger.component.ts) is opened the normal way: Enter on the
// opening box, Enter on Dr/Cr (live FE_OS_070). One bill LOB-002 for the whole opening (1000 Dr), window Save, ledger F10.
// Data: one new party ledger QA_LOB_002_<ddHHmmss> per run with one opening bill; it IS saved and stays (fresh name every
// run). Destructive: none (QA GST Billing General only).
// Written 28-Dec-2026. Live status: Pass 28-Dec-2026 (artifacts/sheets_2026-12-28/ledger_opening/STATUS.md).
import { test, expect } from '../../lib/fixtures';
import * as lo from '../../lib/ledgerOpeningSteps';

test('Ledger with valid Bill-by-Bill opening details saves → Create Party, Bill By Bill, Opening Balance 1000 Dr → bill-wise window: Bill No LOB-002, Bill Value 1000 → window Save → F10 → Record Saved Successfully → listed; reopened: Bill By Bill, 1000 Dr; Outstanding Receivable: bill LOB-002 1000',
  { tag: ['@TC_LOB_002', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_LOB_002', createsData: true });
  const name = lo.ledgerName('002');
  const bill = `LOB-002-${name.slice(-4)}`;
  let o: lo.SaveOutcome | undefined;
  try {
    await test.step(`1. Open QA GST Billing General, Ledger Master (Alt+L), Create (F2); Party Name ${name}, Sundry Debtors, Station Others, Mobile No.`, async () => {
      await app.useCompany(lo.COMPANY);
      await lo.openCreateLedger(app);
      await lo.fillParty(app, name);
    });

    await test.step('2. Select Balancing Method = Bill By Bill and enter Opening Balance 1000 Dr', async () => {
      await lo.setBalancing(app, 'Bill By Bill');
      await lo.setOpening(app, 1000, 'Dr');
    });

    await test.step(`3. Provide valid Bill-by-Bill details: Enter to the bill-wise window, row 1 Bill No ${bill}, Bill Value 1000; Save the window`, async () => {
      await lo.openObWindow(app);
      await lo.obCell(app, 0, 'BillNo', bill);
      await lo.obCell(app, 0, 'BillValue', 1000);
      if (app.failed) return;
      const rows = await lo.obRows(app);
      await app.note(`Bill-wise rows before the window Save: ${JSON.stringify(rows)}; footer ${JSON.stringify(await lo.obFooter(app))}`);
      expect(rows.map((r) => `${r.billNo} ${r.billValue}`), 'one bill for the whole opening').toEqual([`${bill} 1,000.00`]);
      const notes = lo.watchNotes(app);
      await lo.obSave(app);
      if (app.failed) return;
      await app.note(`After the window Save: ${JSON.stringify(await notes())}`);
      expect(await lo.obWindowOpen(app), 'the bill-wise window accepts the details and closes').toBe(false);
    });

    await test.step('4. Save the ledger (F10)', async () => {
      o = await lo.saveAndRead(app, 'TC_LOB_002_after_save');
    });

    await test.step('5. Expected: the ledger is saved successfully (listed, and reopened with its opening and bill)', async () => {
      if (app.failed || !o) return;
      expect(o.obWindow, 'no bill-wise window asked for again').toBe(false);
      expect(o.saved, "'Record Saved Successfully' after F10").toBe(true);
      await lo.leaveForm(app);
      const s = await lo.readSaved(app, name);
      expect(s.method, 'saved Balancing Method').toBe('Bill By Bill');
      expect(s.opening, 'saved Opening Balance').toBe(1000);
      expect(s.drcr, 'saved Dr/Cr').toBe('Dr');
      // the saved bill-wise opening: Outstanding Receivable lists bill LOB-002-xxxx with 1000 outstanding
      const os = await lo.savedBills(app, name);
      expect(os.rows.map((r) => `${r.BillNo} ${r.Outstanding}`), 'Outstanding Receivable lists the opening bill').toEqual([`${bill} 1000`]);
    });
  } finally {
    await app.cleanup(async () => {
      await lo.leaveForm(app);
    });
  }
});
