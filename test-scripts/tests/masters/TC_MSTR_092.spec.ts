// TC_MSTR_092: A ledger created in company A does not appear in company B's ledger list or party picker   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Companies (sheet): A = QA Billing General, B = QA Grocery (two QA companies on the same login).
// Test data the script makes itself: the unique ledger QA_Iso_MSTR_092_<time> (the sheet's QA-<run>-Iso) in company A:
// Sundry Debtors, Station Others, a new 10-digit mobile.
// Expected (sheet): company B - the ledger is found neither in the Ledger Master list nor in the party picker of a sale
// bill (Select Party); company A - the ledger is found.
// Screens: the party picker as lib/outstandingSteps (Select Party, #SearchBox, gridcell rows); a bill that opens on the
// Cash ledger without the picker is handled as in sales/TC_CHEM_068 (Space on the empty Party box opens it). The bill is
// left with Esc (nothing saved in company B).
// Destructive: creates one ledger in company A and deletes it at the end (sheet step 6).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const A = 'QA Billing General';
const B = 'QA Grocery';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
const MODAL = 'ngb-modal-window';
const PARTY_BOX = '[formcontrolname="ledgerName"]';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

test("A ledger created in company A does not appear in company B's ledger list or party picker → B: not in Ledger Master, not in Select Party → A: found",
  { tag: ['@TC_MSTR_092', '@p2', '@masters', '@ledger', '@tenancy'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_092', createsData: true });
  const name = os.freshName('QA_Iso_MSTR_092');
  let saved = false;

  try {
    await test.step('1. In company A open Master > Accounts Master > Ledger, press F2', async () => {
      await app.useCompany(A);
      await ledgerList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
    });

    await test.step('2. Create QA-<run>-Iso (Sundry Debtors, Station, Mobile) and press F10', async () => {
      await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
      await app.fill('#ddlstation', 'Others', { note: 'Station' });
      await app.sleep(2);
      await app.click(OPTION('Others'), { note: 'Station Others' });
      await app.fill('#txtMobile', newMobile(), { note: 'Mobile' });
      const said = await f10(app);
      halt(app);
      saved = /Saved Successfully/i.test(said);
      expect(said, `${name} is saved in company A`).toMatch(/Record Saved Successfully/i);
    });

    await test.step("3. Switch to company B from the Organisation List (header shows B's name)", async () => {
      await os.home(app);
      await app.useCompany(B);
      halt(app);
      await expect(app.page.locator('#txtheadercompname'), "the header shows company B's name").toContainText(B);
    });

    await test.step('4. Open Master > Accounts Master > Ledger and search QA-<run>-Iso', async () => {
      await ledgerList(app);
      await app.fill(SEARCH, name, { note: `Search ${name}` });
      await app.sleep(3);
      halt(app);
      expect(await rowsNamed(app, name), `company B: ${name} is not in the Ledger Master list`).toBe(0);
    });

    await test.step('5. Open Sale > Bill and search QA-<run>-Iso in Party Name', async () => {
      await os.home(app);
      await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
      await app.waitText('Party Name');
      await app.sleep(3);
      if (!(await os.seen(app, 'Select Party'))) {
        await app.click(PARTY_BOX, { note: 'Party Name box' });
        await app.press('Space', { target: PARTY_BOX, note: 'Open Select Party' });
      }
      await app.waitText('Select Party');
      await app.fill(`xpath=//${MODAL}//input[@id="SearchBox"]`, name, { insideModal: true, note: `Search ${name}` });
      await app.sleep(3);
      halt(app);
      const hits = await app.page.locator(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="${name}"]`).count();
      await app.screenshot('TC_MSTR_092_B_party_picker');
      expect(hits, `company B: ${name} is not in the party picker`).toBe(0);
      await os.home(app);   // Esc out of the picker and the unsaved bill
    });

    await test.step('6. Switch back to company A and delete the ledger', async () => {
      await app.useCompany(A);
      await ledgerList(app);
      await app.fill(SEARCH, name, { note: `Search ${name}` });
      await app.sleep(3);
      halt(app);
      expect(await rowsNamed(app, name), `company A: ${name} is found`).toBe(1);
      await deleteListed(app, name);
      saved = false;
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (!saved) return;
      await os.home(app);
      await app.useCompany(A);
      await ledgerList(app);
      await app.fill(SEARCH, name, { note: `Search ${name}` });
      await app.sleep(3);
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

/** In the open list (searched): the row's Delete icon -> Confirmation Yes -> "Record Deleted Successfully". */
async function deleteListed(app: App, name: string): Promise<void> {
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
  await app.waitText('Record Deleted Successfully');
  await app.sleep(2);
}
