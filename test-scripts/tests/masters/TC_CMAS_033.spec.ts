// TC_CMAS_033: Ledger Default Search By? decides the list search field   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Setting: Control Room 'Ledger Default Search By?' (select#ddl200; options Name, Code, Mobile, D.L. No., Address, GSTIN,
// Search In All) = Name, then 'D.L. No.' (the sheet's example); the fixture puts the old value back.
// Test data the script makes itself: ledger QA_Search_By_CMAS_033_<time> with D.L. No. QADL<ddHHmmss>, created on the
// Ledger Master form (Licence Info D.L. No. #txtDLNo, KB accounts.yaml); deleted at the end.
// List behaviour (e2e_specs/masters.md, live 08-Oct-2026): the search moves the matching rows to the top, so "the search
// matches" is checked as: the test ledger is the first row. The search box is found by its placeholder (it may name the
// field chosen in the setting).
// NOT seen live: #txtDLNo on Create Party of this company (Licence Info tab), the placeholder text per setting.
// Destructive: creates one ledger (deleted at the end); one setting is changed and put back by the fixture.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ------------------------------------------------------------------------------------------------ local steps: ledger

const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

/** Dashboard, then Master > Accounts Master > Ledger (Alt+L): the 'Ledger Master' list. */
async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
}

/** Type the name in the list's search box (the matching rows move to the top: e2e_specs/masters.md). */
async function search(app: App, name: string): Promise<void> {
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
}

/** Ledger list -> search -> click the row -> its Edit/F3 icon: 'Modify Party' is open (as testData.openLedgerEdit, live 15-Dec-2026). */
async function openModify(app: App, name: string): Promise<void> {
  await ledgerList(app);
  await search(app, name);
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Select the row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', name, { note: `Modify Party is ${name}` });
}

/** F10 on the open ledger form; returns the toasts seen (waits up to 8 s for the first one). */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save / Update' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** Text of the selected option of a <select>. */
async function selectedText(app: App, sel: string): Promise<string> {
  return ((await app.page.locator(sel).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return s.options[s.selectedIndex]?.text || '';
  }).catch(() => '')) || '').trim();
}

/** Clean-up: delete the ledger when it is listed (row Delete icon -> Confirmation Yes). */
async function deleteLedger(app: App, name: string): Promise<void> {
  await ledgerList(app);
  await search(app, name);
  if (!(await app.page.locator(`xpath=${ROW(name)}`).count())) return;
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete');
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

const LIST_SEARCH = 'xpath=(//input[not(ancestor::ngb-modal-window)][contains(@placeholder,"Search") or contains(@placeholder,"search") or contains(@placeholder,"D.L") or @id="SearchBox"])[1]';
const FIRST = 'xpath=(//div[@role="row"][@row-index="0"]//div[@col-id="LedgerName"])[1]';

test('Ledger Default Search By? decides the list search field → Name: part of the name finds the ledger → D.L. No.: log in again, the search box names D.L. No. and a D.L. No. finds the ledger',
  { tag: ['@TC_CMAS_033', '@p3', '@masters', '@ledger', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_033', createsData: true });
  const name = os.freshName('QA_Search_By_CMAS_033');
  const dl = os.freshName('QADL').replace('_', '');

  try {
    await test.step('1. With Name: open Master > Accounts Master > Ledger and type part of a ledger name', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Ledger Default Search By? = Name');
      await createLedgerWithDl(app, name, dl);   // precondition data: a ledger with a known D.L. No.
      await ledgerList(app);
      await app.fill(LIST_SEARCH, name.slice(0, -3), { note: `Search part of the name: ${name.slice(0, -3)}` });
      await app.sleep(3);
    });

    await test.step('2. Read the result', async () => {
      const first = ((await app.page.locator(FIRST).first().innerText().catch(() => '')) || '').trim();
      halt(app);
      await app.screenshot('TC_CMAS_033_name');
      expect(first, 'With Name: the list search matches the ledger name').toBe(name);
    });

    await test.step('3. Change the setting to another option; log in again', async () => {
      await os.home(app);
      await app.setSetting('Ledger Default Search By? = D.L. No.');
      await app.relogin({ note: 'Log in again' });
      await app.sleep(3);
    });

    await test.step('4. Open the Ledger list; read the search placeholder; type a value of that field', async () => {
      await ledgerList(app);
      const ph = (await app.page.locator(LIST_SEARCH).first().getAttribute('placeholder').catch(() => '')) || '';
      await app.note(`Search placeholder with D.L. No.: '${ph}'`);   // read, as the step says (the sheet expects nothing of it)
      await app.fill(LIST_SEARCH, dl, { note: `Search the D.L. No. ${dl}` });
      await app.sleep(3);
      const first = ((await app.page.locator(FIRST).first().innerText().catch(() => '')) || '').trim();
      halt(app);
      await app.screenshot('TC_CMAS_033');
      expect(first, 'The list search matches the field chosen in the setting (the D.L. No. finds the ledger)').toBe(name);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteLedger(app, name);
      await os.home(app);
    });
  }
});

/** Ledger Master > Create/F2: name, Sundry Debtors, Station Others, a mobile and the D.L. No.; F10 -> saved. */
async function createLedgerWithDl(app: App, name: string, dl: string): Promise<void> {
  await ledgerList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (default)' });
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  await app.fill('#txtMobile', newMobile(), { note: 'Mobile' });
  if (!(await app.page.locator('#txtDLNo:visible').count())) {
    await app.click('xpath=(//*[self::a or self::button][contains(normalize-space(),"Licence Info")])[1]', { note: 'Licence Info tab' });
    await app.sleep(1);
  }
  await app.fill('#txtDLNo', dl, { note: `D.L. No. ${dl}` });
  const said = await f10(app);
  halt(app);
  expect(said, `precondition: ${name} is saved`).toMatch(/Record Saved Successfully/i);
  await os.home(app);
}
