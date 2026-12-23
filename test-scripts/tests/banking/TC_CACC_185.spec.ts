// TC_CACC_185: Statement import rejects a file that is not an allowed Excel type   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Screen BankStatementAutoComponent (/banking/BankStatementAuto; onExcelFileSelected,
// allowedExcelExtensions, importMappedExcelStatement).
// Company: QA GST Billing General (os.COMPANY).
// Test data the script makes itself: bank ledger QA_Bank_C185_<time> (QA_Bank_1, fake Account No) and two small files
// written in the test's output folder: qa_statement.pdf and qa_statement.txt (dummy content, no real statement).
// QUESTION: allowedExcelExtensions and the message text are not in the KB (sheet: UNVERIFIED); the message is checked as
// one about the file / type / Excel format.
// TODO live: the filter window (bank select, Ok) and the 'Excel Mode' control; the file is given to the page's
// input[type=file] (Playwright setInputFiles, no OS dialog).
// Safety: no bank is connected; bank / payment calls are aborted and the test asserts none was sent.
// Not destructive (only the bank ledger is created; nothing may be imported).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'fs';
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

/** Choose `file` in the Excel Mode file box; returns what the app said. */
async function choose(app: App, file: string): Promise<string> {
  return said(app, async () => {
    await app.page.locator('input[type="file"]').first().setInputFiles(file);
    await app.note(`Chosen ${file}`);
  }, 6);
}

test('Statement import rejects a file that is not an allowed Excel type',
  { tag: ['@TC_CACC_185', '@p2', '@banking', '@import', '@negative'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_185', createsData: true });
  const bank = os.freshName('QA_Bank_C185');
  const pdf = app.testInfo.outputPath('qa_statement.pdf');
  const txt = app.testInfo.outputPath('qa_statement.txt');
  fs.writeFileSync(pdf, '%PDF-1.4\n% QA dummy file, not a bank statement\n%%EOF\n');
  fs.writeFileSync(txt, 'QA dummy file, not a bank statement\n');
  await app.useCompany(os.COMPANY);
  const sent = await blockSends(app);
  await createLedger(app, bank, 'Bank', 'Bank Accounts');
  const imports: string[] = [];
  const onReq = (r: { url(): string }) => { if (/import|upload|Statement.*(Save|Insert)/i.test(r.url())) imports.push(r.url()); };
  app.page.on('request', onReq);

  await test.step(`1. Open Banking > Online Reconciliation, Bank ${bank} (QA_Bank_1), Excel Mode`, async () => {
    await os.home(app);
    await app.goto('/banking/BankStatementAuto');
    await app.sleep(4);
    await app.select('xpath=((//ngb-modal-window)[last()]//select)[1]', bank, { insideModal: true, note: `Bank ${bank}` });
    await app.click('xpath=((//ngb-modal-window)[last()]//button[normalize-space()="Ok" or normalize-space()="OK"])[1]', { insideModal: true, note: 'Ok' });
    await app.sleep(4);
    await app.clickText('Excel Mode', { note: 'Excel Mode' });
    await app.sleep(2);
  });

  await test.step('2-3. Choose the .pdf file; read the message', async () => {
    const s = await choose(app, pdf);
    await app.note(`.pdf: ${s || '(no message)'}`);
    await app.screenshot('TC_CACC_185_pdf');
    expect(s, 'the .pdf is refused with a message about the file type').toMatch(/file|type|format|excel|xls|extension/i);
    expect(s, 'no mapping popup opens').not.toMatch(/Reference column|Additional column|Map/i);
    await app.click(YES, { insideModal: true, optional: true, note: 'OK on the message' });
  });

  await test.step('4-5. Choose the .txt file; read the message and look at the grid', async () => {
    const s = await choose(app, txt);
    await app.note(`.txt: ${s || '(no message)'}`);
    await app.screenshot('TC_CACC_185_txt');
    expect(s, 'the .txt is refused with a message about the file type').toMatch(/file|type|format|excel|xls|extension/i);
    expect(s, 'no mapping popup opens').not.toMatch(/Reference column|Additional column|Map/i);
    await app.click(YES, { insideModal: true, optional: true, note: 'OK on the message' });
    const rows = await app.page.locator('xpath=//div[@role="row" and @row-index]').count();
    expect(rows, 'no rows are imported (the grids stay empty for the new bank)').toBe(0);
    expect(imports, 'no import call was made').toEqual([]);
  });

  app.page.off('request', onReq);
  await os.home(app);
  expect(await sent(), 'no bank / payment / SMS / WhatsApp / e-mail call was made').toEqual([]);
});
