// TC_CMAS_031: Ledger list search keeps a trailing space and finds no match   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run; it only took a screenshot of the trailing-space result).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Test data the script makes itself: ledger QA_Search_Party_CMAS_031_<time> (the sheet's QA_Search_Party), made from
// 'Select Party' of an unsaved sale bill (outstandingMoreSteps.newParty, live-verified by FE_OS_010); deleted at the end.
// List behaviour (e2e_specs/masters.md, live 08-Oct-2026): the search does not filter, the matching rows move to the top.
// So "QA_Search_Party is shown" is checked as: it is the first row of the list.
// Expected (sheet): without the space the ledger is listed; with the trailing space "expected trim both ends", i.e. it is
// found too.
// QUESTION: the case title says the trailing space "finds no match" (KB ledger-flow.md: only leading whitespace is trimmed,
// the space reaches the server) and the sheet says the expected behaviour needs a product decision; the sheet's expected
// (trimmed, so found) is asserted - a failure of that check is the defect the title describes.
// Destructive: creates one ledger (deleted at the end).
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

const FIRST = 'xpath=(//div[@role="row"][@row-index="0"]//div[@col-id="LedgerName"])[1]';

test('Ledger list search keeps a trailing space and finds no match → Ledger list → search "QA_Search_Party " (trailing space) → expected trimmed: the ledger is found → without the space it is listed',
  { tag: ['@TC_CMAS_031', '@p3', '@masters', '@ledger', '@list'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_031', createsData: true });
  const name = os.freshName('QA_Search_Party_CMAS_031');
  let withSpace = '';

  try {
    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(os.COMPANY);
      await oms.newParty(app, name);   // precondition: ledger QA_Search_Party exists
      await ledgerList(app);
    });

    await test.step('2. In the search box type: QA_Search_Party followed by one space', async () => {
      await app.fill(SEARCH, `${name} `, { note: `Search '${name} ' (one trailing space)` });
      halt(app);
      expect(await app.page.locator(SEARCH).first().inputValue(), 'the search box holds the name and one trailing space').toBe(`${name} `);
    });

    await test.step('3. Wait for the list to refresh; note whether QA_Search_Party is shown', async () => {
      await app.sleep(3);
      withSpace = ((await app.page.locator(FIRST).first().innerText().catch(() => '')) || '').trim();
      await app.note(`With the trailing space the first row is '${withSpace}'`);
      await app.screenshot('TC_CMAS_031_space');
    });

    await test.step('4. Delete the trailing space; note the list', async () => {
      await app.press('Backspace', { target: SEARCH, note: 'Delete the trailing space' });
      await app.sleep(3);
      halt(app);
      expect(await app.page.locator(SEARCH).first().inputValue(), 'the space is gone').toBe(name);
      const without = ((await app.page.locator(FIRST).first().innerText().catch(() => '')) || '').trim();
      await app.screenshot('TC_CMAS_031');
      expect(without, 'Without the space QA_Search_Party is listed').toBe(name);
      expect(withSpace, 'With the trailing space: found too (expected trim both ends - see the QUESTION)').toBe(name);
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
