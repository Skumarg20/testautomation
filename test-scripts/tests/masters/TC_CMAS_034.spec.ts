// TC_CMAS_034: Ledger List (Filter / Bottom Details) = Yes shows the filter and bottom detail panel   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Setting: Control Room 'Ledger List (Filter / Bottom Details)' (select#ddl4322) = Yes, then No; the fixture puts it back.
// careportal 306762: party details show in the Ledger List only with this setting = Yes.
// Test data the script makes itself: ledger QA_List_Party_CMAS_034_<time> with a new mobile, created on the Ledger Master
// form; deleted at the end. The bottom panel is proven by that party's own mobile: the list grid has no mobile column
// (e2e_specs/masters.md: columns LedgerName, Station, Balance, Action), so the number can only come from the panel.
// NOT seen live: the filter area (found by the text 'Filter') and the bottom panel. The No checks use the same locators
// as the Yes checks, so they are proven by them.
// Destructive: creates one ledger (deleted at the end); one setting is changed and put back by the fixture.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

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

const FILTER = 'xpath=//*[not(ancestor::ngb-modal-window)][self::button or self::a or self::span or self::label or self::div][normalize-space(text())="Filter" or normalize-space(text())="Filters"]';

test('Ledger List (Filter / Bottom Details) = Yes shows the filter and bottom detail panel → Yes: Ledger list has the filter area; selecting a party shows its details at the bottom → No, log in again: both are hidden',
  { tag: ['@TC_CMAS_034', '@p3', '@masters', '@ledger', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_034', createsData: true });
  const name = os.freshName('QA_List_Party_CMAS_034');
  const mobile = newMobile();

  try {
    await test.step('1. With Yes: open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Ledger List (Filter / Bottom Details) = Yes');
      await createLedger(app, name, mobile);   // precondition data: a party with a known mobile
      await ledgerList(app);
    });

    await test.step('2. Look for the filter area and the bottom details panel', async () => {
      await app.screenshot('TC_CMAS_034_yes');
      await app.assertVisible(FILTER, { note: 'With Yes: the filter area is shown' });
    });

    await test.step('3. Select a party row; read the bottom panel', async () => {
      await search(app, name);
      await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Select the row ${name}` });
      await app.sleep(2);
      halt(app);
      await app.screenshot('TC_CMAS_034_panel');
      expect(await os.seen(app, mobile), `With Yes: the bottom party details are shown (mobile ${mobile} of the selected party)`).toBe(true);
    });

    await test.step('4. Set the setting to No; log in again; reopen the list', async () => {
      await os.home(app);
      await app.setSetting('Ledger List (Filter / Bottom Details) = No');
      await app.relogin({ note: 'Log in again' });
      await app.sleep(3);
      await ledgerList(app);
      await search(app, name);
      await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Select the row ${name}` });
      await app.sleep(2);
      halt(app);
      await app.screenshot('TC_CMAS_034_no');
      expect(await app.page.locator(`${FILTER} >> visible=true`).count(), 'With No: the filter area is hidden').toBe(0);
      expect(await os.seen(app, mobile), 'With No: the bottom party details are hidden').toBe(false);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteLedger(app, name);
      await os.home(app);
    });
  }
});

/** Ledger Master > Create/F2: name, Sundry Debtors, Station Others, `mobile`; F10 -> saved. */
async function createLedger(app: App, name: string, mobile: string): Promise<void> {
  await ledgerList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(3);
  await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (default)' });
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  await app.fill('#txtMobile', mobile, { note: `Mobile ${mobile}` });
  const said = await f10(app);
  halt(app);
  expect(said, `precondition: ${name} is saved`).toMatch(/Record Saved Successfully/i);
  await os.home(app);
}
