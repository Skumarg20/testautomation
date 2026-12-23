// TC_CMAS_015: Station Required? = No hides Station on the ledger form   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY), as the other
// converted ledger cases.
// Setting: Control Room 'Station Required?' = No first, then Yes (select#ddl4172); the fixture puts the old value back.
// Test data the script makes itself: the ledger QA_NoStation_CMAS_015_<time> (the sheet's QA_NoStation), deleted at the end.
// Data note: the QA company has 'Mobile Number Mandatory in Ledger' = Yes (e2e_specs/masters.md: no mobile -> "Invalid
// Mobile1"), so the ledger gets a mobile too; the sheet's step only names Ledger Name and Account Group.
// Screens: Ledger Master list / 'Create Party' / #ddlstation / toast 'Record Saved Successfully' (e2e_specs/masters.md,
// seen live 08-Oct-2026).
// Destructive: creates one ledger (deleted at the end) and changes one setting (put back by the fixture).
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

test('Station Required? = No hides Station on the ledger form → Station Required? = No → Create Party has no Station field → QA_NoStation saves → Station Required? = Yes, log in again → the Station drop-down is shown',
  { tag: ['@TC_CMAS_015', '@p2', '@masters', '@ledger', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_015', createsData: true });
  const name = os.freshName('QA_NoStation_CMAS_015');

  try {
    await test.step("1. Open Master > Accounts Master > Ledger (window 'Ledger Master' list opens)", async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Station Required? = No');   // precondition: 'Station Required?' = No first
      await ledgerList(app);
    });

    await test.step('2. Press F2 (or click Create); the Create Ledger / Create Party form opens on General Info', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
    });

    await test.step('3. (Setting = No) Look for a Station field on General Info', async () => {
      await app.assertVisible('#txtlegername', { note: 'the form is drawn (Ledger Name is there)' });
      halt(app);
      await app.screenshot('TC_CMAS_015_no');
      expect(await app.page.locator('#ddlstation:visible').count(), 'With No: no Station field on the form').toBe(0);
    });

    await test.step("4. Type Ledger Name QA_NoStation, Account Group 'Sundry Debtors'; press F10", async () => {
      await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (default)' });
      await app.fill('#txtMobile', newMobile(), { optional: true, note: 'Mobile (mandatory in the QA company, see the data note)' });
      const said = await f10(app);
      halt(app);
      expect(said, "With No: QA_NoStation saves ('Record Saved Successfully')").toMatch(/Record Saved Successfully/i);
      await os.home(app);
      await ledgerList(app);
      await search(app, name);
      await app.assertVisible(`xpath=${ROW(name)}`, { note: `${name} is in the Ledger Master list` });
    });

    await test.step('5. Set Station Required? = Yes; log in again', async () => {
      await os.home(app);
      await app.setSetting('Station Required? = Yes');
      await app.relogin({ note: 'Log in again' });
      await app.sleep(3);
    });

    await test.step('6. Open Ledger > F2 again and look for Station', async () => {
      await ledgerList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
      await app.screenshot('TC_CMAS_015_yes');
      await app.assertVisible('#ddlstation', { note: 'With Yes: the Station drop-down is shown on the form' });
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteLedger(app, name);
      await os.home(app);
    });
  }
});
