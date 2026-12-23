// TC_MSTR_081: Create a second ledger with the same name as an existing one   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself: the existing ledger of the precondition, QA_Cust_MSTR_081_<time> (the sheet's
// QA-<run>-Cust), made and saved first; new 10-digit mobiles per run (the sheet's 9876500007 would be in use).
// Expected (sheet): error toast "Ledger Already Exists!" for the same name, the same toast for the upper-case name (the
// check is case-blind), still exactly one ledger with that name.
// Setting: Control Room "Ledger Name Duplicate allowed?" = No (QA baseline); ensured, put back by the fixture if changed.
// Screens and toasts: backend/knowledge/e2e_specs/masters.md plans ML-6 / ML-7 (seen live 08-Oct-2026: after Save the form
// stays on 'Create Party' with empty fields; error toast "Ledger Already Exists!").
// Company: QA Billing General (sheet).
// Destructive: creates one ledger; it is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

test('Create a second ledger with the same name as an existing one → "Ledger Already Exists!" for the same name and for the upper-case name → still one ledger',
  { tag: ['@TC_MSTR_081', '@p2', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_081', createsData: true });
  const name = os.freshName('QA_Cust_MSTR_081');

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Ledger Name Duplicate allowed? = No');
      // precondition: "A ledger QA-<run>-Cust exists" - made now
      await ledgerList(app);
      await createForm(app);
      await partyFields(app, name);
      const said = await f10(app);
      halt(app);
      expect(said, `precondition: ${name} is saved`).toMatch(/Record Saved Successfully/i);
    });

    await test.step('2. Open Master > Accounts Master > Ledger', async () => {
      await ledgerList(app);
    });

    await test.step('3. The "Ledger Master" list opens; press F2 (or click "Create/F2")', async () => {
      await createForm(app);
    });

    await test.step('4. Party Name: type exactly QA-<run>-Cust', async () => {
      await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
    });

    await test.step('5. Account Group Sundry Debtors; Station Others; Mobile 9876500007', async () => {
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (default)' });
      await stationOthers(app);
      await app.fill('#txtMobile', newMobile(), { note: 'Mobile (a new number each run)' });
    });

    await test.step('6. Press F10 and read the toast', async () => {
      const said = await f10(app);
      halt(app);
      await app.screenshot('TC_MSTR_081_same_name');
      expect(said, 'error toast "Ledger Already Exists!" for the same name').toMatch(/Ledger Already Exists!/i);
      expect(said, 'the same name is not saved').not.toMatch(/Saved Successfully/i);
    });

    await test.step('7. Change the name to QA-<RUN>-CUST (upper case) and press F10 again', async () => {
      await app.click('#txtlegername', { note: 'Party Name' });
      await app.press('Control+a', { target: '#txtlegername' });
      await app.fill('#txtlegername', name.toUpperCase(), { note: `Party Name ${name.toUpperCase()}` });
      const said = await f10(app);
      halt(app);
      await app.screenshot('TC_MSTR_081_upper_case');
      expect(said, 'the same toast "Ledger Already Exists!" for the upper-case name (check is case-blind)').toMatch(/Ledger Already Exists!/i);
      expect(said, 'the upper-case name is not saved').not.toMatch(/Saved Successfully/i);
    });

    await test.step('8. Press Esc; search the name and count rows', async () => {
      await os.home(app);   // Esc + "Are you sure you want to close?" Yes
      await ledgerList(app);
      await search(app, name);
      halt(app);
      expect(await rowsNamed(app, name), `still exactly one ledger named ${name} (any letter case)`).toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await ledgerList(app);
      await search(app, name);
      for (let i = 0; i < 3 && (await rowsNamed(app, name)); i++) {
        await deleteListed(app, (await namesLike(app, name))[0] || name);
        await search(app, name);
      }
      await os.home(app);
    });
  }
});

// ------------------------------------------------------------------------------------------------ local steps

/** Dashboard, then Master > Accounts Master > Ledger (Alt+L): the 'Ledger Master' list. */
async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
}

async function createForm(app: App): Promise<void> {
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(3);
}

async function stationOthers(app: App): Promise<void> {
  await app.fill('#ddlstation', 'Others', { note: 'Station' });
  await app.sleep(2);
  await app.click(OPTION('Others'), { note: 'Station Others' });
}

/** Name, Sundry Debtors (default), Station Others, a new mobile. */
async function partyFields(app: App, name: string): Promise<void> {
  await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (default)' });
  await stationOthers(app);
  await app.fill('#txtMobile', newMobile(), { note: 'Mobile' });
}

async function search(app: App, name: string): Promise<void> {
  await app.fill(SEARCH, name.trim(), { note: `Search ${name.trim()}` });
  await app.sleep(3);
}

/** Ledger Names in the open list equal to `name` with any letter case. */
async function namesLike(app: App, name: string): Promise<string[]> {
  return app.page.evaluate((n) => [...document.querySelectorAll('[role=row] [col-id="LedgerName"]')]
    .filter((c) => !c.closest('.ag-header'))
    .map((c) => ((c as HTMLElement).innerText || '').trim())
    .filter((t) => t.toLowerCase() === n.toLowerCase()), name.trim()).catch(() => [] as string[]);
}

async function rowsNamed(app: App, name: string): Promise<number> {
  return (await namesLike(app, name)).length;
}

/** F10 on the open form; returns the toasts seen (waits up to 8 s for the first one). */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** In the open list (searched): the row's Delete icon -> Confirmation Yes. */
async function deleteListed(app: App, name: string): Promise<void> {
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}
