// TC_MSTR_093: Same ledger name in two companies   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Companies: A = QA Billing General, B = QA Grocery (two QA companies on the same login).
// Test data the script makes itself: the unique name QA_Same_MSTR_093_<time> (the sheet's QA-<run>-Same), saved in A and
// then in B (Sundry Debtors, Station Others, a new 10-digit mobile each).
// Expected (sheet): company B saves it with "Record Saved Successfully." (no "Ledger Already Exists!").
// Setting: "Ledger Name Duplicate allowed?" = No in both (QA baseline of both companies) - read only (assertSetting), not
// changed: a change would be put back in the last company only.
// Destructive: creates the ledger in both companies and deletes both at the end (sheet step 4).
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
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

test('Same ledger name in two companies → QA-<run>-Same saved in A → same name in B → "Record Saved Successfully." (no "Ledger Already Exists!")',
  { tag: ['@TC_MSTR_093', '@p2', '@masters', '@ledger', '@tenancy'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_093', createsData: true });
  const name = os.freshName('QA_Same_MSTR_093');
  const made: string[] = [];     // companies where the ledger is saved

  try {
    await test.step('1. In company A create ledger QA-<run>-Same and save', async () => {
      await app.useCompany(A);
      await app.assertSetting('Ledger Name Duplicate allowed? = No');
      const said = await createLedger(app, name);
      halt(app);
      if (/Saved Successfully/i.test(said)) made.push(A);
      expect(said, `${name} is saved in company A`).toMatch(/Record Saved Successfully/i);
    });

    await test.step('2. Switch to company B', async () => {
      await os.home(app);
      await app.useCompany(B);
      await app.assertSetting('Ledger Name Duplicate allowed? = No');
    });

    await test.step('3. Create a ledger with exactly the same name QA-<run>-Same and press F10', async () => {
      const said = await createLedger(app, name);
      halt(app);
      if (/Saved Successfully/i.test(said)) made.push(B);
      await app.screenshot('TC_MSTR_093_B_saved');
      expect(said, 'company B saves it with "Record Saved Successfully."').toMatch(/Record Saved Successfully\./i);
      expect(said, 'no "Ledger Already Exists!" in company B').not.toMatch(/Already Exists/i);
    });

    await test.step('4. Delete both afterwards', async () => {
      for (const company of [B, A]) {
        if (!made.includes(company)) continue;
        await os.home(app);
        await app.useCompany(company);
        await deleteLedger(app, name);
        halt(app);
        made.splice(made.indexOf(company), 1);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      for (const company of [...made]) {
        await os.home(app);
        await app.useCompany(company);
        await deleteLedger(app, name);
      }
      await os.home(app);
    });
  }
});

// ------------------------------------------------------------------------------------------------ local steps

/** Master > Accounts Master > Ledger > Create/F2: name, Sundry Debtors, Station Others, a new mobile, F10. Returns the toasts. */
async function createLedger(app: App, name: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  await app.fill('#ddlstation', 'Others', { note: 'Station' });
  await app.sleep(2);
  await app.click(OPTION('Others'), { note: 'Station Others' });
  await app.fill('#txtMobile', newMobile(), { note: 'Mobile' });
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** Ledger list -> search -> the row's Delete icon -> Confirmation Yes -> "Record Deleted Successfully". */
async function deleteLedger(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
  await app.waitText('Record Deleted Successfully');
  await app.sleep(2);
}
