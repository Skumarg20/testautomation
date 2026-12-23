// TC_CMAS_030: Ledger opened from the Transport field of a ledger creates a transporter inline   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Setting: Control Room 'Transport Required' = Yes, written 'Transport Required #1' as in masters/TC_CMAS_124 (passed
// 19-Nov-2026 in this company: two rows carry the name); the fixture puts it back.
// Test data the script makes itself: ledger QA_Trans_Party_CMAS_030_<time> and transporter QA_Trans_Inline_<ddHHmmss>
// (the sheet's QA_Trans_Party / QA_Trans_Inline); both deleted at the end (transporter delete as TC_CMAS_124).
// Screens: Transport master (side menu 'Master / Other Master / Transport', 'Create Transport', #txtTransportName,
// 'Record Saved Successfully') seen live by TC_CMAS_124. NOT seen live: the Transport field of the ledger form and its
// create option (KB simple-masters-b.md#14: AddTransport opened from sub.window.transport.ts; UNVERIFIED in the sheet).
// The field is found by its label 'Transport'; the create option is F2 in the field (as 'F2 - Create New' in the other
// look-up lists, e.g. HSN in TC_CMAS_039).
// Destructive: creates one ledger and one transporter; both are deleted at the end.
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

const TRANSPORT = 'xpath=(//*[starts-with(normalize-space(text()),"Transport")][not(ancestor::ngb-modal-window)]/following::input[1])[1]';
const MENU = 'Master / Other Master / Transport';
const transRow = (n: string) => `//div[@role="row"][.//div[normalize-space()="${n}"]]`;

test('Ledger opened from the Transport field of a ledger creates a transporter inline → Transport Required = Yes → Create Party QA_Trans_Party → Transport: create QA_Trans_Inline → field shows it → F10 → Transport master lists QA_Trans_Inline',
  { tag: ['@TC_CMAS_030', '@p3', '@masters', '@ledger', '@transport'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_030', createsData: true });
  const party = os.freshName('QA_Trans_Party_CMAS_030');
  const trans = os.freshName('QA_Trans_Inline');
  let transMade = false;

  try {
    await test.step("1. Open Master > Accounts Master > Ledger (window 'Ledger Master' list opens)", async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Transport Required #1 = Yes');   // precondition (as TC_CMAS_124)
      await ledgerList(app);
    });

    await test.step('2. Press F2 (or click Create); the Create Ledger / Create Party form opens on General Info', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
    });

    await test.step("3. Ledger Name QA_Trans_Party; Account Group 'Sundry Debtors'", async () => {
      await app.fill('#txtlegername', party, { note: `Ledger Name ${party}` });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors (default)' });
      await stationOthers(app);
      await app.fill('#txtMobile', newMobile(), { note: 'Mobile (mandatory in the QA company)' });
    });

    await test.step('4. In Transport type QA_Trans_Inline; choose the create option', async () => {
      await app.click(TRANSPORT, { note: 'Transport field' });
      await app.fill(TRANSPORT, trans, { note: `Transport ${trans}` });
      await app.sleep(2);
      await app.press('F2', { target: TRANSPORT, note: 'Create option (F2)' });
      await app.sleep(2);
      await app.waitText('Create Transport');
      transMade = true;
    });

    await test.step('5. In the transport form enter name QA_Trans_Inline; Save', async () => {
      await app.press('Control+a', { target: '#txtTransportName' });
      await app.fill('#txtTransportName', trans, { insideModal: true, note: `Transport name ${trans}` });
      const toasts = os.watchToasts(app);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Save")]', { insideModal: true, note: 'Save the transporter' });
      await app.sleep(3);
      halt(app);
      expect(await toasts(), 'Transporter QA_Trans_Inline is created').toMatch(/Record Saved Successfully/i);
    });

    await test.step('6. Check the Transport field now shows QA_Trans_Inline', async () => {
      await app.press('Escape', { optional: true, ifText: 'Create Transport', note: 'Close the transport form when it stays open' });
      await app.sleep(1);
      await app.assertValue(TRANSPORT, trans, { note: 'the Transport field shows the new transporter' });
    });

    await test.step('7. Press F10 to save the ledger', async () => {
      const said = await f10(app);
      halt(app);
      expect(said, 'The ledger saves').toMatch(/Record Saved Successfully/i);
      // the ledger saves with Transport = QA_Trans_Inline (reopened)
      await openModify(app, party);
      await app.assertValue(TRANSPORT, trans, { note: 'The ledger saved with Transport = QA_Trans_Inline' });
      await os.home(app);
    });

    await test.step('8. Open the Transport master list and search QA_Trans', async () => {
      await transportList(app);
      await app.fill('input[placeholder="Search here.."]', 'QA_Trans', { optional: true, note: 'Search QA_Trans' });
      await app.sleep(2);
      await app.screenshot('TC_CMAS_030');
      await app.assertVisible(`xpath=${transRow(trans)}`, { note: 'The Transport master lists QA_Trans_Inline' });
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteLedger(app, party);
      if (transMade) {
        await transportList(app);
        await app.fill('input[placeholder="Search here.."]', trans, { optional: true });
        await app.sleep(2);
        if (await app.page.locator(`xpath=${transRow(trans)}`).count()) {
          await app.click(`xpath=${transRow(trans)}`);
          await app.click(`xpath=${transRow(trans)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${trans}` });
          await app.waitText('Are you sure you want to delete');
          await app.click('#btnYes', { insideModal: true });
          await app.sleep(3);
        }
      }
      await os.home(app);
    });
  }
});

/** Master > Other Master > Transport (side menu search, as TC_CMAS_124). */
async function transportList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Transport', { insideModal: true, note: 'Menu search: Transport' });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${MENU}"]`, { insideModal: true, note: MENU });
  await app.waitText('Transport');
  await app.sleep(2);
}

/** Station Others (typeahead; as os.createParty, live-verified). */
async function stationOthers(app: App): Promise<void> {
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
}
