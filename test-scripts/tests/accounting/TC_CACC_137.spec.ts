// TC_CACC_137: Voucher date outside the current financial year is refused   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run; it fixed the date
// 31-03-2026 and used QA_Party_Debtor). The date is computed: 31-03 of the year the current financial year starts in.
// Selectors: Journal list -> F2, date box input[id^="txtEntryDate"], Cr/Dr cell, #txt-<dr|cr>Amount-<n> (as journalCrTo).
// Company: QA GST Billing General (the YAML's company; the sheet says QA Billing General). Only the current FY is open.
// Test data the script makes itself: a NEW expense ledger (QA_Exp_CACC_137_<time>, Indirect Expenses) for QA_Exp_Txn, so
// "no voucher exists" is the ledger having no entry at all; Cr side is the company's 'Cash Account' (the sheet's 'Cash').
// QUESTION: the exact date error text is not documented (sheet: UNVERIFIED); it is checked as a message about the date.
// Destructive: creates a ledger; no journal is saved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const CASH = 'Cash Account';
const DATE = 'input[id^="txtEntryDate"]';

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

/** Returns false when the account list of the line does not open (see step 4); the line is then left empty. */
async function journalLine(app: App, row: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<boolean> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { note: `Cr/Dr of line ${row + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { note: side });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  if (!(await app.page.getByText('Ledger Master').filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 20000 }).then(() => true, () => false))) {
    await app.note(`The account list of line ${row + 1} does not open (the date box shows its error mark): the line stays empty`);
    return false;
  }
  await pickLedger(app, ledger);
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${row + 1}` });
    await app.sleep(1);
  }
  await digits(app, `#txt-${col}-${row}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${side} ${amount}` });
  await app.sleep(2);
  return true;
}

/** 31-03 of the previous financial year (Indian FY 1 Apr - 31 Mar). */
function lastDayOfPreviousFy(): string {
  const d = new Date();
  const fyStartYear = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `31-03-${fyStartYear}`;
}

test('Voucher date outside the current financial year is refused',
  { tag: ['@TC_CACC_137', '@p1', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_137', createsData: true });
  const ledger = os.freshName('QA_Exp_CACC_137');
  const oldDate = lastDayOfPreviousFy();
  const toasts = () => watch();
  let watch: () => Promise<string> = async () => '';

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await newLedger(app, ledger, 'Indirect Exp', 'Indirect Expenses');
  });

  await test.step('2. Open Accounting Trans. > Journal > Create', async () => {
    await app.openScreen('journal', { note: 'Accounting Trans. > Journal' });
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.waitText('Journal Voucher');
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  });

  await test.step(`3. Date: type 31-03 of the previous financial year (${oldDate})`, async () => {
    watch = os.watchToasts(app);
    await app.click(DATE, { note: 'Date' });
    await app.press('Control+a', { target: DATE });
    await app.fill(DATE, oldDate, { fixedDate: true, note: `Date ${oldDate}` });
    await app.press('Enter', { target: DATE });
    await app.sleep(2);
    await app.note(`Date box after Enter: ${await app.page.locator(DATE).first().inputValue().catch(() => '')}`);
  });

  await test.step(`4. Row 1: Dr ${ledger} 10; Row 2: Cr Cash 10`, async () => {
    await app.press('Escape', { optional: true, ifText: 'Alert', note: 'Close a date message, if one is open' });
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
    // live 23-Dec-2026: with the old date the date box shows a red (!) and the account list does not open; step 5 still
    // has to show that the voucher is not saved and that the date is refused
    if (await journalLine(app, 0, 'Dr', ledger, 10)) await journalLine(app, 1, 'Cr', CASH, 10);
  });

  await test.step('5. Press F10 / End', async () => {
    await app.press('F10', { note: 'F10 / End: save' });
    await app.sleep(3);
    // pool6 run 24-Dec-2026: the date is refused with a red (!) next to the date box and no toast or window; that mark
    // (the validation-message link "!") shows its text only when clicked (a role=tooltip popover), so it is clicked and read
    let mark = '';
    // books1 run 24-Dec-2026: one click read nothing (the popover may already be open and a click toggles it shut, or it
    // opens on hover); so: read first, then hover, click, click again on each visible (!) of the date, reading each time
    const popText = async () => (await app.page.locator('[role="tooltip"], ngb-popover-window, ngb-tooltip-window, .popover, .tooltip')
      .allTextContents().catch(() => [] as string[])).join(' ').replace(/\s+/g, ' ').trim();
    const bangs = app.page.locator('xpath=//input[starts-with(@id,"txtEntryDate")]/ancestor::*[.//a[normalize-space()="!"]][1]//a[normalize-space()="!"]')
      .filter({ visible: true });
    mark = await popText();
    for (let i = 0; !mark && i < await bangs.count(); i++) {
      const bang = bangs.nth(i);
      for (const act of ['hover', 'click', 'click'] as const) {
        await (act === 'hover' ? bang.hover({ timeout: 5000 }) : bang.click({ timeout: 5000 })).catch(() => undefined);
        await app.page.waitForTimeout(1000);
        mark = await popText();
        if (mark) break;
      }
      if (!mark) await app.note(`The date's (!) #${i + 1}: ${(await bang.evaluate((e) => (e.parentElement?.outerHTML || '').slice(0, 400)).catch(() => ''))}`);
    }
    await app.note(`The date's red (!) says: ${mark || '(nothing)'}`);
    const said = `${await toasts()} ${await om.windowsText(app)} ${mark}`.replace(/\s+/g, ' ');
    const shown = await app.page.locator(DATE).first().inputValue().catch(() => '');
    await app.note(`Messages: ${said || '(none)'}; date box: ${shown}`);
    await app.screenshot('TC_CACC_137');
    expect(said, 'the journal is not saved').not.toMatch(/Saved Successfully/i);
    expect(said, 'the date is refused with a date error (outside the financial year)').toMatch(/date|financial year/i);
  });

  await test.step('6. Check the Journal list for that date', async () => {
    await os.home(app);
    expect(os.num(await om.ledgerBalance(app, ledger)), `no voucher exists: ${ledger} has no entry`).toBe(0);
    await app.openScreen('journal');
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    expect(await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id][normalize-space(.)="${ledger}"]]`).count(), 'no journal is listed').toBe(0);
  });

  await os.home(app);
});
