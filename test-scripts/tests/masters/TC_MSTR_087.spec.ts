// TC_MSTR_087: Double submit: press Save twice quickly, or refresh mid-save   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: QA_Dbl_MSTR_087_<time> (the sheet's QA-<run>-Dbl) and, for the refresh try, a new
// name QA_Rfr_MSTR_087_<time>; a new 10-digit mobile for each (the sheet's 9876500008 would be in use after a run).
// Expected (sheet): only one ledger row with each name; no half-saved or duplicate record.
// How "very quickly" is done: the two F10 presses go straight to the keyboard one after the other (no wait between them);
// the refresh is a page reload right after F10 (page.reload; the browser F5).
// Half-saved check: each row found is opened with Edit/F3 and must still have its Station Others and its mobile.
// Settings (QA baseline): "Station Required?" = Yes, "Ledger Name Duplicate allowed?" = No; ensured, put back if changed.
// Company: QA Billing General (sheet).
// Destructive: creates up to two ledgers; both are deleted at the end.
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

test('Double submit: press Save twice quickly, or refresh mid-save → F10 F10 / F10 + refresh → one ledger row per name, nothing half-saved',
  { tag: ['@TC_MSTR_087', '@p2', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_087', createsData: true });
  const name = os.freshName('QA_Dbl_MSTR_087');
  const name2 = os.freshName('QA_Rfr_MSTR_087');
  const mob1 = newMobile();
  const mob2 = `8${Date.now().toString().slice(-9)}`;

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Station Required? = Yes');
      await app.ensureSetting('Ledger Name Duplicate allowed? = No');
    });

    await test.step('2. Open Master > Accounts Master > Ledger', async () => {
      await ledgerList(app);
    });

    await test.step('3. The "Ledger Master" list opens; press F2 (or click "Create/F2")', async () => {
      await createForm(app);
    });

    await test.step('4. Fill Party Name QA-<run>-Dbl, Sundry Debtors, Station Others, Mobile 9876500008', async () => {
      await fields(app, name, mob1);
    });

    await test.step('5. Press F10 twice very quickly (or double-click Save)', async () => {
      halt(app);
      await app.page.locator('#txtMobile').focus();
      await app.page.keyboard.press('F10');
      await app.page.keyboard.press('F10');
      await app.note('F10 pressed twice with no wait between');
      await app.sleep(5);
      await app.screenshot('TC_MSTR_087_double_f10');
    });

    await test.step('6. Press Esc; search the name and count rows', async () => {
      await ledgerList(app);   // Esc + "Are you sure you want to close?" Yes, then the list
      await search(app, name);
      halt(app);
      expect(await rowsNamed(app, name), `only one ledger row named ${name}`).toBe(1);
      await notHalfSaved(app, name, mob1);
    });

    await test.step('7. Repeat with a new name and press F5 (browser refresh) right after F10', async () => {
      await ledgerList(app);
      await createForm(app);
      await fields(app, name2, mob2);
      halt(app);
      await app.page.locator('#txtMobile').focus();
      await app.page.keyboard.press('F10');
      await app.reload({ note: 'F5: refresh right after F10' });
      await app.sleep(3);
    });

    await test.step('8. Search that name and count rows', async () => {
      await ledgerList(app);
      await search(app, name2);
      halt(app);
      const rows = await rowsNamed(app, name2);
      await app.note(`Rows named ${name2} after the refresh: ${rows}`);
      expect(rows, `only one ledger row named ${name2}`).toBe(1);
      // QUESTION: a refresh may stop the save before it reaches the server (0 rows, nothing half-saved); the sheet expects
      // "only one ledger row with each name", asserted as written.
      await notHalfSaved(app, name2, mob2);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      for (const n of [name, name2]) {
        await ledgerList(app);
        await search(app, n);
        for (let i = 0; i < 3 && (await rowsNamed(app, n)); i++) {
          await app.click(`xpath=(${ROW(n)})[1]//div[@col-id="LedgerName"]`, { note: `Row ${n}` });
          await app.click(`xpath=(${ROW(n)})[1]//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Clean-up: delete ${n}` });
          await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
          await app.sleep(3);
          await search(app, n);
        }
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

/** Name, Sundry Debtors (default), Station Others, the mobile. */
async function fields(app: App, name: string, mobile: string): Promise<void> {
  await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  await app.fill('#ddlstation', 'Others', { note: 'Station' });
  await app.sleep(2);
  await app.click(OPTION('Others'), { note: 'Station Others' });
  await app.fill('#txtMobile', mobile, { note: `Mobile ${mobile}` });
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

/** The listed ledger opened with Edit/F3 has its Station Others and its mobile (nothing half-saved). */
async function notHalfSaved(app: App, name: string, mobile: string): Promise<void> {
  await app.click(`xpath=(${ROW(name)})[1]//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=(${ROW(name)})[1]//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
  halt(app);
  expect((await app.page.locator('#ddlstation').inputValue()).trim(), `${name}: Station Others is saved (not half-saved)`).toBe('Others');
  expect((await app.page.locator('#txtMobile').inputValue()).trim(), `${name}: the mobile is saved (not half-saved)`).toBe(mobile);
  await os.home(app);
}
