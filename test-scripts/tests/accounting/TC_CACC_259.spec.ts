// TC_CACC_259: Journal with a back date first and then today's date saves with today's date   (P2)
// Source: D:\Accounting 18_12.xlsx (manual-QA review 18-Dec-2026: Status Pass, steps as written) + test-cases/trades/common_accounts_gst_reports.yaml.
// Written 18-Dec-2026 from the sheet steps (no spec existed). Company QA GST Billing General (os.COMPANY).
// Test data the script makes itself (fresh names per run): an Indirect Expenses ledger QA_Exp_C259_<time> (the sheet's
// "Indirect Expenses ledger") and a Sundry Debtors party QA_Party_C259_<time> (the sheet's QA_Party_Debtor), so the
// list row of this run is the only one of that ledger. Helpers newLedger / pickLedger / line as TC_CACC_141.
// Sheet expected 2 ("Known defect: the save stays blocked until the tab is reopened") is reported as a failure of
// expected 1 with the message shown, never skipped.
// Destructive: creates two ledgers and one journal of 100 (deleted at the end).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import { dmy, today } from '../../lib/render';

const DATE = 'input[id^="txtEntryDate"]';
/** '18-12-2026' -> /18[-/.]12[-/.](2026|26)/ (the screens show - or /). */
const dateRe = (d: string) => new RegExp(`${d.slice(0, 2)}[-/.]${d.slice(3, 5)}[-/.](${d.slice(6)}|${d.slice(8)})`);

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
  // live 19-Dec-2026: the Cr./Dr. cell is a native <select>: clicking it opened the drop-down and the D / Enter keys
  // were lost in it, so no account list opened. The select is set directly, then the Account cell gets Space.
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { optional: true, note: `Cr/Dr of line ${row + 1}` });
  const cd = app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]//select`);
  if (await cd.count()) {
    await cd.selectOption({ label: side });
    await cd.press('Enter').catch(() => undefined);
  } else {
    await app.press(side === 'Dr' ? 'D' : 'C', { optional: true, note: side });
    await app.press('Enter', { optional: true });
  }
  await app.sleep(1.5);
  if (!(await os.seen(app, 'Ledger Master'))) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="ledgerLinkID"])[1]`, { optional: true, note: `Account of line ${row + 1}` });
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  }
  await pickLedger(app, ledger);
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${row + 1}` });
    await app.sleep(1);
  }
  // live 19-Dec-2026: line 2 comes pre-filled with the balancing amount (100.00) and Ctrl+A did not select it, so the
  // typed digits were appended (1,00,100.00): the box is set only when it does not already hold the amount
  const box = `#txt-${col}-${row}`;
  if (os.num(await app.page.locator(box).first().inputValue().catch(() => '')) !== amount) {
    await app.fill(box, String(amount), { note: `${side} ${amount}` });
  }
  expect(os.num(await app.page.locator(box).first().inputValue()), `${side} amount of line ${row + 1}`).toBe(amount);
  await app.press('Enter', { target: box, note: `${side} ${amount}` });
  await app.sleep(2);
}


async function journalList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('journal', { note: 'Accounting Trans. > Journal' });
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
}

async function setDate(app: App, date: string, note: string): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(DATE, { note: 'Date' });
  await app.press('Control+a', { target: DATE });
  await app.fill(DATE, date, { fixedDate: true, note });
  await app.press('Tab', { target: DATE, note: 'Tab' });
  await app.sleep(2.5);
  return `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
}

test("Journal back date then today's date → Journal F2, Double entry → Date today-5, Tab: back-date warning noted → Date back to today → Dr Indirect Expenses ledger 100, Cr debtor 100 → F10 → journal saves with a voucher number and today's date; no back-dated journal saved",
  { tag: ['@TC_CACC_259', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_259', createsData: true });
  const exp = os.freshName('QA_Exp_C259');
  const party = os.freshName('QA_Party_C259');
  const back = dmy(today(-5));
  const now = dmy(today());
  const row = `xpath=(//div[@role="row"][contains(.,"${exp}")][contains(.,"100.00")])[1]`;
  let said = '';

  await test.step('Test data: an Indirect Expenses ledger and a debtor of this run', async () => {
    await app.useCompany(os.COMPANY);
    await newLedger(app, exp, 'Indirect', 'Indirect Expenses');
    await newLedger(app, party, 'Sundry Deb', 'Sundry Debtors');
  });

  await test.step('1. Open Accounting Trans. > Journal', async () => {
    await journalList(app);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.waitText('Journal Voucher');
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list that opens by itself' });
  });

  await test.step("2. Choose the 'Double' entry radio", async () => {
    if (await app.page.getByText('Double Entry', { exact: true }).count()) await app.clickText('Double Entry', { exact: true, note: 'Double Entry' });
    else await app.note('Journal has no Single / Double radio: it is always double entry');
    await app.sleep(1.5);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  });

  await test.step(`3-4. In Date type ${back} (5 days before today) and press Tab; note any back-date warning`, async () => {
    const w = await setDate(app, back, `Date ${back} (today - 5)`);
    await app.note(`Back date ${back}: ${w || '(no warning)'}`);
    test.info().annotations.push({ type: 'back-date warning', description: w || '(none)' });
    await app.screenshot('TC_CACC_259_backdate');
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="No" or @id="btnYes"]', { optional: true, insideModal: true, note: 'Close the warning (if any)' });
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
  });

  await test.step(`5. Change Date back to today's date (${now})`, async () => {
    await setDate(app, now, `Date ${now} (today)`);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
    expect(await app.page.locator(DATE).first().inputValue(), 'the date is today again').toMatch(dateRe(now));
  });

  await test.step(`6-7. Line 1: Dr ${exp} 100; Line 2: Cr ${party} 100`, async () => {
    await line(app, 0, 'Dr', exp, 100);
    await line(app, 1, 'Cr', party, 100);
    // live 19-Dec-2026: Esc on the Bill Adjustment left the save refused ('In Case Of Bill By Bill , Adjust Bill
    // Adjustment'): the new debtor has no bill, so the 100 is saved as the offered Advance
    if (await os.seen(app, 'Bill Adjustment')) {
      // live 19-Dec-2026: the window opens with Reference Type 'Advance' and the 100 already in Adjusted Amt. (AD row)
      await app.note(`Bill Adjustment: ${(await os.adjFooter(app)).text}`);
      await os.adjSave(app);
      await app.sleep(1.5);
    }
  });

  await test.step('8-9. Press F10 / End to save; read the result', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End: save' });
    for (let t = 0; t < 20 && !(await toasts()) && !(await os.seen(app, 'Select Format')); t++) await app.sleep(0.5);
    await app.sleep(1.5);
    said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
    await app.note(`Save: ${said || '(no message)'}`);
    await app.screenshot('TC_CACC_259_save');
    expect(said, "with today's date the journal saves (if blocked: the known defect, message above)").toMatch(/Saved Successfully|Select Format/i);
    await app.click('role=button:Close', { insideModal: true, optional: true });
    await os.leave(app);
  });

  await test.step("Expected: the journal has a voucher number and today's date; no journal with the back date is saved", async () => {
    await journalList(app);
    const r = app.page.locator(row);
    expect(await r.count(), 'the journal of 100 is listed').toBe(1);
    const text = ((await r.innerText()) || '').replace(/\s+/g, ' ');
    await app.note(`list row: ${text}`);
    const vno = (await r.locator('xpath=.//div[@col-id="voucherNo"]').first().innerText().catch(() => '')).trim();
    expect(vno, 'the journal gets a voucher number').not.toBe('');
    expect(text, `dated today ${now}`).toMatch(dateRe(now));
    expect(text, `not dated ${back}`).not.toMatch(dateRe(back));
  });

  // clean-up: delete the journal
  await journalList(app);
  if (await app.page.locator(row).count()) {
    await app.click(`${row}//div[@col-id][1]`, { note: 'The journal of 100' });
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    await app.click('role=button:Del Delete', { note: 'Delete' });
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
  }
  await os.home(app);
});
