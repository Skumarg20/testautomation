// TC_MSTR_078: Station enabled: save a customer or supplier ledger without a station   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself: the unique name QA_NoStn_MSTR_078_<time> (the sheet's QA-<run>-NoStn) and a new
// 10-digit mobile per run (the sheet's 9876500005 would be in use after the first run).
// Expected (sheet): warning toast "Invalid StationLinkID"; the ledger is not listed. The sheet's third line ("with Station
// Required? = No the same save would succeed") is NOT run: the sheet says not to change that company-wide setting.
// Setting: Control Room "Station Required?" = Yes (QA baseline of QA Billing General); ensured, and put back by the
// fixture if it had to be changed.
// Screens (backend/knowledge/e2e_specs/masters.md plan ML-4, seen live 08-Oct-2026: "Invalid StationLinkID"): Alt+L
// Ledger Master, F2 'Create Party', #txtlegername, #drpAccountGroup, #txtMobile; toasts .notifier__notification.
// Company: QA Billing General (sheet).
// Destructive: no data is kept (a ledger saved by mistake is deleted at the end).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

test('Station enabled: save a customer or supplier ledger without a station → Station Required? = Yes → Create Party without Station → F10 → "Invalid StationLinkID" → not listed',
  { tag: ['@TC_MSTR_078', '@p2', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_078', createsData: true });
  const name = os.freshName('QA_NoStn_MSTR_078');
  let said = '';

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Station Required? = Yes');
    });

    await test.step('2. Open Master > Accounts Master > Ledger', async () => {
      await ledgerList(app);
    });

    await test.step('3. The "Ledger Master" list opens; press F2 (or click "Create/F2")', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
    });

    await test.step('4. Party Name: QA-<run>-NoStn; Account Group: Sundry Debtors', async () => {
      await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (default)' });
    });

    await test.step('5. Mobile: 9876500005', async () => {
      await app.fill('#txtMobile', newMobile(), { note: 'Mobile (a new number each run)' });
    });

    await test.step('6. Leave Station empty', async () => {
      await app.assertValue('#ddlstation', '', { note: 'Station is empty' });
    });

    await test.step('7. Press F10', async () => {
      said = await f10(app);
      halt(app);
      await app.screenshot('TC_MSTR_078_after_f10');
      expect(said, 'warning toast "Invalid StationLinkID"').toMatch(/Invalid StationLinkID/i);
      expect(said, 'not saved').not.toMatch(/Saved Successfully/i);
    });

    await test.step('8. Press Esc and search the name in the list', async () => {
      await os.home(app);   // Esc + "Are you sure you want to close?" Yes, then the dashboard
      await ledgerList(app);
      await search(app, name);
      halt(app);
      expect(await rowsNamed(app, name), `${name} is not listed`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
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
