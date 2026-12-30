// TC_LOB_009: Change balancing method from Bill-by-Bill   (P1)
// Source: D:\Ledger opening MBC-18465.xlsx, Sheet1, row TC_009 (manual status Pass). Jira MBC-18465 (Done).
// Rule asserted: after the switch the On Account rule applies - an On Account ledger saves its opening without any
// bill-wise rows (saveLedger checks bill rows only for Balancing Method 1/2), so the ledger saves as On Account, 1500 Dr.
// Data: one new party ledger QA_LOB_009_<ddHHmmss> per run; it IS saved and stays (fresh name every run).
// Destructive: none (QA GST Billing General only).
// Written 28-Dec-2026. Live status: Pass 29-Dec-2026 (artifacts/sheets_2026-12-28/ledger_opening/STATUS.md).
import { test, expect } from '../../lib/fixtures';
import * as lo from '../../lib/ledgerOpeningSteps';

test('Switching from Bill By Bill to On Account applies the On Account rule → Create Party, Bill By Bill, Opening Balance 1500 Dr, bill LOB-009 1500 saved in the window → change to On Account → F10 → Record Saved Successfully → reopened: On Account, 1500 Dr',
  { tag: ['@TC_LOB_009', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_LOB_009', createsData: true });
  const name = lo.ledgerName('009');
  const bill = `LOB-009-${name.slice(-4)}`;
  let o: lo.SaveOutcome | undefined;
  try {
    await test.step(`1. Open QA GST Billing General, Ledger Master (Alt+L), Create (F2); Party Name ${name}, Sundry Debtors, Station Others, Mobile No.`, async () => {
      await app.useCompany(lo.COMPANY);
      await lo.openCreateLedger(app);
      await lo.fillParty(app, name);
    });

    await test.step('2. Select Bill By Bill and enter Opening Balance 1500 Dr', async () => {
      await lo.setBalancing(app, 'Bill By Bill');
      await lo.setOpening(app, 1500, 'Dr');
    });

    await test.step(`3. Enter the details: bill-wise window, row 1 Bill No ${bill}, Bill Value 1500; Save the window`, async () => {
      await lo.openObWindow(app);
      await lo.obCell(app, 0, 'BillNo', bill);
      await lo.obCell(app, 0, 'BillValue', 1500);
      await lo.obSave(app);
      if (app.failed) return;
      expect(await lo.obWindowOpen(app), 'the bill-wise window accepts the details and closes').toBe(false);
    });

    await test.step('4. Change the Balancing Method to On Account', async () => {
      const notes = lo.watchNotes(app);
      await lo.setBalancing(app, 'On Account');
      await app.sleep(1.5);
      if (app.failed) return;
      await app.note(`After the change: messages=${JSON.stringify(await notes())}; windows='${await lo.alertWindowsText(app)}'; opening ${await app.page.locator('#txtOpeningBalance').inputValue()}`);
      await lo.okAlert(app);
      expect(lo.num(await app.page.locator('#txtOpeningBalance').inputValue()), 'the opening 1500 stays').toBe(1500);
    });

    await test.step('5. Save (F10)', async () => {
      o = await lo.saveAndRead(app, 'TC_LOB_009_after_save');
    });

    await test.step('6. Expected: the rules of the new method apply - On Account saves without bill-wise details', async () => {
      if (app.failed || !o) return;
      expect(o.obWindow, 'no bill-wise window is asked for with On Account').toBe(false);
      expect(o.saved, "'Record Saved Successfully' after F10").toBe(true);
      await lo.leaveForm(app);
      const s = await lo.readSaved(app, name);
      expect(s.method, 'saved Balancing Method').toBe('On Account');
      expect(s.opening, 'saved Opening Balance').toBe(1500);
      expect(s.drcr, 'saved Dr/Cr').toBe('Dr');
    });
  } finally {
    await app.cleanup(async () => {
      await lo.leaveForm(app);
    });
  }
});
