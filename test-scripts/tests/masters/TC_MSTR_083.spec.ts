// TC_MSTR_083: Delete a ledger that has no transactions   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): it used an Indirect Expenses ledger; the sheet's case is a party ledger.
// Test data the script makes itself: a fresh party ledger QA_Del_MSTR_083_<time> (the sheet's QA-<run>-Del: Sundry Debtors,
// Station Others, a new mobile, no opening balance, no transactions).
// Expected (sheet): dialog "Confirmation" with "Are you sure you want to delete the selected Record?"; toast "Record Deleted
// Successfully."; the ledger is no longer listed.
// Screens and texts: backend/knowledge/e2e_specs/masters.md plan ML-10 (seen live 08-Oct-2026).
// Company: QA Billing General (sheet).
// Destructive: creates one ledger and deletes it (the case itself).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
const MODAL = 'ngb-modal-window';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

test('Delete a ledger that has no transactions → fresh ledger → Delete → "Are you sure you want to delete the selected Record?" → Yes → "Record Deleted Successfully." → not listed',
  { tag: ['@TC_MSTR_083', '@p2', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_083', createsData: true });
  const name = os.freshName('QA_Del_MSTR_083');
  let said = '';

  try {
    // precondition: a fresh ledger with no transactions and no opening balance
    await app.useCompany(COMPANY);
    await ledgerList(app);
    await app.press('F2', { note: 'Create/F2' });
    await app.waitText('Create Party');
    await app.sleep(3);
    await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
    await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (default)' });
    await app.fill('#ddlstation', 'Others', { note: 'Station' });
    await app.sleep(2);
    await app.click(OPTION('Others'), { note: 'Station Others' });
    await app.fill('#txtMobile', newMobile(), { note: 'Mobile' });
    const made = await f10(app);
    halt(app);
    expect(made, `precondition: ${name} is saved`).toMatch(/Record Saved Successfully/i);

    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await ledgerList(app);
    });

    await test.step('2. Search QA-<run>-Del', async () => {
      await search(app, name);
      halt(app);
      expect(await rowsNamed(app, name), `${name} is listed`).toBe(1);
    });

    await test.step('3. Click the "Delete" icon on its row', async () => {
      await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
      await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
    });

    await test.step('4. In the "Confirmation" dialog read the text, then click Yes (#btnYes)', async () => {
      await app.waitText('Are you sure you want to delete the selected Record?');
      halt(app);
      const text = ((await app.page.locator(`${MODAL}:visible`).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
      await app.note(`Dialog: ${text}`);
      expect(text, 'dialog "Confirmation"').toMatch(/Confirmation/);
      expect(text, 'dialog text "Are you sure you want to delete the selected Record?"').toMatch(/Are you sure you want to delete the selected Record\?/);
      const toasts = os.watchToasts(app);
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes (#btnYes)' });
      for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
      await app.page.waitForTimeout(800);
      said = await toasts();
    });

    await test.step('5. Read the toast; search the name again', async () => {
      halt(app);
      await app.screenshot('TC_MSTR_083_deleted');
      expect(said, 'toast "Record Deleted Successfully."').toMatch(/Record Deleted Successfully\./i);
      await ledgerList(app);
      await search(app, name);
      halt(app);
      expect(await rowsNamed(app, name), `${name} is no longer listed`).toBe(0);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await ledgerList(app);
      await search(app, name);
      if (await rowsNamed(app, name)) {
        await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
        await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Clean-up: delete ${name}` });
        await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
        await app.sleep(3);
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
