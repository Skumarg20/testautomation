// TC_MSTR_077: Save a ledger without an account group   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself: the unique name QA_NoGrp_MSTR_077_<time> (the sheet's QA-<run>-NoGrp) and a new
// 10-digit mobile per run (the sheet's 9876500004 would be in use after the first run).
// Expected (sheet): save is refused - a warning toast and/or the Account Group box turns red (ng-invalid); the ledger is
// not listed.
// Screens (backend/knowledge/e2e_specs/masters.md, seen live 08-Oct-2026; masters/TC_MSTR_079 passed): Alt+L Ledger Master,
// F2 'Create Party', #txtlegername, #drpAccountGroup (typeahead, default Sundry Debtors), #ddlstation (typeahead, listbox >
// option), #txtMobile; toasts .notifier__notification. The list search moves matches to the top, it does not filter.
// Company: QA Billing General (sheet).
// Destructive: no data is kept (the save is expected to be refused; a ledger saved by mistake is deleted at the end).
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

test('Save a ledger without an account group → Create Party with the Account Group emptied → F10 → save refused (warning and/or red Account Group) → not listed',
  { tag: ['@TC_MSTR_077', '@p2', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_077', createsData: true });
  const name = os.freshName('QA_NoGrp_MSTR_077');
  let said = '';

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step('2. Open Master > Accounts Master > Ledger', async () => {
      await ledgerList(app);
    });

    await test.step('3. The "Ledger Master" list opens; press F2 (or click "Create/F2")', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
    });

    await test.step('4. Party Name: QA-<run>-NoGrp', async () => {
      await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
    });

    await test.step('5. Account Group: clear the default Sundry Debtors so the field is empty', async () => {
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'the default group is Sundry Debtors' });
      await app.click('#drpAccountGroup', { note: 'Account Group' });
      await app.press('Control+a', { target: '#drpAccountGroup' });
      await app.press('Backspace', { target: '#drpAccountGroup', note: 'clear it (Backspace: Delete is a row delete on list screens)' });
      await app.sleep(1);
    });

    await test.step('6. Fill Station Others and Mobile 9876500004', async () => {
      await app.fill('#ddlstation', 'Others', { note: 'Station' });
      await app.sleep(2);
      await app.click(OPTION('Others'), { note: 'Station Others' });
      await app.fill('#txtMobile', newMobile(), { note: 'Mobile (a new number each run)' });
      await app.assertValue('#drpAccountGroup', '', { note: 'Account Group is still empty' });
    });

    await test.step('7. Press F10', async () => {
      said = await f10(app);
    });

    await test.step('8. Look at the message and the Account Group field', async () => {
      halt(app);
      const red = await app.page.locator('#drpAccountGroup').evaluate((e) => e.classList.contains('ng-invalid')).catch(() => false);
      await app.screenshot('TC_MSTR_077_after_f10');
      await app.note(`After F10: toasts '${said || '(none)'}'; Account Group ng-invalid = ${red}`);
      expect(said, 'the save is refused: no "Record Saved Successfully"').not.toMatch(/Saved Successfully/i);
      expect(/warning|invalid|required|account\s*group|select/i.test(said) || red,
        'a warning toast and/or the Account Group field turns red (ng-invalid)').toBe(true);
      // QUESTION: the wording of the warning for a missing account group is not known (sheet: UNVERIFIED); any warning toast counts.
    });

    await test.step('9. Press Esc and search the name in the list', async () => {
      await os.home(app);   // Esc + "Are you sure you want to close?" Yes, then the dashboard
      await ledgerList(app);
      await search(app, name);
      halt(app);
      expect(await rowsNamed(app, name), `${name} is not listed`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      // only when the app saved it anyway (a defect): remove it so nothing is left behind
      await os.home(app);
      await ledgerList(app);
      await search(app, name);
      if (await rowsNamed(app, name)) await deleteListed(app, name);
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

async function search(app: App, name: string): Promise<void> {
  await app.fill(SEARCH, name.trim(), { note: `Search ${name.trim()}` });
  await app.sleep(3);
}

/** Rows of the open list whose Ledger Name is `name` (letter case ignored). */
async function rowsNamed(app: App, name: string): Promise<number> {
  return app.page.evaluate((n) => [...document.querySelectorAll('[role=row] [col-id="LedgerName"]')]
    .filter((c) => !c.closest('.ag-header') && ((c as HTMLElement).innerText || '').trim().toLowerCase() === n.toLowerCase()).length,
  name.trim()).catch(() => 0);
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
