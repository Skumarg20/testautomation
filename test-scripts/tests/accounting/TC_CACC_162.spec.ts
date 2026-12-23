// TC_CACC_162: Create and verify a Payment Voucher (saved once) in the Payment list and the Payment Book   (P2)
// Rewritten 18-Dec-2026 to the manual-QA review (Need Correction): save ONCE (no double click / double F10), count the
// 111 vouchers in the Payment list, then check Report > Combined Report > Books of Account > Payment for today.
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) used Payment Mode Cash, 1,162 and only F10 twice; it is overwritten here.
// Test data the script makes itself (fresh names per run): expense ledger QA_Exp_C162_<time> (Indirect Expenses; the case's
// QA_Exp_BankCharges) and bank ledger QA_Bank_C162_<time> (Bank Accounts, Account No; the case's QA_Bank_1). Being new,
// both have no older vouchers, so every voucher of 111 counted for them is this test's own.
// Data notes: company QA GST Billing General (os.COMPANY). TODO live: the single-entry Payment Mode autocomplete
// ("Search here.." box) and the Inst. Type select #txt-instype-0 (as tests/accounting/TC_CACC_119) were not seen live.
// Toasts are counted one by one (each .notifier__notification element), since two equal toasts are one text.
// Destructive: creates two ledgers and two payments (one per attempt); the payments are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
// live 18-Dec-2026: the narration box has no id #remark; it is the box under the caption 'Narration'
const NARR_BOX = 'xpath=(//*[normalize-space(text())="Narration"]/following::*[self::textarea or self::input[not(@type="hidden") and not(@type="checkbox")]][1])[1]';
import * as os from '../../lib/outstandingSteps';

/** Masters > Ledger (Alt+L) > F2: a new ledger in the group (steps of tests/accounting/DATA_ACC_contra_ledgers). */
async function createLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create ledger' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped);
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: `Group ${groupLabel}` });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(1.5);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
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
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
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

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.sleep(0.3); }
}

async function paymentList(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase (folds other groups)' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]', { note: 'Side menu: Accounting Trans.' });
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]', { note: 'Accounting Trans. > Payment' });
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
}

/** Counts every toast element shown from now on (two equal toasts count twice). */
function countToasts(app: App): () => Promise<string[]> {
  const page = app.page;
  const armed = page.evaluate(() => {
    const w = window as unknown as { __c162?: string[]; __c162o?: MutationObserver; __c162s?: WeakSet<Element> };
    w.__c162 = [];
    w.__c162s = new WeakSet();
    w.__c162o?.disconnect();
    const grab = () => document.querySelectorAll('.notifier__notification').forEach((e) => {
      if (w.__c162s!.has(e)) return;
      w.__c162s!.add(e);
      w.__c162!.push(((e as HTMLElement).innerText || '').trim());
    });
    w.__c162o = new MutationObserver(grab);
    w.__c162o.observe(document.body, { childList: true, subtree: true });
  }).catch(() => undefined);
  return async () => {
    await armed;
    return ((await page.evaluate(() => (window as unknown as { __c162?: string[] }).__c162 || []).catch(() => [])) as string[]);
  };
}

/** Rows of the open Payment list for `ledger` with 111.00. */
async function rows111(app: App, ledger: string): Promise<string[]> {
  const loc = app.page.locator(`xpath=//div[@role="row"][contains(.,"${ledger}")][contains(.,"111.00")]`);
  const n = await loc.count();
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(((await loc.nth(i).innerText().catch(() => '')) || '').replace(/\s+/g, ' '));
  return out;
}

/** Report > Combined Report > Books of Account > Payment (the way TC_PUR_046 opens the Debit Note book). */
async function paymentBook(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[@title="Reports" and starts-with(@id,"menu-9-")]', { note: 'Side menu: Reports (Combined Report)' });
  await app.waitText('Books of Account');
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space()="Books of Account"]/following::a[normalize-space()="Payment"][1]', { note: 'Books of Account > Payment' });
  await app.waitText('Books of Account : Payment');
  await app.sleep(3);
}

test('Create and verify a Payment Voucher saved once → Payment F2, date today → Payment Mode Space: bank ledger → Account expense ledger, Inst. Type NEFT, Amount 111 → Save / F10 once → one "Payment Voucher Saved Successfully" → Payment list (today): exactly one voucher of 111 → Report > Combined Report > Books of Account > Payment (today): the 111 payment is shown',
  { tag: ['@TC_CACC_162', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_162', createsData: true });
  const exp = os.freshName('QA_Exp_C162');
  const bank = os.freshName('QA_Bank_C162');
  const mode = 'xpath=(//input[starts-with(@placeholder,"Search here") and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)])[1]';
  let vno = '';

  await test.step('Test data: the expense ledger (QA_Exp_BankCharges of the case) and the bank ledger (QA_Bank_1 of the case) are made fresh for this run', async () => {
    await app.useCompany(os.COMPANY);
    await createLedger(app, exp, 'Indirect', 'Indirect Expenses');
    await createLedger(app, bank, 'Bank', 'Bank Accounts');
  });

  await test.step('1-2. Go to Accounting Trans. > Payment (Payment Voucher List); press F2 (Create) to open a new Payment Voucher', async () => {
    await paymentList(app);
    await app.press('F2', { note: 'Create' });
    await app.waitText('Payment Voucher');
    await app.sleep(3);
  });

  await test.step("3. Keep the Date as today's date and press Enter", async () => {
    const d = await app.page.locator('input[id^="txtEntryDate"]').first().inputValue().catch(() => '');
    await app.note(`Date on the new payment: ${d}`);
  });

  await test.step(`4. In the Payment Mode field, press Spacebar, select ${bank} (QA_Bank_1), and press Enter`, async () => {
    await app.click(mode, { note: 'Payment Mode' });
    await app.press('Space', { target: mode, note: 'Spacebar: list of payment modes' });
    await app.sleep(2);
    if (await app.page.locator('ngb-modal-window:visible input#SearchBox').count()) {
      await pickLedger(app, bank);
    } else {
      await app.fill(mode, bank, { note: `Payment Mode ${bank}` });
      await app.sleep(2);
      await app.press('Enter', { target: mode, note: `Take ${bank}` });
      await app.sleep(2);
    }
    await app.assertValue(mode, bank);
  });

  await test.step(`5. In the Account field, select ${exp} (QA_Exp_BankCharges) and press Enter`, async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
    await pickLedger(app, exp);
  });

  await test.step('6. In the Inst. Type field, select NEFT', async () => {
    // live 19-Dec-2026: the Inst. Type cell is a <select> in the line's grid cell (default Cheque), no #txt-instype-0 id
    const inst = (await app.page.locator('#txt-instype-0').count()) ? '#txt-instype-0' : 'xpath=(//div[@row-index="0"]//select)[1]';
    await app.select(inst, 'NEFT', { note: 'Inst. Type NEFT' });
    await app.sleep(1);
    // the select closes into a text cell once chosen: the line's text shows the Inst. Type
    const lineText = (await app.page.locator('xpath=(//div[@row-index="0"][@role="row"])').allInnerTexts()).join(' ');
    expect(lineText, 'Inst. Type is NEFT').toContain('NEFT');
    await app.sleep(1);
  });

  await test.step('7. Enter 111 in the Amount field and press Enter', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { optional: true, note: 'Amount cell' });
    await digits(app, '#txt-drAmount-0', 111);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 111' });
    await app.sleep(2);
    expect(await os.seen(app, 'Bill Adjustment'), 'no Bill Adjustment for an expense ledger').toBe(false);
  });

  await test.step('8. Enter Narration, if required', async () => {
    if (await app.page.locator(NARR_BOX).count()) await app.fill(NARR_BOX, 'QA TC_CACC_162', { note: 'Narration' });
  });

  await test.step('9-10. Click on Save or press F10 once; wait for the Payment Voucher Saved Successfully message', async () => {
    const toasts = countToasts(app);
    await app.press('F10', { note: 'F10 once' });
    await app.waitText('Payment Voucher Saved Successfully');
    await app.sleep(4);
    const seen = await toasts();
    await app.note(`toasts: ${JSON.stringify(seen)}`);
    expect(seen.filter((t) => /Payment Voucher Saved Successfully/i.test(t)).length, 'one "Payment Voucher Saved Successfully !" message').toBe(1);
    expect(seen.filter((t) => /error|failed|already exist|duplicate/i.test(t)), 'no error message').toEqual([]);
    await app.click('role=button:Close', { insideModal: true, optional: true });
    await os.home(app);
  });

  await test.step("11-12. Return to the Payment Voucher List, filter today's date; verify the number of vouchers of 111", async () => {
    await paymentList(app);
    await app.click('xpath=//*[@id="txtToday"]', { optional: true, note: 'Today' });
    await app.sleep(3);
    const rows = await rows111(app, exp);
    await app.note(`Payment list rows of 111: ${JSON.stringify(rows)}`);
    expect(rows.length, 'exactly one voucher of 111 in the Payment Voucher List').toBe(1);
    vno = (await app.page.locator(`xpath=(//div[@role="row"][contains(.,"${exp}")][contains(.,"111.00")])[1]//div[@col-id="voucherNo" or @col-id="tmp_voucherNo" or @col-id="vno"]`).first().innerText().catch(() => '')).trim();
    await app.note(`voucher no in the list: ${vno || '(column not found)'}`);
  });

  await test.step('13-15. Go to Report > Combined Report > Books of Account > Payment; select today and view the Payment Book; verify the 111 payment is shown', async () => {
    await paymentBook(app);
    if (await app.page.locator('input#fromDateFilter').count() === 0) {
      await app.press('Alt+D', { optional: true, note: "'Date' filter" });
      await app.sleep(1.5);
    }
    if (await app.page.locator('input#fromDateFilter:visible').count()) {
      await app.fill('input#fromDateFilter', '{today}', { insideModal: true, note: 'From = today' });
      await app.fill('input#toDateFilter', '{today}', { insideModal: true, note: 'To = today' });
      await app.click('#btn-Ok', { insideModal: true, note: 'Ok' });
      await app.sleep(3);
    }
    await app.screenshot('TC_CACC_162_payment_book');
    const rows = await app.page.locator(`xpath=//div[@role="row"][contains(.,"111.00")][contains(.,"${exp}") or contains(.,"${bank}")${vno ? ` or .//div[normalize-space(.)="${vno}"]` : ''}]`).allInnerTexts();
    await app.note(`Payment Book rows of 111: ${JSON.stringify(rows.map((r) => r.replace(/\s+/g, ' ')))}`);
    expect(rows.length, 'the payment of 111 is in the Payment Book of today').toBeGreaterThan(0);
  });

  // clean-up: delete the payment of this run's expense ledger
  for (let i = 0; i < 3; i++) {
    await paymentList(app);
    await app.click('xpath=//*[@id="txtToday"]', { optional: true, note: 'Today' });
    await app.sleep(3);
    if (!(await rows111(app, exp)).length) break;
    await app.click(`xpath=(//div[@role="row"][contains(.,"${exp}")][contains(.,"111.00")])[1]//div[@col-id][1]`, { note: 'The payment of 111' });
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    await app.click('role=button:Del Delete', { note: 'Delete' });
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
  }
  await os.home(app);
});
