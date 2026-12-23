// TC_CACC_117: Narration is stored up to 600 characters; longer text is cut to 600   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose selectors it reuses
// (Journal list -> F2, #txt-ledgerLinkID-<n>, #txt-drAmount-0 / #txt-crAmount-1, narration #remark); the Cr/Dr cell and
// the date box are as lib/outstandingReportSteps.journalCrTo.
// Company: QA Billing General (the sheet's and the YAML's company).
// Test data the script makes itself: a NEW expense ledger per run (QA_Exp_CACC_117_<time>, Indirect Expenses) in place
// of the shared QA_Exp_Txn; Cr side is the company's own 'Cash Account' ledger (the sheet's 'Cash').
// The 650-character text is 'A' x 650 (journal of 10), the 600-character text 'B' x 600 (journal of 12).
// Destructive: creates a ledger and two journals; both journals are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const CASH = 'Cash Account';
const LONG = 'A'.repeat(650);
const EXACT = 'B'.repeat(600);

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

/** Journal line `row`: Cr/Dr, account, amount (as journalCrTo). */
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

async function newJournal(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('journal', { note: 'Accounting Trans. > Journal' });
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.waitText('Journal Voucher');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list to set Dr / Cr first' });
}

async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: save' });
  for (let t = 0; t < 16 && !(await toasts()); t++) await app.sleep(0.5);
  await app.sleep(1);
  return `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
}

const rowX = (ledger: string, amount: number) =>
  `(//div[@role="row"][.//div[@col-id][normalize-space(.)="${ledger}"]][.//div[@col-id][contains(normalize-space(.),"${amount.toFixed(2)}")]])[1]`;

/** Journal list -> the journal of `ledger` / `amount` -> Enter: the voucher is open. */
async function openJournal(app: App, ledger: string, amount: number): Promise<void> {
  await os.home(app);
  await app.openScreen('journal');
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  await app.click(`xpath=${rowX(ledger, amount)}//div[@col-id][normalize-space(.)="${ledger}"]`, { note: `Journal of ${ledger} ${amount}` });
  await app.press('Enter', { note: 'Open the journal (Enter on the row)' });
  await app.sleep(4);
}

async function deleteJournal(app: App, ledger: string, amount: number): Promise<void> {
  await openJournal(app, ledger, amount);
  await app.press('Delete', { note: 'Del Delete' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
  await app.waitText('deleted successfully');
  await os.home(app);
}

/** Steps 2-7 for one narration: journal Dr ledger / Cr Cash of `amount`, save, reopen; returns the stored narration. */
async function journalWith(app: App, ledger: string, amount: number, text: string): Promise<string> {
  await newJournal(app);
  await journalLine(app, 0, 'Dr', ledger, amount);
  await journalLine(app, 1, 'Cr', CASH, amount);
  await app.fill('#remark', text, { note: `Narration of ${text.length} characters` });
  const said = await f10(app);
  expect(said, `the ${text.length}-character journal saves without an error`).toMatch(/Saved Successfully/i);
  await openJournal(app, ledger, amount);
  const stored = await app.page.locator('#remark').first().inputValue();
  await app.note(`Stored narration: ${stored.length} characters`);
  await os.home(app);
  return stored;
}

test('Narration is stored up to 600 characters; longer text is cut to 600',
  { tag: ['@TC_CACC_117', '@p3', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_117', createsData: true });
  const ledger = os.freshName('QA_Exp_CACC_117');
  let stored = '';

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
    await newLedger(app, ledger, 'Indirect Exp', 'Indirect Expenses');
  });

  await test.step(`2-7. Journal F2; Row 1 Dr ${ledger} Debit 10; Row 2 Cr Cash Credit 10; paste the 650-character text into Narration; F10 / End; open the journal again from the Journal list and count the narration's characters`, async () => {
    stored = await journalWith(app, ledger, 10, LONG);
    expect(stored.length, 'after reopening the narration has exactly 600 characters').toBe(600);
    expect(stored, 'the first 600 characters are kept (the last 50 are cut)').toBe(LONG.slice(0, 600));
  });

  await test.step('8. Repeat steps 2-7 with the 600-character text', async () => {
    stored = await journalWith(app, ledger, 12, EXACT);
    expect(stored, 'the 600-character journal keeps all 600 characters unchanged').toBe(EXACT);
  });

  await test.step('(clean-up) Delete the two test journals', async () => {
    await deleteJournal(app, ledger, 10);
    await deleteJournal(app, ledger, 12);
  });

  await os.home(app);
});
