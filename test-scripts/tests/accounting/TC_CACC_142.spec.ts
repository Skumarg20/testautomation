// TC_CACC_142: Journal transferring net profit Dr Profit & Loss / Cr Capital moves both balances   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Journal steps as the other journal specs (Journal list -> F2, Cr/Dr cell, #txt-<dr|cr>Amount-<n>, #remark); Trial
// Balance read with lib/outstandingReportSteps.trialBalanceGroup (/report/trialbalance/tb-group, group rows Debit/Credit),
// ledger balances with the Ledger list (Alt+L, lib/outstandingMoreSteps.ledgerBalance).
// Company: QA GST Billing General (os.COMPANY, a QA test company; the sheet says QA Billing General).
// Test data the script makes itself: a NEW ledger in group Capital Account (QA_Capital_CACC_142_<time>) for the sheet's
// 'Capital Account', so its balance moves from 0 to exactly 1.00 Cr; 'Profit & Loss' is the company's default ledger.
// QUESTION: the default ledger's name in this company ('Profit & Loss' / 'Profit & Loss A/c') is not confirmed.
// Destructive: creates a ledger and a journal of 1.00; the journal is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as ors from '../../lib/outstandingReportSteps';

const PL = 'Profit & Loss';
const NARRATION = 'QA net profit transfer';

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

async function digits(app: App, sel: string, amount: string): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of amount) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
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

async function journalLine(app: App, row: number, side: 'Dr' | 'Cr', ledger: string, amount: string): Promise<void> {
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

/** '1,200.00 Dr' -> 1200, '50.00 Cr' -> -50 (Dr positive). */
const signed = (s: string) => os.num(s) * (/Cr/i.test(s) ? -1 : 1);
const cents = (n: number) => Math.round(n * 100) / 100;
/** Trial Balance group row as Dr - Cr. */
const tbNet = (r: { debit: string; credit: string }) => os.num(r.debit) - os.num(r.credit);

test('Journal transferring net profit Dr Profit & Loss / Cr Capital moves both balances',
  { tag: ['@TC_CACC_142', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_142', createsData: true });
  const capital = os.freshName('QA_Capital_CACC_142');
  let plBefore = 0;
  let tbCapBefore = 0;

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await newLedger(app, capital, 'Capital', 'Capital Account');
    // precondition: note both balances (Ledger list and Trial Balance)
    plBefore = signed(await om.ledgerBalance(app, PL));
    expect(signed(await om.ledgerBalance(app, capital)), `${capital} starts at 0`).toBe(0);
    tbCapBefore = tbNet(await ors.trialBalanceGroup(app, 'Capital Account'));
    await os.home(app);
  });

  await test.step('2. Open Accounting Trans. > Journal and click Create / F2', async () => {
    await app.openScreen('journal', { note: 'Accounting Trans. > Journal' });
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.waitText('Journal Voucher');
  });

  await test.step('3. Date: today, Enter', async () => {
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  });

  await test.step('4. Row 1: Dr, Account Profit & Loss, Debit 1.00', async () => {
    await journalLine(app, 0, 'Dr', PL, '1');
  });

  await test.step(`5. Row 2: Cr, Account ${capital} (Capital Account), Credit 1.00`, async () => {
    await journalLine(app, 1, 'Cr', capital, '1');
  });

  await test.step(`6. Narration '${NARRATION}'`, async () => {
    await app.fill('#remark', NARRATION, { note: 'Narration' });
  });

  await test.step('7. Click Save / F10 / End', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End: save' });
    for (let t = 0; t < 16 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
    expect(await toasts(), 'the journal saves with a success message').toMatch(/Saved Successfully/i);
    await os.home(app);
  });

  await test.step('8. Open Report > Trial Balance', async () => {
    const tbCap = tbNet(await ors.trialBalanceGroup(app, 'Capital Account'));
    await app.screenshot('TC_CACC_142_tb');
    expect(cents(tbCap - tbCapBefore), 'Trial Balance: Capital Account moved by 1.00 Cr').toBe(-1);
    expect(cents(signed(await om.ledgerBalance(app, capital))), `${capital} is 1.00 Cr`).toBe(-1);
    expect(cents(signed(await om.ledgerBalance(app, PL)) - plBefore), 'Profit & Loss moved by 1.00 Dr').toBe(1);
  });

  await test.step('(clean-up) Delete the test journal', async () => {
    await os.home(app);
    await app.openScreen('journal');
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    // TODO live: the list may show only the first account (Profit & Loss) of the journal: then the 1.00 row of it
    await app.click(`xpath=(//div[@role="row"][.//div[@col-id][normalize-space(.)="${capital}"] or (.//div[@col-id][normalize-space(.)="${PL}"] and .//div[@col-id][normalize-space(.)="1.00"])])[1]//div[@col-id][1]`, { note: `Journal of ${capital}` });
    await app.press('Enter', { note: 'Open the journal' });
    await app.sleep(4);
    await app.press('Delete', { note: 'Del Delete' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
    await app.waitText('deleted successfully');
  });

  await os.home(app);
});
