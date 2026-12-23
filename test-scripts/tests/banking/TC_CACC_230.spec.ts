// TC_CACC_230: Cancel Cheque needs a valid reason   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Code KB banking.md 'Cheque Management' (Cancel Cheque asks 'Enter Valid reason');
// CancelChequeTemplate cancelCheque.template.ts:47-85; POST chequebook/reusecancelcheque; statuses voucher-flow.md 9.
// Company: QA GST Billing General (os.COMPANY). Control Room 'Cheque book management' (4038) = Yes (ensureSetting; put back).
// Test data the script makes itself: bank ledger QA_Bank_C230_<time> (QA_Bank_1, fake Account No) with the QA cheque book
// 000001-000010, and expense ledger QA_Exp_C230_<time> for the payment line whose cheque picker is opened.
// TODO live: the leaves grid of a book, the Cancel Cheque button, the reason window (its box and confirm button) and the
// payment's cheque picker (Space in Inst. No assumed).
// Destructive: creates ledgers and a cheque book; leaf 000005 is cancelled (left so; nothing else uses the new bank).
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
/** Banking > Cheque Management (title 'Cheque Book Management'; ChequeBookComponent /chequebook). */
async function chequeManagement(app: App): Promise<void> {
  await sideMenu(app, 'Banking', 'Cheque Management');
  await app.waitText('Cheque Book Management');
  await app.sleep(3);
}

/** Cheque Management > Create: Receiving Date, Bank, Cheque From, Cheque To (Total Cheques follows), Save.
 *  TODO live: the Create button and the modal's controls (ids of AddChequeBookComponent, backend/knowledge/accounts.yaml). */
async function createChequeBook(app: App, bank: string, from: string, to: string, received = os.todayDash()): Promise<void> {
  await chequeManagement(app);
  await app.click('xpath=(//button[contains(normalize-space(),"Create")])[1]', { note: 'Create' });
  await app.waitText('Cheque Book');
  await app.sleep(2);
  const f = (id: string) => `xpath=(//ngb-modal-window//*[@id="${id}" or @formcontrolname="${id}"])[1]`;
  await app.press('Control+a', { target: f('ReceivingDate') });
  await app.fill(f('ReceivingDate'), received, { insideModal: true, fixedDate: true, note: `Receiving Date ${received}` });
  await app.select(f('BankLedgerLinkid'), bank, { insideModal: true, note: `Bank ${bank}` });
  await app.fill(f('ChequeFrom'), from, { insideModal: true, note: `Cheque From ${from}` });
  await app.fill(f('ChequeTo'), to, { insideModal: true, note: `Cheque To ${to}` });
  await app.press('Tab', { target: f('ChequeTo') });
  await app.sleep(1);
  const total = Number(to) - Number(from) + 1;
  await app.assertValue(f('TotalCheque'), total, { note: `Total Cheques ${total}` });
  const s = await said(app, async () => {
    await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[1]', { insideModal: true, note: 'Save' });
  });
  expect(s, `the cheque book ${from}-${to} of ${bank} is saved`).toMatch(/success|saved/i);
  await os.home(app);
}

/** Cheque Management: open the book of `bank` that starts at `from` (its leaves are listed). TODO live: Enter / double click. */
async function openLeaves(app: App, bank: string, from: string): Promise<void> {
  await chequeManagement(app);
  await app.dblclick(`${rowWith(bank, from)}`, { note: `Book ${from} of ${bank}` });
  await app.sleep(3);
}

/** Status of leaf `leaf` in the open book (Available, Regular, Pdc, Advance, Cancelled, Outdated, Dishonored). */
async function leafStatus(app: App, leaf: string): Promise<string> {
  const row = app.page.locator(`xpath=(//*[self::div[@role="row"] or self::tr][.//*[normalize-space()="${leaf}"]])[last()]`);
  expect(await row.count(), `leaf ${leaf} is listed`).toBeGreaterThan(0);
  const text = (await row.innerText()).replace(/\s+/g, ' ');
  await app.note(`Leaf ${leaf}: ${text}`);
  return (text.match(/Available|Regular|Pdc|Advance|Cancell?ed|Outdated|Dishono?u?red|TempUsed/i) || [''])[0];
}

/** New Payment with mode `bank` and line 1 `account`, Inst. Type Cheque; Space in Inst. No opens the cheque picker:
 *  returns its text, then Esc and the payment is left unsaved. TODO live: the picker key (Space assumed). */
async function chequePicker(app: App, bank: string, account: string): Promise<string> {
  await newPayment(app, bank, account, 1);
  await cell(app, 'instype', 0, 'Cheque', { select: true });
  await cell(app, 'insno', 0, '');
  await app.press('Space', { target: '#txt-insno-0', note: 'Open the cheque picker' });
  await app.page.locator(`${MODAL}:visible`).last().waitFor({ timeout: 8000 });
  await app.sleep(1.5);
  const text = (await app.page.locator(`${MODAL}:visible`).last().innerText()).replace(/\s+/g, ' ');
  await app.note(`Cheque picker: ${text.slice(0, 300)}`);
  await app.press('Escape', { note: 'Esc' });
  await os.home(app);
  return text;
}

const CONFIRM = 'xpath=((//ngb-modal-window)[last()]//button[normalize-space()="Ok" or normalize-space()="OK" or normalize-space()="Yes" or normalize-space()="Save" or normalize-space()="Confirm"])[1]';
const REASON = 'xpath=((//ngb-modal-window)[last()]//*[self::textarea or self::input[not(@type="checkbox") and not(@type="hidden")]])[1]';

test('Cancel Cheque needs a valid reason',
  { tag: ['@TC_CACC_230', '@p2', '@banking', '@cheque', '@negative'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_230', createsData: true });
  const bank = os.freshName('QA_Bank_C230');
  const exp = os.freshName('QA_Exp_C230');
  await app.useCompany(os.COMPANY);
  const sent = await blockSends(app);
  await app.ensureSetting('Cheque book management = Yes');
  await createLedger(app, bank, 'Bank', 'Bank Accounts');
  await createLedger(app, exp, 'Indirect', 'Indirect Expenses');
  await createChequeBook(app, bank, '000001', '000010');

  await test.step("1. Open Banking > Cheque Management and open the QA_ book's leaves.", async () => {
    await openLeaves(app, bank, '000001');
    expect(await leafStatus(app, '000005'), 'leaf 000005 is Available').toMatch(/Available/i);
  });

  await test.step('2. Select an Available leaf (e.g. 000005) and click Cancel Cheque.', async () => {
    await app.click(`xpath=(//*[self::div[@role="row"] or self::tr][.//*[normalize-space()="000005"]])[last()]//*[self::input[@type="checkbox"] or @col-id][1]`, { note: 'Select leaf 000005' });
    await app.click('xpath=(//button[contains(normalize-space(),"Cancel Cheque")])[1]', { note: 'Cancel Cheque' });
    await app.page.locator(`${MODAL}:visible`).last().waitFor({ timeout: 8000 });
    await app.sleep(1);
  });

  await test.step('3-4. Leave the reason empty and confirm. Read the message.', async () => {
    const s = await said(app, async () => { await app.click(CONFIRM, { insideModal: true, note: 'Confirm with an empty reason' }); }, 4);
    await app.note(`Empty reason: ${s || '(no message)'}`);
    await app.screenshot('TC_CACC_230_empty');
    expect(s, "Empty reason: message 'Enter Valid reason'").toMatch(/Enter Valid reason/i);
  });

  await test.step("5. Enter reason 'QA test cancel' and confirm.", async () => {
    await app.fill(REASON, 'QA test cancel', { insideModal: true, note: 'Reason' });
    const s = await said(app, async () => { await app.click(CONFIRM, { insideModal: true, note: 'Confirm' }); });
    await app.note(`Cancel with a reason: ${s || '(no message)'}`);
  });

  await test.step('6. Look at the leaf status.', async () => {
    await openLeaves(app, bank, '000001');
    await app.screenshot('TC_CACC_230_status');
    expect(await leafStatus(app, '000005'), 'With a reason the leaf status becomes Cancelled').toMatch(/Cancell?ed/i);
  });

  await test.step(`7. Open Accounting Trans. > Payment with mode ${bank} (QA_Bank_1) and open the cheque picker; press Esc.`, async () => {
    const picker = await chequePicker(app, bank, exp);
    expect(picker, 'the picker lists the book (e.g. 000004)').toContain('000004');
    expect(picker, '000005 is not offered in the payment cheque picker').not.toContain('000005');
  });

  await os.home(app);
  expect(await sent(), 'no bank / payment / SMS / WhatsApp / e-mail call was made').toEqual([]);
});
