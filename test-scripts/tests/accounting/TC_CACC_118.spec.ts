// TC_CACC_118: Multi Narration (F8) on stores a separate narration per line   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose selectors it reuses
// (Journal list -> F2, F8, label 'Narration - Multi Off', #txt-ledgerLinkID-<n>, #txt-drAmount-<n> / #txt-crAmount-<n>, #remark).
// Company: QA Billing General (the sheet's and the YAML's company).
// Test data the script makes itself: TWO NEW expense ledgers per run (QA_Exp_CACC_118_<time> for QA_Exp_Txn and
// QA_Bank_Chg_CACC_118_<time> for QA_Exp_BankCharges, group Indirect Expenses); Cr side is the company's 'Cash Account'.
// QUESTION: the 'Multi On' label text and where line narrations show in the Ledger report are not documented (sheet:
// UNVERIFIED); the label is checked as /Multi On/ and the ledger report through the Ledger list (Alt+L) -> Enter.
// Destructive: creates two ledgers and a journal of 150; the journal is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const CASH = 'Cash Account';

async function newLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped, { note: `Account Group ${groupLabel}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: groupLabel });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
}

async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

async function journalLine(app: App, row: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { note: `Cr/Dr of line ${row + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { note: side });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, ledger);
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${row + 1}` });
    await app.sleep(1);
  }
  await digits(app, `#txt-${col}-${row}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${side} ${amount}` });
  await app.sleep(2);
}

/** Put the cursor on line `row` (its Account cell) so the Narration box shows that line's narration. */
async function onRow(app: App, row: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="ledgerLinkID"])[1]`, { note: `Line ${row + 1}` });
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  await app.sleep(1);
}

const rowX = (ledger: string) => `(//div[@role="row"][.//div[@col-id][normalize-space(.)="${ledger}"]])[1]`;

async function openJournal(app: App, ledger: string): Promise<void> {
  await os.home(app);
  await app.openScreen('journal');
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  await app.click(`xpath=${rowX(ledger)}//div[@col-id][normalize-space(.)="${ledger}"]`, { note: `Journal of ${ledger}` });
  await app.press('Enter', { note: 'Open the journal' });
  await app.sleep(4);
}

test('Multi Narration (F8) on stores a separate narration per line',
  { tag: ['@TC_CACC_118', '@p3', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_118', createsData: true });
  const exp = os.freshName('QA_Exp_CACC_118');
  const chg = os.freshName('QA_Bank_Chg_CACC_118');
  const lines: [string, 'Dr' | 'Cr', number, string][] = [[exp, 'Dr', 100, 'line 1 QA'], [chg, 'Dr', 50, 'line 2 QA'], [CASH, 'Cr', 150, 'line 3 QA']];

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
    await newLedger(app, exp, 'Indirect Exp', 'Indirect Expenses');
    await newLedger(app, chg, 'Indirect Exp', 'Indirect Expenses');
  });

  await test.step('2. Open Accounting Trans. > Journal and press F2 (Create)', async () => {
    await app.openScreen('journal', { note: 'Accounting Trans. > Journal' });
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.waitText('Journal Voucher');
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  });

  await test.step("3. Read the Narration box label: it reads 'Narration - Multi Off'", async () => {
    await app.assertText('Narration - Multi Off');
  });

  await test.step("4. Press F8 (button 'F8 Multi Narration') and read the label again", async () => {
    await app.press('F8', { note: 'F8 Multi Narration' });
    await app.sleep(1.5);
    await app.screenshot('TC_CACC_118_f8');
    expect(await os.seen(app, 'Narration - Multi Off'), "F8 changes the label from 'Narration - Multi Off'").toBe(false);
    expect(await os.seen(app, 'Multi On'), 'F8 toggles the label to Multi On').toBe(true);
  });

  for (let i = 0; i < lines.length; i++) {
    const [ledger, side, amount, text] = lines[i];
    const shown = i === 2 ? 'Cash' : ledger;
    await test.step(`${i + 5}. Row ${i + 1}: ${side} ${shown}, ${side === 'Dr' ? 'Debit' : 'Credit'} ${amount}; type the line narration '${text}'`, async () => {
      await journalLine(app, i, side, ledger, amount);
      await onRow(app, i);
      await app.fill('#remark', text, { note: `Narration of line ${i + 1}` });
    });
  }

  await test.step('8. Press F10 / End to save', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End: save' });
    for (let t = 0; t < 16 && !(await toasts()); t++) await app.sleep(0.5);
    const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ');
    expect(said, 'the journal saves').toMatch(/Saved Successfully/i);
    await os.home(app);
  });

  await test.step('9. Reopen the journal from the Journal list and move to each row; read the narration shown for it', async () => {
    await openJournal(app, exp);
    for (let i = 0; i < lines.length; i++) {
      await onRow(app, i);
      const got = await app.page.locator('#remark').first().inputValue();
      await app.note(`Line ${i + 1} narration: ${got}`);
      expect(got.trim(), `row ${i + 1} shows its own narration, not one shared text`).toBe(lines[i][3]);
    }
    await os.home(app);
  });

  await test.step(`10. Open Report > Ledger for ${exp} and read the narration of this journal`, async () => {
    await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
    await app.waitText('Ledger Master');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', exp, { note: `Search ${exp}` });
    await app.sleep(3);
    await app.click(`xpath=(//div[@col-id="LedgerName"][normalize-space()="${exp}"])[1]`, { note: exp });
    await app.press('Enter', { note: 'Ledger report of the ledger' });   // TODO live: Enter opens the ledger report
    await app.sleep(5);
    await app.screenshot('TC_CACC_118_ledger');
    expect(await os.seen(app, 'line 1 QA'), "the ledger report shows the narration of this ledger's own line").toBe(true);
    expect(await os.seen(app, 'line 2 QA'), "another line's narration is not shown for this ledger").toBe(false);
  });

  await test.step('(clean-up) Delete the test journal', async () => {
    await openJournal(app, exp);
    await app.press('Delete', { note: 'Del Delete' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
    await app.waitText('deleted successfully');
  });

  await os.home(app);
});
