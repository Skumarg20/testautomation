// TC_CACC_179: A cleared PDC cannot be modified or deleted   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB open-questions.md Q9 / api_rules.yaml: the cleared-PDC rule is checked only in the browser.
// Company: QA GST Billing General (os.COMPANY). Control Room 'PDC Management System' = Yes (ensureSetting; put back).
// Test data the script makes itself (fresh names): bank ledger QA_Bank_C179_<time> (QA_Bank_1, fake Account No), debtor
// QA_Party_C179_<time>, a PDC receipt of 500 by cheque 179001 dated today, deposited on a pay-in slip into the bank and
// cleared today in Bank Reconciliation.
// QUESTION: the refusal messages are not documented (sheet: UNVERIFIED, "record the message"): any message is recorded and
// the proof is that the amount stays 500 and the PDC stays listed.
// TODO live: PDC list (menu P.D.Cheques /Cash), Pay In Slip and Bank Reconciliation controls (never seen live).
// Destructive: creates ledgers, a PDC receipt, a posted slip and a clearing date (left in the QA company). The delete is
// expected to be refused.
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
/** Accounting Trans. > P.D.Cheques /Cash (receipt, 63) or P.D.Cheques Payment (payment, 62), then F2.
 *  KB route /transaction/voucher/pdc-<kind>/<62|63> (backend/knowledge/accounts.yaml); TODO live: list or entry first. */
async function newPdc(app: App, kind: 'receipt' | 'payment'): Promise<void> {
  await sideMenu(app, 'Accounting Trans', kind === 'receipt' ? 'P.D.Cheques /Cash' : 'P.D.Cheques Payment');
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]').waitFor({ timeout: 15000 });
}

/** Entry date of the open voucher (TODO live: id as the Journal's txtEntryDate). */
async function entryDate(app: App, date: string): Promise<void> {
  await setDate(app, 'input[id^="txtEntryDate"]', date, 'Entry Date');
}

/** The Bank detail window of a PDC cheque receipt (LedgerBankSelectionComponent): party bank and branch, OK.
 *  TODO live: its boxes (first = bank, second = branch assumed) and its OK button. Fake test values only. */
async function bankDetail(app: App, bank = 'QA Test Bank', branch = 'QA Test Branch'): Promise<void> {
  await app.page.locator(`${MODAL}:visible`).last().waitFor({ timeout: 10000 });
  const box = (n: number) => `xpath=((//ngb-modal-window)[last()]//input[not(@type="hidden") and not(@type="checkbox")])[${n}]`;
  await app.fill(box(1), bank, { insideModal: true, note: `Party bank ${bank}` });
  await app.fill(box(2), branch, { insideModal: true, note: `Party branch ${branch}` });
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok" or normalize-space()="OK" or normalize-space()="Save"]', { insideModal: true, note: 'OK' });
  await app.sleep(2);
}

/** Close a Bill Adjustment window of a party with no bills: Reference Type Advance, Save (as TC_CACC_119). */
async function adjustAsAdvance(app: App): Promise<void> {
  if (!(await os.seen(app, 'Bill Adjustment'))) return;
  await app.select('#drpRefType', 'Advance', { insideModal: true, optional: true, note: "Reference Type 'Advance'" });
  await app.sleep(1);
  await os.adjSave(app, 'Yes');
}

/** P.D.Cheques /Cash receipt by cheque: party, Inst. Type Cheque, Inst. No, Inst. Date, Amount (Credit), bank detail, F10. */
async function pdcReceipt(app: App, party: string, amount: number, chq: string, chqDate: string, date?: string): Promise<void> {
  await newPdc(app, 'receipt');
  if (date) await entryDate(app, date);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
  await pickLedger(app, party);
  await cell(app, 'instype', 0, 'Cheque', { select: true });
  await cell(app, 'insno', 0, chq);
  await cell(app, 'insdate', 0, chqDate, { date: true });
  await digits(app, '#txt-crAmount-0', amount);
  await app.press('Enter', { target: '#txt-crAmount-0', note: `Amount ${amount}` });
  await app.sleep(3);
  await adjustAsAdvance(app);
  await bankDetail(app);
  const s = await f10(app, 'the PDC receipt');
  expect(s, `the PDC receipt of ${amount} is saved`).toMatch(/Successfully/i);
  await os.home(app);
}

/** P.D.Cheques Payment by cheque from `bank` to `account`: leaf `chq` dated `chqDate`, Debit `amount`, F10. */
async function pdcPayment(app: App, bank: string, account: string, amount: number, chq: string, chqDate: string): Promise<void> {
  await newPdc(app, 'payment');
  await setMode(app, bank);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
  await pickLedger(app, account);
  await cell(app, 'instype', 0, 'Cheque', { select: true });
  await cell(app, 'insno', 0, chq);
  await app.press('Tab', { target: '#txt-insno-0' });
  await cell(app, 'insdate', 0, chqDate, { date: true });
  await digits(app, '#txt-drAmount-0', amount);
  await app.press('Enter', { target: '#txt-drAmount-0', note: `Amount ${amount}` });
  await app.sleep(3);
  await adjustAsAdvance(app);
  const s = await f10(app, 'the PDC payment');
  expect(s, `the PDC payment of ${amount} is saved`).toMatch(/Successfully/i);
  await os.home(app);
}
/** The action button of Pay In Slip / Cheque Clearance (payslip.create.component.ts:278-287: Post / Un-Post / Clear). */
const ACTION = 'xpath=(//button[normalize-space()="Post" or normalize-space()="Un-Post" or normalize-space()="Clear"])[1]';

/** Accounting Trans. > PDC Cheque > Pay in Slip > Create (/transaction/pdc/receipt/63) or Cheque Clearance
 *  (/transaction/pdc/payment/62): dates and bank. Fields DepositDate, UpToDate, BankLedgerLinkid (KB; TODO live). */
async function openSlip(app: App, kind: 'receipt' | 'payment', bank: string, upto: string, deposit?: string): Promise<void> {
  await os.home(app);
  await app.goto(kind === 'receipt' ? '/transaction/pdc/receipt/63' : '/transaction/pdc/payment/62');
  await app.waitText(kind === 'receipt' ? 'Pay In Slip' : 'Cheque Clearance');
  await app.sleep(3);
  if (deposit) await setDate(app, fld('DepositDate'), deposit, 'Deposit Date');
  await setDate(app, fld('UpToDate'), upto, kind === 'receipt' ? 'Upto' : 'To');
  await app.select(fld('BankLedgerLinkid'), bank, { note: `Bank ${bank}` });
  await app.sleep(4);
}

/** Tick the grid row that holds `text` (party name or cheque no.). */
async function tick(app: App, ...texts: string[]): Promise<void> {
  await app.click(`xpath=(${rowXp(...texts)}//input[@type="checkbox"])[1]`, { note: `Tick ${texts.join(' ')}` });
  await app.sleep(1);
}

async function caption(app: App): Promise<string> {
  return (await app.page.locator(ACTION).innerText()).trim();
}

/** Click the action button and answer Yes on the confirmation; returns what the app said. */
async function act(app: App): Promise<string> {
  return said(app, async () => {
    await app.click(ACTION, { note: 'Action button' });
    await app.sleep(1.5);
    if (await app.page.locator(YES).count()) await app.click(YES, { insideModal: true, note: 'Confirmation: Yes' });
  }, 10);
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


/** P.D.Cheques /Cash list -> the PDC of `party` -> Enter (detail view). */
async function openPdcOf(app: App, party: string): Promise<void> {
  await sideMenu(app, 'Accounting Trans', 'P.D.Cheques /Cash');
  await app.sleep(2);
  await app.click(`xpath=(${rowXp(party)}//div[@col-id])[1]`, { note: `PDC of ${party}` });
  await app.press('Enter', { note: 'Open it' });
  await app.sleep(4);
}

test('A cleared PDC cannot be modified or deleted',
  { tag: ['@TC_CACC_179', '@p2', '@banking', '@pdc', '@negative'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_179', createsData: true });
  const bank = os.freshName('QA_Bank_C179');
  const party = os.freshName('QA_Party_C179');
  const today = os.todayDash();
  await app.useCompany(os.COMPANY);
  const sent = await blockSends(app);
  await app.ensureSetting('PDC Management System = Yes');
  await createLedger(app, bank, 'Bank', 'Bank Accounts');
  await om.newParty(app, party);
  await pdcReceipt(app, party, 500, '179001', today);
  // precondition: deposited through Pay in Slip and cleared in Bank Reconciliation
  await openSlip(app, 'receipt', bank, today, today);
  await tick(app, party, '179001');
  expect(await act(app), 'the pay-in slip is posted').toMatch(/success/i);
  await reco(app, bank, today, today);
  expect(await clearRow(app, '179001', today), 'the cheque is cleared').toMatch(/Record Updated Successfully/i);

  await test.step('1. Open Accounting Trans. > P.D.Cheques /Cash list and find the cleared PDC', async () => {
    await sideMenu(app, 'Accounting Trans', 'P.D.Cheques /Cash');
    expect(await rowText(app, party), 'the cleared PDC is listed').toContain('500.00');
  });

  await test.step('2-3. Open it, press F3 (Modify), change Amount, press F10; read the message', async () => {
    await openPdcOf(app, party);
    const s = await said(app, async () => {
      await app.press('F3', { note: 'F3 Modify' });
      await app.sleep(2);
      if (await app.page.locator('#txt-crAmount-0').isEditable().catch(() => false)) {
        await digits(app, '#txt-crAmount-0', 900);
        await app.press('Enter', { target: '#txt-crAmount-0' });
        await app.sleep(1);
        await app.press('F10', { note: 'F10' });
      }
    }, 8);
    await app.note(`Modify of the cleared PDC: ${s || '(no message)'}`);
    await app.screenshot('TC_CACC_179_modify');
    expect(s, 'Modify is refused (no update)').not.toMatch(/Updated Successfully|Saved Successfully/i);
    expect(s, 'Modify is refused with a message (recorded)').not.toBe('');
    await os.home(app);
    expect(await (async () => { await sideMenu(app, 'Accounting Trans', 'P.D.Cheques /Cash'); return rowText(app, party); })(),
      'amount unchanged (500.00)').toContain('500.00');
  });

  await test.step('4-5. Open it again, click "Del Delete" and answer Yes; read the message', async () => {
    await openPdcOf(app, party);
    const s = await said(app, async () => {
      await app.click('role=button:Del Delete', { note: 'Del Delete' });
      await app.sleep(1.5);
      if (await app.page.locator(YES).count()) await app.click(YES, { insideModal: true, note: 'Yes' });
    }, 8);
    await app.note(`Delete of the cleared PDC: ${s || '(no message)'}`);
    await app.screenshot('TC_CACC_179_delete');
    expect(s, 'Delete is refused').not.toMatch(/Deleted Successfully/i);
    await os.home(app);
    await sideMenu(app, 'Accounting Trans', 'P.D.Cheques /Cash');
    expect(await rowText(app, party), 'the PDC stays listed').toContain('500.00');
  });

  await test.step('(expected) Bank Reconciliation still shows the clearing date', async () => {
    await reco(app, bank, today, today);
    await app.press('E', { note: 'E: Cleared Entry' });
    await app.sleep(3);
    const r = await rowText(app, '179001');
    expect(r, 'the cheque is in Cleared Entry with its clearing date').toContain(today);
  });

  await os.home(app);
  expect(await sent(), 'no bank / payment / SMS / WhatsApp / e-mail call was made').toEqual([]);
});
