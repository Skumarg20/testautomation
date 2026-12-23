// TC_CACC_181: Opening BR entry records an uncleared cheque from before the books start   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Careportal 296936 (keys D, B Feed opening details, C, E, U; Opening BR fields); API
// BankReconciliation/OpeningBankReconcilation (dbo.OpeningBankReconcilation).
// Company: QA GST Billing General (os.COMPANY; books 01-04-2026 to 31-03-2027 as the sheet).
// Test data the script makes itself: bank ledger QA_Bank_C181_<time> (QA_Bank_1, fake Account No) and its opening cheque
// 777001 of 2500 issued 25-03-2026 (the sheet's values; a fresh bank so no earlier opening entry mixes in).
// Clearing date in April: 10-04-2026.
// TODO live: the Opening BR window's controls are found by their labels (Date, Account, Trans. Type, Inst. Type,
// Inst. No., Inst. Date, Amount, Remark) - never seen live.
// Destructive: writes an opening reconciliation row and its clearing date for the new bank (left in the QA company).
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


/** A control of the open window that follows the label `label` (input or select). */
const inWin = (label: string, tag = 'input') =>
  `xpath=((//ngb-modal-window)[last()]//*[normalize-space(text())="${label}"]/following::${tag}[1])[1]`;

test('Opening BR entry records an uncleared cheque from before the books start',
  { tag: ['@TC_CACC_181', '@p2', '@banking', '@reconciliation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_181', createsData: true });
  const bank = os.freshName('QA_Bank_C181');
  const d = new Date();
  const first = `01-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  const today = os.todayDash();
  await app.useCompany(os.COMPANY);
  const sent = await blockSends(app);
  await createLedger(app, bank, 'Bank', 'Bank Accounts');

  await test.step(`1-3. Open Accounting Trans. > Bank Reconciliation; Select Bank: ${bank} (QA_Bank_1); From / To: keep the current month, click into To and press Enter (the list loads only on Enter in To)`, async () => {
    await reco(app, bank, first, today);
  });

  await test.step('4. Press B (Feed opening details / Opening BR)', async () => {
    await app.press('B', { note: 'B: Feed opening details' });
    await app.page.locator(`${MODAL}:visible`).last().waitFor({ timeout: 10000 });
    await app.sleep(2);
  });

  await test.step(`5. Date: 25-03-2026; Account: ${bank} (QA_Bank_1)`, async () => {
    await setDate(app, inWin('Date'), '25-03-2026', 'Date');
    await app.select(inWin('Account', 'select'), bank, { insideModal: true, note: `Account ${bank}` });
  });

  await test.step('6. Trans. Type: Issues; Inst. Type: Cheque; Inst. No.: 777001; Inst. Date: 25-03-2026; Amount: 2500; Remark: QA opening cheque', async () => {
    await app.select(inWin('Trans. Type', 'select'), 'Issues', { insideModal: true, note: 'Trans. Type Issues' });
    await app.select(inWin('Inst. Type', 'select'), 'Cheque', { insideModal: true, note: 'Inst. Type Cheque' });
    await app.fill(inWin('Inst. No.'), '777001', { insideModal: true, note: 'Inst. No. 777001' });
    await setDate(app, inWin('Inst. Date'), '25-03-2026', 'Inst. Date');
    await app.fill(inWin('Amount'), '2500', { insideModal: true, note: 'Amount 2500' });
    await app.fill(inWin('Remark'), 'QA opening cheque', { insideModal: true, note: 'Remark' });
  });

  await test.step('7. Click Save', async () => {
    const s = await said(app, async () => {
      await app.click('xpath=((//ngb-modal-window)[last()]//button[normalize-space()="Save"])[1]', { insideModal: true, note: 'Save' });
    });
    await app.note(`Opening BR save: ${s || '(no message)'}`);
    expect(s, 'The opening cheque is saved').toMatch(/success/i);
    await app.press('Escape', { optional: true, ifText: 'Opening', note: 'Close the window' });
  });

  await test.step('8. Reload (Enter in To) and press U', async () => {
    await reco(app, bank, first, today);
    await app.press('U', { note: 'U: Un-cleared Entry' });
    await app.sleep(3);
    await app.screenshot('TC_CACC_181_uncleared');
    const r = await rowText(app, '777001');
    expect(r, `the opening cheque is listed un-cleared for ${bank}`).not.toBe('');
    expect(r, 'with 2,500 as an issue').toMatch(/2,500\.00/);
    expect(r, 'dated 25-03-2026').toContain('25-03-2026');
  });

  await test.step('9. Type a Clearing Date in April on the row and press Enter', async () => {
    const s = await clearRow(app, '777001', '10-04-2026');
    await app.note(`Clearing the opening cheque: ${s || '(no message)'}`);
    expect(s, 'Clearing it later gives "Record Updated Successfully."').toMatch(/Record Updated Successfully/i);
    await app.press('E', { note: 'E: Cleared Entry' });
    await app.sleep(3);
    expect(await rowText(app, '777001'), 'it moves to Cleared Entry').toContain('10-04-2026');
  });

  await os.home(app);
  expect(await sent(), 'no bank / payment / SMS / WhatsApp / e-mail call was made').toEqual([]);
});
