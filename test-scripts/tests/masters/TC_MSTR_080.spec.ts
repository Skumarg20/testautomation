// TC_MSTR_080: GSTIN state code differs from the selected State   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: the unique name QA_GstMis_MSTR_080_<time> (the sheet's QA-<run>-GstMis), a new
// 10-digit mobile per run, and a 15-character GSTIN that starts with 27 (Maharashtra) with a correct check character
// (lib/testData.gstin) and a PAN made from the run time, so no earlier run's GSTIN is reused.
// Expected (sheet): either the save is refused, or State is replaced by the GSTIN state (Maharashtra); the ledger must
// not end up with GSTIN state 27 and State Delhi together.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's "QA Billing General", "any QA trade company works"):
// the GSTIN box (Ledger Type 'Registered' -> #txtGSTNo) was seen live there by masters/TC_MSTR_079 (passed). State box
// #ddlStateLinkID (typeahead, listbox > option) from backend/knowledge/e2e_specs/masters.md (seen live 08-Oct-2026).
// Destructive: a ledger saved by the app is deleted at the end (sheet: "delete it").
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

test('GSTIN state code differs from the selected State → State Delhi + GSTIN 27... → F10 → refused, or State becomes Maharashtra; never GSTIN 27 with State Delhi',
  { tag: ['@TC_MSTR_080', '@p2', '@masters', '@ledger', '@gstin'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_080', createsData: true });
  const name = os.freshName('QA_GstMis_MSTR_080');
  const d = Date.now();
  const pan = `QAAC${String.fromCharCode(65 + (Math.floor(d / 10000) % 26))}${String(d % 10000).padStart(4, '0')}Q`;
  const gstin = td.gstin('27', pan);
  let said = '';
  let saved = false;

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(os.COMPANY);
    });

    await test.step('2. Open Master > Accounts Master > Ledger', async () => {
      await ledgerList(app);
    });

    await test.step('3. The "Ledger Master" list opens; press F2 (or click "Create/F2")', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
    });

    await test.step('4. Party Name: QA-<run>-GstMis; Account Group: Sundry Debtors; Station Others; Mobile 9876500006', async () => {
      await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (default)' });
      await app.fill('#ddlstation', 'Others', { note: 'Station' });
      await app.sleep(2);
      await app.click(OPTION('Others'), { note: 'Station Others' });
      await app.fill('#txtMobile', newMobile(), { note: 'Mobile (a new number each run)' });
    });

    await test.step('5. Country India; State: Delhi (state code 07)', async () => {
      await app.assertValue('#ddlCountryLinkID', 'India', { note: 'Country India' });
      await app.click('#ddlStateLinkID', { note: 'State' });
      await app.press('Control+a', { target: '#ddlStateLinkID' });
      await app.fill('#ddlStateLinkID', 'Delhi', { note: 'State Delhi' });
      await app.sleep(2);
      await app.click(OPTION('Delhi'), { note: 'Pick Delhi' });
      await app.assertValue('#ddlStateLinkID', 'Delhi');
    });

    await test.step('6. GSTIN: type a 15-char GSTIN that starts with 27 (Maharashtra)', async () => {
      await app.select('#ddlLedgerType', 'Registered', { note: 'Ledger Type Registered (shows the GSTIN box)' });
      await app.click('#txtGSTNo', { note: 'GSTIN box' });
      await app.press('Control+a', { target: '#txtGSTNo' });
      await app.fill('#txtGSTNo', gstin, { note: `GSTIN ${gstin}` });
    });

    await test.step('7. Tab out of GSTIN and look at the State field', async () => {
      await app.press('Tab', { target: '#txtGSTNo' });
      await app.sleep(2);
      halt(app);
      const state = (await app.page.locator('#ddlStateLinkID').inputValue().catch(() => '')).trim();
      await app.note(`State after Tab out of GSTIN ${gstin}: '${state}'`);
      await app.screenshot('TC_MSTR_080_after_tab');
    });

    await test.step('8. Press F10', async () => {
      said = await f10(app);
      halt(app);
      saved = /Saved Successfully/i.test(said);
      await app.note(`F10: ${said || '(no message)'} -> ${saved ? 'saved' : 'not saved'}`);
    });

    await test.step('9. If saved, open it with Edit/F3 and read State; then delete it', async () => {
      await os.home(app);
      await ledgerList(app);
      await search(app, name);
      halt(app);
      const listed = await rowsNamed(app, name);
      if (!saved) {
        // first way of the sheet: the save is refused - nothing may be stored
        expect(listed, `the refused ledger ${name} is not listed`).toBe(0);
        return;
      }
      expect(listed, `the saved ledger ${name} is listed once`).toBe(1);
      await openEdit(app, name);
      halt(app);
      const state = (await app.page.locator('#ddlStateLinkID').inputValue().catch(() => '')).trim();
      const kept = (await app.page.locator('#txtGSTNo').inputValue().catch(() => '')).trim();
      await app.screenshot('TC_MSTR_080_reopened');
      await app.note(`Saved ledger: GSTIN '${kept}', State '${state}'`);
      expect(kept.startsWith('27') && /^delhi$/i.test(state), 'the ledger does not end up with GSTIN state 27 and State Delhi together').toBe(false);
      if (kept.startsWith('27')) expect(state, 'State is replaced by the GSTIN state (Maharashtra)').toMatch(/^Maharashtra$/i);
      // QUESTION: the sheet's expected result is not settled ("record what happens"; no mismatch check was found in the
      // code, createledger.component.ts takes the state code from GSTNo.substr(0,2)); this asserts only its two allowed outcomes.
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

/** In the open list (searched): row -> Edit/F3 -> 'Modify Party'. */
async function openEdit(app: App, name: string): Promise<void> {
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
}

/** In the open list (searched): the row's Delete icon -> Confirmation Yes. */
async function deleteListed(app: App, name: string): Promise<void> {
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}
