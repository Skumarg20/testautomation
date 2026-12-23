// TC_CACC_234: Bank reconciliation Enter on an entry opens the voucher in detail / edit view   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Code KB voucher-flow.md 3 mode B (/banking/reconciliation opens the voucher in detail
// mode), 4.1 (title bar hidden in reconciliation mode).
// Company: QA GST Billing General (os.COMPANY).
// Test data the script makes itself: bank ledger QA_Bank_C234_<time> (QA_Bank_1, fake Account No), expense ledger
// QA_Exp_C234_<time>, and an un-cleared payment of 234 from the bank (Inst. Type N/A, as TC_CACC_148).
// QUESTION: F3 as the Modify key on this view is not confirmed (sheet: UNVERIFIED); the sheet's "F3 / click Modify" is
// done with F3. "No title bar" is checked as the 'Payment Voucher' title not shown.
// Destructive: creates two ledgers and a payment; the payment is deleted at the end (nothing is saved in the test).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const MODAL = 'ngb-modal-window';
const YES = `${MODAL} #btnYes >> visible=true`;
/** A field by its id or formcontrolname (ids from backend/knowledge/accounts.yaml; TODO live). */
const fld = (id: string) => `xpath=(//*[@id="${id}" or @formcontrolname="${id}"])[1]`;
/** The input that follows a label text (TODO live). */
const byLabel = (label: string) => `xpath=(//*[normalize-space(text())="${label}"]/following::input[1])[1]`;
/** A grid row (ag-grid row or table row) that holds `text`. */
const rowXp = (...texts: string[]) => `(//*[self::div[@role="row"] or self::tr]${texts.map((t) => `[contains(normalize-space(.),"${t}")]`).join('')})[1]`;
const rowWith = (...texts: string[]) => `xpath=${rowXp(...texts)}`;

/** Text of the row that holds `text` ('' when it is not listed). */
async function rowText(app: App, ...texts: string[]): Promise<string> {
  const r = app.page.locator(rowWith(...texts));
  return (await r.count()) ? (await r.innerText()).replace(/\s+/g, ' ') : '';
}

/** Bank / payment-gateway / UPI / NEFT / SMS / WhatsApp / e-mail calls are aborted and recorded: none may be sent. */
const NO_SEND = /(icici|getbankdata|bankgetbalance|connectbank|bankconnect|openbanking|payout|\/upi\/|upipay|\/neft|\/imps|razorpay|cashfree|paytm|\/payu|payumoney|phonepe|paymentgateway|whatsapp|sendsms|sendotp|sendmail|sendemail)/i;
async function blockSends(app: App): Promise<() => Promise<string[]>> {
  const hits: string[] = [];
  const match = (u: URL) => NO_SEND.test(u.toString());
  const handler = async (r: Route) => { hits.push(r.request().url()); await r.abort(); };
  await app.page.route(match, handler);
  return async () => { await app.page.unroute(match, handler); return hits; };
}

/** Toasts and open windows seen after `act`, up to `secs` seconds. */
async function said(app: App, act: () => Promise<void>, secs = 6): Promise<string> {
  const toasts = os.watchToasts(app);
  await act();
  for (let t = 0; t < secs * 2 && !(await toasts()); t++) await app.sleep(0.5);
  await app.sleep(1);
  return `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
}

/** Side menu `group` > `entry` (as tests/accounting/TC_CACC_148 accountingList; the entry by its title or text). */
async function sideMenu(app: App, group: string, entry: string): Promise<void> {
  await os.home(app);
  const link = `xpath=(//a[(@title="${entry}" or normalize-space()="${entry}") and not(contains(@class,"dropdown-toggle"))])[1]`;
  if (!(await app.page.locator(link).isVisible().catch(() => false))) {
    await app.click(`xpath=(//a[contains(@class,"dropdown-toggle")][contains(normalize-space(.),"${group}")])[1]`, { note: `Side menu: ${group}` });
    await app.sleep(2);
  }
  await app.click(link, { note: `${group} > ${entry}` });
  await app.sleep(4);
}

/** Type a date into a date box (dd-mm-yyyy) and leave it with Tab. */
async function setDate(app: App, sel: string, date: string, what: string): Promise<void> {
  await app.click(sel, { note: what });
  await app.press('Control+a', { target: sel });
  await app.fill(sel, date, { fixedDate: true, note: `${what} ${date}` });
  await app.press('Tab', { target: sel });
  await app.sleep(1.5);
}
/** Masters > Ledger (Alt+L) > F2: a new ledger in the group (steps of tests/accounting/TC_CACC_148 / DATA_ACC_contra_ledgers).
 *  A Bank Accounts ledger gets the obviously fake Account No 1234567890 (mandatory for the group). */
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
    await app.fill(acc, ACCOUNT_NO, { note: 'Account No (fake test value)' });
  }
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}
/** Obviously fake bank account number for the QA bank ledger. */
const ACCOUNT_NO = '1234567890';
/** Ledger Master window of a voucher line: search and take the ledger. */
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

/** A cell editor of voucher line `row` (#txt-<col>-<row>; the cell is clicked first when its editor is closed).
 *  Inst. Type = instype, Inst. No = insno (seen in TC_CACC_119), Inst. Date = insdate (TODO live). */
async function cell(app: App, col: string, row: number, value: string, opts: { select?: boolean; date?: boolean } = {}): Promise<void> {
  const box = `#txt-${col}-${row}`;
  if (!(await app.page.locator(`${box}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: `${col} cell of line ${row + 1}` });
    await app.sleep(1);
  }
  if (opts.select) { await app.select(box, value, { note: `${col} ${value}` }); return; }
  await app.press('Control+a', { target: box });
  await app.fill(box, value, { fixedDate: opts.date, note: `${col} ${value}` });
}

/** Single-entry mode box of a Payment / PDC Payment ("Search here.." autocomplete, as TC_CACC_148; TODO live on PDC). */
const MODE = 'xpath=(//input[starts-with(@placeholder,"Search here") and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)])[1]';
async function setMode(app: App, bank: string): Promise<void> {
  await app.fill(MODE, bank, { note: `Mode / bank ${bank}` });
  await app.sleep(2);
  await app.press('Enter', { target: MODE, note: `Take ${bank}` });
  await app.sleep(2);
  await app.assertValue(MODE, bank, { note: `Mode is ${bank}` });
}

/** Side menu Accounting Trans. > `entry` list (TC_CACC_148). */
async function accountingList(app: App, entry: string): Promise<void> {
  await sideMenu(app, 'Accounting Trans', entry);
  await app.waitText(`${entry} Voucher List`);
  await app.sleep(3);
}

/** Accounting Trans. > Payment > Create; mode `bank`; line 1 `account`, `amount`. */
async function newPayment(app: App, bank: string, account: string, amount: number): Promise<void> {
  await accountingList(app, 'Payment');
  await app.press('F2', { note: 'Create' });
  await app.waitText('Payment Voucher');
  await app.sleep(3);
  await setMode(app, bank);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
  await pickLedger(app, account);
  await digits(app, '#txt-drAmount-0', amount);
  await app.press('Enter', { target: '#txt-drAmount-0', note: `Amount ${amount}` });
  await app.sleep(2);
}

/** Save the open voucher (F10); returns what the app said. */
async function f10(app: App, what: string): Promise<string> {
  const s = await said(app, async () => { await app.press('F10', { note: `Save ${what} (F10)` }); }, 8);
  await app.note(`Save ${what}: ${s || '(no message)'}`);
  return s;
}

/** Payment of `amount` from `bank` to `account`; Inst. Type `type` (Cheque with leaf `chq`, or N/A). */
async function payment(app: App, bank: string, account: string, amount: number, chq?: string): Promise<void> {
  await newPayment(app, bank, account, amount);
  await cell(app, 'instype', 0, chq ? 'Cheque' : 'N/A', { select: true });
  if (chq) await cell(app, 'insno', 0, chq);
  const s = await f10(app, 'the payment');
  expect(s, 'the payment is saved').toMatch(/Payment Voucher Saved Successfully/i);
  await os.home(app);
}

/** Voucher list of `entry` -> the row with `ledger` and `amount` -> Enter -> Del Delete -> Yes (TC_CACC_148). */
async function deleteVoucher(app: App, entry: string, ledger: string, amount: string): Promise<void> {
  await accountingList(app, entry);
  await app.click(`xpath=(//div[@role="row"][contains(.,"${ledger}")][contains(.,"${amount}")])[1]//div[@col-id][1]`, { note: `${entry} of ${ledger} ${amount}` });
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
  await app.click('role=button:Del Delete', { note: 'Delete' });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await os.home(app);
}
/** Accounting Trans. > Bank Reconciliation (/banking/reconciliation): Bank, From / To, Enter in To (the list loads only
 *  on Enter in To). TODO live: the bank select (KB id 'bank') and the From / To boxes (found by their labels). */
async function reco(app: App, bank: string, from: string, to: string): Promise<void> {
  await sideMenu(app, 'Accounting Trans', 'Bank Reconciliation');
  await app.waitText('Reconciliation');
  await app.select(fld('bank'), bank, { note: `Select Bank ${bank}` });
  await app.sleep(2);
  await setDate(app, byLabel('From'), from, 'From');
  await app.click(byLabel('To'), { note: 'To' });
  await app.press('Control+a', { target: byLabel('To') });
  await app.fill(byLabel('To'), to, { fixedDate: true, note: `To ${to}` });
  await app.press('Enter', { target: byLabel('To'), note: 'Enter in To: load the list' });
  await app.sleep(4);
}

/** Type a clearing date in the Clearing Date cell of the row that holds `text`, Enter; returns what the app said. */
async function clearRow(app: App, text: string, date: string): Promise<string> {
  const c = `xpath=(${rowXp(text)}//*[contains(@col-id,"lear")])[1]`;
  await app.click(c, { note: `Clearing Date of ${text}` });
  await app.sleep(1);
  const box = `xpath=(${rowXp(text)}//*[contains(@col-id,"lear")]//input)[1]`;
  return said(app, async () => {
    await app.fill(box, date, { fixedDate: true, note: `Clearing Date ${date}` });
    await app.press('Enter', { target: box });
  }, 8);
}


test('Bank reconciliation Enter on an entry opens the voucher in detail / edit view',
  { tag: ['@TC_CACC_234', '@p3', '@banking', '@reconciliation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_234', createsData: true });
  const bank = os.freshName('QA_Bank_C234');
  const exp = os.freshName('QA_Exp_C234');
  const today = os.todayDash();
  const d = new Date();
  const first = `01-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  const amount = '#txt-drAmount-0';
  /** Is the amount of line 1 editable after a click on its cell? */
  const editable = async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Amount cell of line 1' });
    await app.sleep(1);
    return app.page.locator(amount).isEditable().catch(() => false);
  };
  await app.useCompany(os.COMPANY);
  const sent = await blockSends(app);
  await createLedger(app, bank, 'Bank', 'Bank Accounts');
  await createLedger(app, exp, 'Indirect', 'Indirect Expenses');
  await payment(app, bank, exp, 234);
  let before = '';

  await test.step(`1. Open Banking > Bank Reconciliation, select ${bank} (QA_Bank_1) and the period.`, async () => {
    await reco(app, bank, first, today);
    before = await rowText(app, '234.00');
    expect(before, 'the QA_ payment is listed').not.toBe('');
  });

  await test.step('2. Highlight the QA_ payment row and press Enter.', async () => {
    await app.click(`xpath=(${rowXp('234.00')}//div[@col-id])[1]`, { note: 'Payment row' });
    await app.press('Enter', { note: 'Enter' });
    await app.sleep(4);
    await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]').waitFor({ timeout: 15000 });
  });

  await test.step('3. Look whether the fields are editable.', async () => {
    await app.screenshot('TC_CACC_234_detail');
    expect(await editable(), 'The voucher opens read-only (detail view) first').toBe(false);
    expect(await os.seen(app, 'Payment Voucher'), 'no title bar (reconciliation mode)').toBe(false);
  });

  await test.step('4-5. Press F3 / click Modify. Look at the fields again; press Esc without saving.', async () => {
    await app.press('F3', { note: 'F3 Modify' });
    await app.sleep(2);
    await app.screenshot('TC_CACC_234_modify');
    expect(await editable(), 'After Modify the fields become editable').toBe(true);
    await app.press('Escape', { note: 'Esc without saving' });
    await app.sleep(2);
    if (await app.page.locator(YES).count()) await app.click(YES, { insideModal: true, note: 'Leave without saving: Yes' });
    await app.sleep(3);
  });

  await test.step('(expected) Esc returns to the reconciliation list unchanged.', async () => {
    await app.assertText('Reconciliation', { note: 'back on the reconciliation list' });
    expect(await rowText(app, '234.00'), 'the row is unchanged').toBe(before);
  });

  await test.step('(clean-up) Delete the test payment', async () => {
    await deleteVoucher(app, 'Payment', exp, '234.00');
  });

  await os.home(app);
  expect(await sent(), 'no bank / payment / SMS / WhatsApp / e-mail call was made').toEqual([]);
});
