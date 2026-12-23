// TC_CACC_141: Lock All Modules with a freeze date blocks every voucher type up to that date   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Written 16-Dec-2026 from the sheet steps; NOT run yet (no recording of the screen).
// Screen: Utilities & Tools > Transaction Locking = /support/txn-locking (backend/knowledge/masters_admin.yaml): switch
// 'Do you wish to lock all the modules ?' (changeFreezeModules), Freeze date, Reason (AddLock popup), buttons 'Lock All' /
// 'UnLock All', confirmation 'Are you sure you want to lock all modules?'. TODO live: every selector of this screen.
// Company: QA GST Billing General (os.COMPANY; the sheet says QA Billing General).
// Test data the script makes itself: a sale bill dated today for a NEW debtor (QA_Party_CACC_141_<time>), so the last
// sale voucher date - the expected Freeze Date - is today; a NEW expense ledger (QA_Exp_CACC_141_<time>) and a NEW bank
// ledger (QA_Bank_CACC_141_<time>) for the five vouchers (Payment, Receipt, Journal, Contra, Credit Note) tried on it.
// SAFETY: Lock All locks the whole QA company; 'UnLock All' runs in an app.cleanup block, so it also runs after a failure.
// QUESTION: the transaction-lock warning text is not documented (AlertMsg.TransactionLockMsg); checked as /lock/i.
// Destructive: creates ledgers and a sale bill; locks and unlocks all modules of the QA company.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import { dmy, today } from '../../lib/render';

const CASH = 'Cash Account';
const LOCKING = '/support/txn-locking';
const FREEZE = 'xpath=(//*[contains(normalize-space(text()),"Freeze")]/following::input[not(@type="checkbox") and not(@type="hidden")][1])[1]';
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
  if (groupLabel === 'Bank Accounts') {
    const acc = (await app.page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, '1234567890', { note: 'Account No' });
  }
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

async function line(app: App, row: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { optional: true, note: `Cr/Dr of line ${row + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { optional: true, note: side });
  await app.press('Enter', { optional: true });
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

type Kind = 'Payment' | 'Receipt' | 'Journal' | 'Contra' | 'Credit Note';

/** Try to save one voucher of `kind` dated `date`; returns every message seen from opening it to F10. */
async function tryVoucher(app: App, kind: Kind, date: string, exp: string, bank: string): Promise<string> {
  await os.home(app);
  const toasts = os.watchToasts(app);
  if (kind === 'Contra') await app.goto('/transaction/voucher/contra/55', { note: 'Accounting Trans. > Contra' });
  else await app.openScreen(({ Payment: 'payment', Receipt: 'receipt', Journal: 'journal', 'Credit Note': 'credit_note' } as const)[kind], { note: `Accounting Trans. > ${kind}` });
  await app.waitText(kind);
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  if (await app.page.locator(`${DATE}:visible`).count()) {
    await app.press('Control+a', { target: DATE });
    await app.fill(DATE, date, { fixedDate: true, note: `Date ${date} (the freeze date)` });
    await app.press('Enter', { target: DATE });
    await app.sleep(2);
  }
  if (kind === 'Payment' || kind === 'Receipt') {
    await app.press('Enter', { optional: true, note: 'Mode: Cash Account' });
    await app.sleep(1.5);
    await app.press('Space', { target: '#txt-ledgerLinkID-0', optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await pickLedger(app, exp);
    await digits(app, '#txt-drAmount-0', 10);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 10' });
    await app.sleep(1.5);
    await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short amount 0' });
  } else if (kind === 'Contra') {
    await line(app, 0, 'Cr', bank, 10);
    await line(app, 1, 'Dr', CASH, 10);
  } else {
    await line(app, 0, 'Dr', exp, 10);
    await line(app, 1, 'Cr', CASH, 10);
  }
  await app.press('F10', { note: 'F10 / End: save' });
  await app.sleep(3);
  const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
  await app.note(`${kind} dated ${date}: ${said || '(no message)'}`);
  await app.screenshot(`TC_CACC_141_${kind.replace(/\W/g, '')}`);
  await os.home(app);
  return said;
}

test('Lock All Modules with a freeze date blocks every voucher type up to that date',
  { tag: ['@TC_CACC_141', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_141', createsData: true });
  const party = os.freshName('QA_Party_CACC_141');
  const exp = os.freshName('QA_Exp_CACC_141');
  const bank = os.freshName('QA_Bank_CACC_141');
  let freeze = '';
  let locked = false;

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await newLedger(app, exp, 'Indirect Exp', 'Indirect Expenses');
    await newLedger(app, bank, 'Bank', 'Bank Accounts');
    await os.saleBill(app, party, 100, { create: true });   // the last sale voucher is today's
  });

  try {
    await test.step('2. Open Utilities & Tools > Transaction Locking', async () => {
      await os.home(app);
      await app.goto(LOCKING, { note: 'Utilities & Tools > Transaction Locking' });
      await app.waitText('Lock');
      await app.sleep(4);
    });

    await test.step("3. Switch on 'Lock All Transactions'", async () => {
      await app.click('xpath=(//*[@id="changeFreezeModules" or @formcontrolname="changeFreezeModules"] | //*[contains(normalize-space(text()),"lock all the modules")]/ancestor-or-self::label//input | //*[contains(normalize-space(text()),"Lock All Transactions")]/following::input[@type="checkbox"][1])[1]',
        { note: 'Lock all the modules: on' });
      await app.sleep(2);
    });

    await test.step('4. Read the Freeze Date that is pre-filled', async () => {
      freeze = (await app.page.locator(FREEZE).first().inputValue().catch(() => '')).trim();
      await app.note(`Freeze Date pre-filled: ${freeze}`);
      expect(freeze, 'Freeze Date pre-fills the last sale voucher date (today: the bill made in step 1)').toBe(dmy(today()));
    });

    await test.step("5. Click Lock All and answer Yes to 'Are you sure you want to lock all modules?'", async () => {
      await app.fill('xpath=(//*[@formcontrolname="reason" or @id="reason" or @id="txtReason"])[1]', 'QA TC_CACC_141 lock test', { optional: true, note: 'Reason' });
      await app.click('xpath=(//button[normalize-space()="Lock All"])[1]', { note: 'Lock All' });
      await app.waitText('Are you sure you want to lock all modules?');
      locked = true;
      await app.click('xpath=//ngb-modal-window//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      await app.fill('xpath=(//ngb-modal-window//*[@formcontrolname="reason" or @id="reason" or @id="txtReason"])[1]', 'QA TC_CACC_141 lock test', { optional: true, insideModal: true, note: 'Reason (Add Lock window)' });
      await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save") or normalize-space()="OK" or normalize-space()="Lock"]', { optional: true, insideModal: true, note: 'Save the lock' });
      await app.sleep(3);
    });

    await test.step('6. Try to save a Payment, Receipt, Journal, Contra and Credit Note dated on the freeze date (F10 / End each)', async () => {
      for (const kind of ['Payment', 'Receipt', 'Journal', 'Contra', 'Credit Note'] as Kind[]) {
        const said = await tryVoucher(app, kind, freeze, exp, bank);
        expect.soft(said, `${kind} on the freeze date is not saved`).not.toMatch(/Saved Successfully/i);
        expect.soft(said, `${kind} on the freeze date is refused with the transaction-lock warning`).toMatch(/lock/i);
      }
    });
  } finally {
    await test.step('7. After the test unlock all modules', async () => {
      await app.cleanup(async () => {
        if (!locked) return;
        await os.home(app);
        await app.goto(LOCKING, { note: 'Transaction Locking' });
        await app.sleep(4);
        const toasts = os.watchToasts(app);
        await app.click('xpath=(//button[normalize-space()="UnLock All" or normalize-space()="Unlock All"])[1]', { note: 'UnLock All' });
        await app.sleep(2);
        await app.click('xpath=//ngb-modal-window//button[@id="btnYes" or normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Yes' });
        await app.fill('xpath=(//ngb-modal-window//*[@formcontrolname="reason" or @id="reason" or @id="txtReason"])[1]', 'QA TC_CACC_141 unlock', { optional: true, insideModal: true, note: 'Reason' });
        await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save") or normalize-space()="OK"]', { optional: true, insideModal: true, note: 'Save' });
        await app.sleep(3);
        await app.note(`Unlock: ${await toasts()}`);
        await app.screenshot('TC_CACC_141_unlocked');
        await os.home(app);
      });
    });
  }
});
