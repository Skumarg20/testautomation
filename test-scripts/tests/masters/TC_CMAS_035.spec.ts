// TC_CMAS_035: Allow Ledger Modification = No blocks editing a ledger   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Setting: Control Room 'Allow Ledger Modification' (select#ddl4376) = No, then Yes; the fixture puts the old value back.
// Test data the script makes itself: debtor QA_Party_Debtor_CMAS_035_<time> (the sheet's QA_Party_Debtor), made from
// 'Select Party' of an unsaved sale bill (outstandingMoreSteps.newParty, live-verified by FE_OS_010); deleted at the end.
// Data note: the sheet's new mobile 9000000002 is replaced by a new 10-digit number per run (a fixed number may already
// belong to another ledger); a second new number is used for the Yes round.
// How "not saved" is proven: with No the change and F10 are tried (the app may also refuse to open the form - the sheet
// marks the No behaviour as not documented); after the setting is Yes again the reopened ledger must still show the
// mobile it had before.
// Destructive: creates and changes one ledger (deleted at the end); one setting is changed and put back by the fixture.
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

test('Allow Ledger Modification = No blocks editing a ledger → No: F3 → change Mobile → F10 → not saved → Yes: the same change → "Record Updated Successfully"',
  { tag: ['@TC_CMAS_035', '@p2', '@masters', '@ledger', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_035', createsData: true });
  const party = os.freshName('QA_Party_Debtor_CMAS_035');
  const mobileNo = newMobile();
  let before = '';
  let opened = false;
  let saidNo = '';

  try {
    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(os.COMPANY);
      await oms.newParty(app, party);   // precondition: party QA_Party_Debtor
      await openModify(app, party);     // its mobile before the test
      before = await app.readValue('#txtMobile', 'mob_before', { note: 'Mobile before' });
      await os.home(app);
      await app.setSetting('Allow Ledger Modification = No');
      await ledgerList(app);
    });

    await test.step('2. Type QA_Party_Debtor in the search box and select the row', async () => {
      await search(app, party);
      await app.click(`xpath=${ROW(party)}//div[@col-id="LedgerName"]`, { note: `Select the row ${party}` });
    });

    await test.step('3. Press F3 (or click the Edit icon); the Modify Ledger window opens', async () => {
      await app.click(`xpath=${ROW(party)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit icon (F3)' });
      await app.sleep(3);
      opened = await os.seen(app, 'Modify Party');
      await app.note(`With No the Modify form ${opened ? 'opened' : 'did not open'}`);
    });

    await test.step('4. Change Mobile to 9000000002', async () => {
      if (opened) {
        await app.click('#txtMobile');
        await app.press('Control+a', { target: '#txtMobile' });
        await app.fill('#txtMobile', mobileNo, { note: `Mobile ${mobileNo} (see the data note)` });
      }
    });

    await test.step('5. Press F10 or click Update', async () => {
      if (opened) saidNo = await f10(app);
    });

    await test.step('6. Record the message', async () => {
      await app.note(`With No: ${saidNo || '(no message)'} | ${(await oms.windowsText(app)).replace(/\s+/g, ' ').slice(0, 200)}`);
      await app.screenshot('TC_CMAS_035_no');
      halt(app);
      expect(saidNo, 'With No: the change is not saved (no update toast)').not.toMatch(/Updated Successfully/i);
      await os.home(app);
    });

    await test.step('7. Set the setting to Yes and repeat', async () => {
      await app.setSetting('Allow Ledger Modification = Yes');
      await openModify(app, party);
      const now = await app.readValue('#txtMobile', 'mob_after_no', { note: 'Mobile after the No round' });
      halt(app);
      expect(now, 'With No: the change is not saved (the mobile is still the old one)').toBe(before);
      const mobileYes = newMobile();
      await app.click('#txtMobile');
      await app.press('Control+a', { target: '#txtMobile' });
      await app.fill('#txtMobile', mobileYes, { note: `Mobile ${mobileYes}` });
      const said = await f10(app);
      halt(app);
      await app.screenshot('TC_CMAS_035_yes');
      expect(said, "With Yes: 'Record Updated Successfully'").toMatch(/Record Updated Successfully/i);
      await openModify(app, party);
      await app.assertValue('#txtMobile', mobileYes, { note: 'the new mobile is saved' });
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
