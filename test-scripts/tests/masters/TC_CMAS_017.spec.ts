// TC_CMAS_017: Change ledger Balancing Method from Bill by Bill to On Account   (P1)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_BBB_Party_CMAS_017_<time> (the sheet's QA_BBB_Party),
// made from 'Select Party' of an unsaved sale bill (outstandingMoreSteps.newParty, live-verified by FE_OS_010); deleted at the end.
// Screens: 'Modify Party', select#ddlBalancingMethod (Bill By Bill / On Account) and toast 'Record Updated Successfully'
// (e2e_specs/opening-balance-entry.md and masters.md, seen live 08-Oct-2026).
// Destructive: creates and changes one ledger; it is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as oms from '../../lib/outstandingMoreSteps';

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

const METHOD = '#ddlBalancingMethod';

test('Change ledger Balancing Method from Bill by Bill to On Account → new Bill By Bill debtor → F3 → On Account → Update → "Record Updated Successfully" → reopened: On Account',
  { tag: ['@TC_CMAS_017', '@p1', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_017', createsData: true });
  const party = os.freshName('QA_BBB_Party_CMAS_017');

  try {
    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(os.COMPANY);
      await oms.newParty(app, party);   // precondition: the Bill By Bill debtor of this case
      await ledgerList(app);
    });

    await test.step('2. Type QA_BBB_Party in the search box and select the row', async () => {
      await search(app, party);
      await app.click(`xpath=${ROW(party)}//div[@col-id="LedgerName"]`, { note: `Select the row ${party}` });
    });

    await test.step('3. Press F3 (or click the Edit icon); the Modify Ledger window opens', async () => {
      await app.click(`xpath=${ROW(party)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit icon (F3)' });
      await app.waitText('Modify Party');
      await app.sleep(2);
      await app.assertValue('#txtlegername', party);
      halt(app);
      expect(await selectedText(app, METHOD), 'precondition: the party is Bill By Bill').toBe('Bill By Bill');
    });

    await test.step("4. In Balancing Method pick 'On Account'", async () => {
      await app.select(METHOD, 'On Account', { note: 'Balancing Method On Account' });
      halt(app);
      expect(await selectedText(app, METHOD)).toBe('On Account');
    });

    await test.step('5. Press F10 or click Update', async () => {
      const said = await f10(app);
      halt(app);
      expect(said, "'Record Updated Successfully'").toMatch(/Record Updated Successfully/i);
    });

    await test.step('6. Reopen QA_BBB_Party with F3 and read Balancing Method', async () => {
      await openModify(app, party);
      halt(app);
      await app.screenshot('TC_CMAS_017');
      expect(await selectedText(app, METHOD), "On reopen Balancing Method shows 'On Account'").toBe('On Account');
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteLedger(app, party);
      await os.home(app);
    });
  }
});
