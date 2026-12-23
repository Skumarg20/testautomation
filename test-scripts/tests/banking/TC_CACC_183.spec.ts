// TC_CACC_183: Bank Reconciliation filter asks bank, account no. and From / To dates   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). OneDrive Bank_Reconcilation_v1.0#1 (SELECT BANK, BANK ACCOUNT NO., DATE From / To,
// Cancel, Ok); screen BankStatementAutoComponent (/banking/BankStatementAuto).
// Company: QA GST Billing General (os.COMPANY).
// Test data the script makes itself: bank ledger QA_Bank_C183_<time> (QA_Bank_1) with the fake Account No 1234567890.
// QUESTION: the sheet does not know which web screen shows this filter (UNVERIFIED); step 1 allows Banking > Online
// Reconciliation, which is the screen with an Ok / Cancel filter (Bank Reconciliation loads on Enter in To), so it is used
// (opened by its route; the menu caption 'Onilne Reconciliation' is unverified). Grid captions 'Ledger in Margbooks' /
// 'Statement as per Bank' from TC_CACC_184 / system-kb banking.md.
// Safety: no bank is connected; bank / payment calls are aborted and the test asserts none was sent.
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

const win = (label: string, tag = 'input') =>
  `xpath=((//ngb-modal-window)[last()]//*[contains(translate(normalize-space(text()),"abcdefghijklmnopqrstuvwxyz","ABCDEFGHIJKLMNOPQRSTUVWXYZ"),"${label}")]/following::${tag}[1])[1]`;

/** Open Online Reconciliation (its filter window opens). */
async function openOnline(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/banking/BankStatementAuto');
  await app.sleep(4);
  await app.page.locator(`${MODAL}:visible`).last().waitFor({ timeout: 10000 });
}

test('Bank Reconciliation filter asks bank, account no. and From / To dates',
  { tag: ['@TC_CACC_183', '@p3', '@banking', '@reconciliation', '@filter'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_183', createsData: true });
  const bank = os.freshName('QA_Bank_C183');
  const d = new Date();
  const first = `01-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  const today = os.todayDash();
  await app.useCompany(os.COMPANY);
  const sent = await blockSends(app);
  await createLedger(app, bank, 'Bank', 'Bank Accounts');
  // the grids' data calls (BankReconciliation/GetData, Ledger/ListTransaction, bank statement) prove a load
  const loads: string[] = [];
  const onReq = (r: { url(): string }) => { if (/BankReconciliation|ListTransaction|BankStatement|GetData/i.test(r.url())) loads.push(r.url()); };
  app.page.on('request', onReq);

  await test.step('1. Open Accounting Trans. > Bank Reconciliation (or Banking > Online Reconciliation)', async () => {
    await openOnline(app);
  });

  await test.step('2. Read the filter window fields', async () => {
    const t = (await om.windowsText(app)).toUpperCase();
    await app.note(`Filter window: ${t.slice(0, 300)}`);
    await app.screenshot('TC_CACC_183_filter');
    for (const w of ['SELECT BANK', 'BANK ACCOUNT NO', 'DATE', 'FROM', 'TO', 'CANCEL', 'OK']) expect(t, `Filter shows ${w}`).toContain(w);
  });

  await test.step(`3. Select Bank: ${bank} (QA_Bank_1) and look at Bank Account No.`, async () => {
    await app.select(win('SELECT BANK', 'select'), bank, { insideModal: true, note: `Bank ${bank}` });
    await app.sleep(2);
    await app.assertValue(win('BANK ACCOUNT NO'), ACCOUNT_NO, { note: "Account No. fills from the bank's ledger" });
  });

  await test.step(`4. Date From: ${first}, To: today; click Ok`, async () => {
    await setDate(app, win('FROM'), first, 'From');
    await setDate(app, win('TO'), today, 'To');
    loads.length = 0;
    await app.click('xpath=((//ngb-modal-window)[last()]//button[normalize-space()="Ok" or normalize-space()="OK"])[1]', { insideModal: true, note: 'Ok' });
    await app.sleep(5);
    await app.screenshot('TC_CACC_183_loaded');
    expect(await om.windowsText(app), 'the filter window is closed').toBe('');
    await app.assertText('Ledger in Margbooks', { note: 'Ok loads the Ledger grid' });
    await app.assertText('Statement as per Bank', { note: 'Ok loads the Statement grid' });
    expect(loads.length, 'Ok loads the grids for the range (a data call is made)').toBeGreaterThan(0);
  });

  await test.step('5. Open the filter again and click Cancel', async () => {
    await openOnline(app);
    loads.length = 0;
    await app.click('xpath=((//ngb-modal-window)[last()]//button[normalize-space()="Cancel"])[1]', { insideModal: true, note: 'Cancel' });
    await app.sleep(3);
    expect(await om.windowsText(app), 'Cancel closes the window').toBe('');
    expect(loads, 'Cancel loads nothing (no data call)').toEqual([]);
  });

  app.page.off('request', onReq);
  await os.home(app);
  expect(await sent(), 'no bank / payment / SMS / WhatsApp / e-mail call was made').toEqual([]);
});
