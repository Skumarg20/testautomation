// TC_MSTR_085: Ledger name: very long, special characters (& ' / -), unicode, leading/trailing spaces   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself (QA-<run> = QA_085_<time>, fresh each run; a new mobile for each ledger):
//   a 150-character name QA_Long_085_<time>_XXX..., "QA_085_<time> A&B's Co/-1", "QA_085_<time>-राम" and
//   "  QA_085_<time>-Sp  " (two spaces before and after).
// Expected (sheet): over-long names are cut at the field maximum or refused (the length is recorded); & ' / - and unicode
// are stored and shown exactly as typed; leading / trailing spaces are trimmed.
// Settings (QA baseline): "Station Required?" = Yes, "Ledger Name Duplicate allowed?" = No; ensured, put back if changed.
// Screens: backend/knowledge/e2e_specs/masters.md (seen live 08-Oct-2026): after Save the form stays on 'Create Party' with
// empty fields; Edit/F3 opens 'Modify Party'.
// Company: QA Billing General (sheet).
// Destructive: exploratory - every ledger saved here is deleted at the end (sheet).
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

test('Ledger name: very long, special characters (& \' / -), unicode, leading/trailing spaces → long name cut or refused; & \' / - and unicode kept exactly; spaces trimmed',
  { tag: ['@TC_MSTR_085', '@p2', '@masters', '@ledger', '@boundary'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_085', createsData: true });
  const run = os.freshName('QA_085');
  const longBase = `${os.freshName('QA_Long_085')}_`;
  const longName = longBase + 'X'.repeat(150 - longBase.length);
  const special = `${run} A&B's Co/-1`;
  const hindi = `${run}-राम`;
  const spaced = `  ${run}-Sp  `;
  const saved: string[] = [];     // names as stored, for the clean-up
  let kept = '';
  let longSaved = false;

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

    await test.step('4. Party Name: paste a 150-character name; check how many characters the field keeps', async () => {
      expect(longName.length, 'the typed name has 150 characters').toBe(150);
      await app.fill('#txtlegername', longName, { note: 'Party Name: 150 characters' });
      halt(app);
      kept = await app.page.locator('#txtlegername').inputValue();
      const max = await app.page.locator('#txtlegername').getAttribute('maxlength').catch(() => null);
      await app.note(`Party Name keeps ${kept.length} of 150 characters (maxlength attribute: ${max ?? 'none'})`);
    });

    await test.step('5. Fill Account Group Sundry Debtors, Station Others, a new Mobile; press F10', async () => {
      await rest(app);
      const said = await f10(app);
      halt(app);
      longSaved = /Saved Successfully/i.test(said);
      await app.note(`150-character name: kept ${kept.length}, F10 -> ${said || '(no message)'}`);
      await app.screenshot('TC_MSTR_085_long');
      if (longSaved) saved.push(kept.trim());
      expect(kept.length < 150 || !longSaved, 'the over-long name is cut at the field maximum or refused').toBe(true);
      if (!longSaved) await clearForm(app);
    });

    await test.step("6. New ledger: Party Name QA-<run> A&B's Co/-1; save", async () => {
      await app.fill('#txtlegername', special, { note: `Party Name ${special}` });
      await rest(app);
      const said = await f10(app);
      halt(app);
      expect(said, `${special} is saved`).toMatch(/Record Saved Successfully/i);
      saved.push(special);
    });

    await test.step('7. New ledger: a Hindi (unicode) name, e.g. QA-<run>-राम; save', async () => {
      await app.fill('#txtlegername', hindi, { note: `Party Name ${hindi}` });
      await rest(app);
      const said = await f10(app);
      halt(app);
      expect(said, `${hindi} is saved`).toMatch(/Record Saved Successfully/i);
      saved.push(hindi);
    });

    await test.step("8. New ledger: name with spaces before and after, e.g. '  QA-<run>-Sp  '; save", async () => {
      await app.fill('#txtlegername', spaced, { note: `Party Name '${spaced}'` });
      await rest(app);
      const said = await f10(app);
      halt(app);
      expect(said, `'${spaced}' is saved`).toMatch(/Record Saved Successfully/i);
      saved.push(spaced.trim());
    });

    await test.step('9. Search each in the list, open with Edit/F3 and read the name', async () => {
      if (longSaved) {
        const got = await reopenName(app, kept.trim());
        expect(got, 'the cut long name is stored as the field kept it').toBe(kept.trim());
      }
      expect(await reopenName(app, special), "& ' / - are stored and shown exactly as typed").toBe(special);
      expect(await reopenName(app, hindi), 'the unicode (Hindi) name is stored and shown exactly as typed').toBe(hindi);
      const got = await reopenName(app, spaced.trim());
      expect(got, 'leading/trailing spaces are trimmed').toBe(spaced.trim());
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      for (const n of saved) {
        await ledgerList(app);
        await search(app, n);
        if (await rowsNamed(app, n)) {
          await app.click(`xpath=${ROW(n)}//div[@col-id="LedgerName"]`, { note: `Row ${n}` });
          await app.click(`xpath=${ROW(n)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Clean-up: delete ${n}` });
          await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
          await app.sleep(3);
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

/** Account Group Sundry Debtors (default), Station Others, a new mobile. */
async function rest(app: App): Promise<void> {
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  await app.fill('#ddlstation', 'Others', { note: 'Station' });
  await app.sleep(2);
  await app.click(OPTION('Others'), { note: 'Station Others' });
  await app.fill('#txtMobile', newMobile(), { note: 'a new Mobile' });
}

/** F9 Clear of the Create Party form (after a refused save). */
async function clearForm(app: App): Promise<void> {
  await app.click('#btn-Clear', { note: 'F9 Clear' });
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes (when asked)' });
  await app.sleep(1.5);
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

/** Ledger list -> search `name` -> its row -> Edit/F3 -> the Party Name shown (raw value). */
async function reopenName(app: App, name: string): Promise<string> {
  await ledgerList(app);
  await search(app, name);
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
  halt(app);
  const got = await app.page.locator('#txtlegername').inputValue();
  await app.note(`Reopened: Party Name '${got}'`);
  return got;
}

/** F10 on the open form; returns the toasts seen (waits up to 8 s for the first one). */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}
