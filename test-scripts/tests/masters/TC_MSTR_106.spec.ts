// TC_MSTR_106: Customer linked to Cash Account for cash billing, or to a named ledger for credit billing   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh each run):
//   - the debtor ledger QA_Debtor_MSTR_106_<time> (Sundry Debtors, Station Others, a new mobile) in place of the shared
//     QA_Party_Debtor of the sheet, so its outstanding and ledger report hold only this test's bill;
//   - customers QA_CashC_MSTR_106_<time> (Ledger Cash Account) and QA_CrC_MSTR_106_<time> (Ledger = the debtor), each with
//     a new 10-digit mobile;
//   - the sheet's item QA_Item_GST12 is made by lib/testData.ensureItem when the company does not have it (its stock is a
//     precondition of the sheet: a bill the app refuses for stock is reported BLOCKED by the runner).
// Expected (sheet): the first bill posts to Cash Account; the second posts to the debtor and raises its outstanding; each
// bill appears only in the matching ledger report.
// Setting: "Customer & Patient Master" = Yes (QA baseline No): set, and put back to No by the fixture after the test.
// Screens: Customer list by the side-menu search (masters/TC_CMAS_124, passed); 'Create Customer' #txtMobileNo / #txtName /
// F10 and, on the bill, the customer mobile box + Space -> 'Customer List' -> search -> Enter (sales/TC_GRBI_046, passed);
// the customer's Ledger box is found by its label and picked from its drop-down (not seen live yet). Sale bill save, Bill
// No., outstanding: lib/outstandingSteps (live 11-Dec-2026). Ledger report: double click in the Ledger Master list
// (backend/knowledge/e2e_specs/ledger-report.md, col-id VoucherNo; the whole financial year, which holds today).
// Company: QA Billing General (sheet).
// Destructive: creates a ledger, two customers and two sale bills (1 pc each) in the QA company; they stay (the sheet
// has no delete step).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Billing General';
const ITEM = 'QA_Item_GST12';
const MODAL = 'ngb-modal-window';
const MOBILE = '[formcontrolname="patientMobileNo"]';
const PARTY_BOX = '[formcontrolname="ledgerName"]';
const SEARCH = 'input[placeholder="Search here.."]';
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
const BOX = (label: string) => `xpath=(//*[normalize-space(text())="${label}" or normalize-space(text())="${label} *" or normalize-space(text())="${label}*"]/following::input[not(@type="hidden")][1])[last()]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const mob = (p: string) => `${p}${Date.now().toString().slice(-9)}`;

test('Customer linked to Cash Account for cash billing, or to a named ledger for credit billing → bill of the Cash customer posts to Cash Account; bill of the credit customer posts to its ledger and raises its outstanding; each bill only in its ledger report',
  { tag: ['@TC_MSTR_106', '@p2', '@masters', '@customer'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_106', createsData: true });
  const debtor = os.freshName('QA_Debtor_MSTR_106');
  const cashC = os.freshName('QA_CashC_MSTR_106');
  const crC = os.freshName('QA_CrC_MSTR_106');
  const cashMob = mob('9');
  const crMob = mob('8');
  let bill1 = '';
  let bill2 = '';
  let value2 = 0;

  await app.useCompany(COMPANY);
  await app.setSetting('Customer & Patient Master = Yes');
  await td.ensureItem(app, ITEM);
  // the debtor ledger of the credit customer (the sheet's QA_Party_Debtor, made fresh)
  await ledgerList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.fill('#txtlegername', debtor, { note: `Party Name ${debtor}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  await app.fill('#ddlstation', 'Others', { note: 'Station' });
  await app.sleep(2);
  await app.click(OPTION('Others'), { note: 'Station Others' });
  await app.fill('#txtMobile', mob('7'), { note: 'Mobile' });
  const made = await f10(app);
  halt(app);
  expect(made, `precondition: the ledger ${debtor} is saved`).toMatch(/Record Saved Successfully/i);

  await test.step('1. Create customer QA-<run>-CashC with Ledger = Cash Account (Master > Other Master > Customer, F2, Save)', async () => {
    const said = await newCustomer(app, cashC, cashMob, null);
    halt(app);
    expect(said, `${cashC} is saved`).toMatch(/success/i);
  });

  await test.step('2. Create customer QA-<run>-CrC with Ledger = QA_Party_Debtor; Save', async () => {
    const said = await newCustomer(app, crC, crMob, debtor);
    halt(app);
    expect(said, `${crC} is saved`).toMatch(/success/i);
  });

  await test.step('3. Open Sale > Bill, pick customer QA-<run>-CashC, add QA_Item_GST12 qty 1, save (F10)', async () => {
    const r = await billFor(app, cashMob, cashC);
    bill1 = r.no;
    halt(app);
    expect(r.party, 'the first bill (Cash customer) is on Cash Account').toMatch(/^Cash Account$/i);
  });

  await test.step('4. New Sale > Bill, pick customer QA-<run>-CrC, add QA_Item_GST12 qty 1, save', async () => {
    const r = await billFor(app, crMob, crC);
    bill2 = r.no;
    value2 = r.value;
    halt(app);
    expect(r.party, `the second bill (credit customer) is on ${debtor}`).toBe(debtor);
    expect(value2, 'the second bill has a value').toBeGreaterThan(0);
  });

  await test.step('5. Open the ledger report of Cash Account and of QA_Party_Debtor for today', async () => {
    const cash = await reportVouchers(app, 'Cash Account', [bill1, bill2]);
    const deb = await reportVouchers(app, debtor, [bill1, bill2]);
    halt(app);
    expect(cash.has(bill1), `the first bill ${bill1} posts to Cash Account (in its ledger report)`).toBe(true);
    expect(cash.has(bill2), `the second bill ${bill2} is not in the Cash Account ledger report`).toBe(false);
    expect(deb.has(bill2), `the second bill ${bill2} posts to ${debtor} (in its ledger report)`).toBe(true);
    expect(deb.has(bill1), `the first bill ${bill1} is not in the ${debtor} ledger report`).toBe(false);
    const os2 = await os.outstanding(app, debtor, 'TC_MSTR_106_outstanding');
    const row = os2.rows.find((r) => r.BillNo === bill2);
    expect(row, `the second bill raises the outstanding of ${debtor}`).toBeTruthy();
    expect(row!.Outstanding, 'by the bill value').toBe(value2);
    await os.home(app);
  });
});

// ------------------------------------------------------------------------------------------------ local steps

/** Dashboard, then Master > Accounts Master > Ledger (Alt+L): the 'Ledger Master' list. */
async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
}

/** F10 on the open form; returns the toasts seen (waits up to 8 s for the first one). */
async function f10(app: App, target?: string): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save', ...(target ? { target } : {}) });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** Master > Other Master > Customer -> F2 -> mobile, name, Ledger (null = keep Cash Account) -> Save. Returns the toasts. */
async function newCustomer(app: App, name: string, mobile: string, ledger: string | null): Promise<string> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Customer', { insideModal: true, note: 'Menu search: Customer' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Other Master / Customer"]', { insideModal: true, note: 'Master > Other Master > Customer' });
  await app.waitText('Customer');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Customer');
  await app.sleep(2);
  await app.fill('#txtMobileNo', mobile, { note: `Mobile No. ${mobile}` });
  await app.press('Tab', { target: '#txtMobileNo' });
  await app.fill('#txtName', name, { note: `Name ${name}` });
  if (ledger) {
    await app.click(BOX('Ledger'), { note: 'Ledger' });
    await app.press('Control+a', { target: BOX('Ledger') });
    await app.fill(BOX('Ledger'), ledger, { note: `Ledger ${ledger}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//*[(@role="option" or self::li or self::button or @role="gridcell")][normalize-space()="${ledger}"])[last()]`, { note: `Pick ${ledger}` });
    await app.sleep(1.5);
    await app.assertValue(BOX('Ledger'), ledger, { note: `Ledger is ${ledger}` });
  } else {
    halt(app);
    const kept = (await app.page.locator(BOX('Ledger')).inputValue().catch(() => '')).trim();
    expect(kept, 'Ledger = Cash Account (the default, kept)').toMatch(/^Cash Account$/i);
  }
  return f10(app, '#txtName');
}

/** Sale > Bill: the customer picked by mobile (Space -> Customer List), QA_Item_GST12 qty 1, saved. */
async function billFor(app: App, mobile: string, customer: string): Promise<{ no: string; party: string; value: number }> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  await app.waitText('Invoice Value');
  await app.sleep(4);
  if (await os.seen(app, 'Select Party')) {
    // the bill asks a party first: Cash Account; picking the customer below sets the customer's own ledger
    await app.fill(`xpath=//${MODAL}//input[@id="SearchBox"]`, 'Cash Account', { insideModal: true, note: 'Search Cash Account' });
    await app.sleep(2.5);
    await app.click(`xpath=(//${MODAL}//div[@role="gridcell"][normalize-space()="Cash Account"])[1]`, { insideModal: true, note: 'Cash Account' });
    await app.press('Enter', { note: 'Take Cash Account' });
    await app.sleep(2.5);
  }
  await app.click(MOBILE, { note: 'Customer Mobile' });
  await app.press('Space', { target: MOBILE, note: 'Customer List' });
  await app.waitText('Customer List');
  await app.sleep(1.5);
  await app.fill('input#SearchBox', mobile, { insideModal: true, note: `Search ${mobile}` });
  await app.sleep(2.5);
  await app.press('Enter', { target: 'input#SearchBox', note: `Pick ${customer}` });
  await app.sleep(3);
  await app.assertValue('[formcontrolname="PatientName"]', customer, { note: `Customer ${customer} on the bill` });
  halt(app);
  const party = (await app.page.locator(PARTY_BOX).first().inputValue()).trim();
  await app.note(`Bill party after picking ${customer}: '${party}'`);
  // line 1: QA_Item_GST12, qty 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
  await app.sleep(3);
  await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true, note: `Row ${ITEM}` });
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.sleep(3);
  if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', 1, { note: 'Qty 1' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true, note: 'Keep the rate' });
  await app.sleep(1.5);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const value = os.num(await app.page.locator('xpath=//div[contains(@class,"bill-value-text")]').first().innerText().catch(() => '0'));
  await os.saveBill(app);
  return { no, party, value };
}

/** Ledger report of `ledger` (double click in the Ledger Master list): which of `bills` are in it as Sale vouchers (Vch/Bill No.). */
async function reportVouchers(app: App, ledger: string, bills: string[]): Promise<Set<string>> {
  await ledgerList(app);
  await app.fill(SEARCH, ledger, { note: `Search ${ledger}` });
  await app.sleep(3);
  await app.dblclick(`xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${ledger}"])[1]`, { note: `Ledger report of ${ledger}` });
  halt(app);
  await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 });
  await app.sleep(5);
  // the grid draws only the rows in view: scroll it to the end and collect every voucher number
  const seen = await app.page.evaluate(async () => {
    const out = new Set<string>();
    // only sale bills count: another voucher type may carry the same number
    const grab = () => document.querySelectorAll('[role=row]').forEach((r) => {
      const no = ((r.querySelector('[col-id="VoucherNo"]') as HTMLElement | null)?.innerText || '').trim();
      const type = ((r.querySelector('[col-id="VoucherType"]') as HTMLElement | null)?.innerText || '').trim();
      if (no && /sale/i.test(type) && !/return/i.test(type)) out.add(no.split(/\s+/)[0]);
    });
    const v = document.querySelector('.ag-body-viewport') as HTMLElement | null;
    grab();
    for (let y = 0; v && y <= v.scrollHeight && y < 400000; y += 400) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 150)); grab(); }
    return [...out];
  });
  const found = new Set(bills.filter((b) => seen.includes(b)));
  await app.screenshot(`TC_MSTR_106_ledger_${ledger.slice(0, 20)}`);
  await app.note(`Ledger report of ${ledger}: ${seen.length} voucher numbers; of ${JSON.stringify(bills)} found ${JSON.stringify([...found])}`);
  await os.home(app);
  return found;
}
