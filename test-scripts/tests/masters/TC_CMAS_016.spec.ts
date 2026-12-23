// TC_CMAS_016: Parent Ledger Required = Yes shows a Parent Ledger field on Create Ledger   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Setting: Control Room 'Parent Ledger Required' (select#ddl4596) = Yes, then No; the fixture puts the old value back.
// jira MBC-16210 / MBC-16482: the Parent Ledger option is shown only when the setting is on.
// Test data: none (nothing is saved; every toast of the test is collected and must hold no save message).
// The 'Parent Ledger' field is found by its label text (no id in the sources); the same locator is shown with Yes and
// absent with No, so the No check is proven by the Yes check.
// Destructive: no data; one setting is changed and put back by the fixture.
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

const PARENT = 'xpath=//*[not(self::option)][starts-with(normalize-space(text()),"Parent Ledger")]';

test('Parent Ledger Required = Yes shows a Parent Ledger field on Create Ledger → Yes: Create Ledger (Sundry Debtors) shows Parent Ledger → Esc → No: it is hidden → nothing saved',
  { tag: ['@TC_CMAS_016', '@p3', '@masters', '@ledger', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_016', createsData: false });
  let toasts: () => Promise<string> = async () => '';
  let seen = '';

  try {
    await test.step('1. Set Parent Ledger Required = Yes; log in again', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Parent Ledger Required = Yes');
      await app.relogin({ note: 'Log in again' });
      await app.sleep(3);
      toasts = os.watchToasts(app);   // from here on every toast is kept (the check 'nothing is saved')
    });

    await test.step("2. Open Master > Accounts Master > Ledger (window 'Ledger Master' list opens)", async () => {
      await ledgerList(app);
    });

    await test.step('3. Press F2 (or click Create); the Create Ledger / Create Party form opens on General Info', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
    });

    await test.step("4. In Account Group pick 'Sundry Debtors'; look for a 'Parent Ledger' field", async () => {
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (the default of Create Party)' });
      await app.screenshot('TC_CMAS_016_yes');
      await app.assertVisible(PARENT, { note: 'With Yes: a Parent Ledger field is visible on Create Ledger' });
    });

    await test.step('5. Press Esc without saving', async () => {
      await os.home(app);   // Esc + "Are you sure you want to close?" Yes
      seen = await toasts();
    });

    await test.step('6. Set Parent Ledger Required = No; log in again', async () => {
      await app.setSetting('Parent Ledger Required = No');
      await app.relogin({ note: 'Log in again' });
      await app.sleep(3);
      toasts = os.watchToasts(app);   // the page was loaded again: watch the toasts afresh
    });

    await test.step("7. Open Ledger > F2 and look for 'Parent Ledger'", async () => {
      await ledgerList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
      await app.assertVisible('#txtlegername', { note: 'the form is drawn' });
      halt(app);
      await app.screenshot('TC_CMAS_016_no');
      expect(await app.page.locator(`${PARENT} >> visible=true`).count(), 'With No: the Parent Ledger field is hidden').toBe(0);
      const said = `${seen} | ${await toasts()}`;
      expect(said, 'Nothing is saved (no save toast during the test)').not.toMatch(/Saved Successfully|Updated Successfully/i);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
