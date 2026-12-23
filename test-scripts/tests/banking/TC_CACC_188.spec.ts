// TC_CACC_188: Bank reconciliation through CSV via API mode   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Jira MBC-17562; system-kb banking.md (BankStatementAutoComponent: Excel Mode / API Mode).
// Company: QA GST Billing General (os.COMPANY).
// Test data the script makes itself: bank ledger QA_Bank_C188_<time> (QA_Bank_1, fake Account No 1234567890), which is
// not an integrated bank.
// Safety (sheet: "Do not connect a real bank account"): no bank is connected; every bank / payment-gateway / SMS / e-mail
// call is aborted, and the test asserts that none was even attempted ("No data is fetched").
// QUESTION: the supported banks and the message are not documented (sheet: UNVERIFIED); the message is checked as one
// saying API Mode is not available / not configured / not integrated for this bank.
// TODO live: the filter window (bank select, Ok) and the 'API Mode' control.
// Not destructive (only the bank ledger is created).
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

test('Bank reconciliation through CSV via API mode',
  { tag: ['@TC_CACC_188', '@p3', '@banking', '@import'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_188', createsData: true });
  const bank = os.freshName('QA_Bank_C188');
  await app.useCompany(os.COMPANY);
  const sent = await blockSends(app);
  await createLedger(app, bank, 'Bank', 'Bank Accounts');
  let answer = '';

  await test.step(`1. Open Banking > Online Reconciliation and select ${bank} (QA_Bank_1)`, async () => {
    await os.home(app);
    await app.goto('/banking/BankStatementAuto');
    await app.sleep(4);
    await app.select('xpath=((//ngb-modal-window)[last()]//select)[1]', bank, { insideModal: true, note: `Bank ${bank}` });
    await app.click('xpath=((//ngb-modal-window)[last()]//button[normalize-space()="Ok" or normalize-space()="OK"])[1]', { insideModal: true, note: 'Ok' });
    await app.sleep(4);
  });

  await test.step('2. Look at the mode options', async () => {
    await app.screenshot('TC_CACC_188_modes');
    await app.assertText('Excel Mode', { note: 'mode Excel Mode' });
    await app.assertText('API Mode', { note: 'mode API Mode' });
  });

  await test.step('3-4. Click "API Mode"; read the message / what opens', async () => {
    answer = await said(app, async () => { await app.clickText('API Mode', { note: 'API Mode' }); }, 6);
    await app.note(`API Mode for ${bank}: ${answer || '(no message)'}`);
    await app.screenshot('TC_CACC_188_api');
    expect(answer, 'for QA_Bank_1 a message says API Mode is not available / not configured')
      .toMatch(/not\s+(available|configured|integrated|supported|enabled)|unavailable|integrat|configure/i);
    expect(answer, 'no error toast').not.toMatch(/error|exception|failed|went wrong/i);
  });

  await test.step('5. Press Esc', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
  });

  await os.home(app);
  expect(await sent(), 'No data is fetched: no bank / payment / SMS / WhatsApp / e-mail call was attempted').toEqual([]);
});
