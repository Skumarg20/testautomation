// TC_CMAS_019: Bill-wise opening balance saved with required cells empty shows 'Please enter the required details!'   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). No old script.
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_BBB_Open_CMAS_019_<time> (the sheet's QA_BBB_Open),
// made from 'Select Party' of an unsaved sale bill (outstandingMoreSteps.newParty, live-verified by FE_OS_010); deleted at the end.
// Data note: the precondition ledger has an opening of 1000 Dr; here the 1000 Dr is typed in the Modify Party form just
// before Enter opens the bill-wise window (step 4) and is never saved, so the ledger can be deleted afterwards.
// Screens (NOT seen live): the bill-wise 'Opening Balance' window (AddOpeningBalanceLedger; KB opening-balance-and-ecommerce.md#2-3:
// S.No., Date, Bill No, Days, Bill Value Dr/Cr, Balance Amount Dr/Cr, Remark; save -> AlertMsg.ValidRequiredData).
// The grid's add-row key is not known: the new row is started by typing only its Remark (Bill No and Bill Value stay empty).
// QUESTION: e2e_specs/opening-balance-entry.md (live 08-Oct-2026) saw NO bill-wise window open on Enter or save for a Bill
// By Bill party, while TC_CMAS_018 / TC_MSTR_089 expect it; the sheet's window is asserted.
// Destructive: creates one ledger (deleted at the end); the opening is never saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as oms from '../../lib/outstandingMoreSteps';
import * as rs from '../../lib/outstandingReportSteps';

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

const OB_WIN = '(//ngb-modal-window[.//*[starts-with(normalize-space(),"Bill No")]])[last()]';

test("Bill-wise opening balance saved with required cells empty shows 'Please enter the required details!' → Bill By Bill party → F3 → Opening 1000 Dr, Enter → new row without Bill No / Bill Value → Save → alert, window stays open, nothing saved",
  { tag: ['@TC_CMAS_019', '@p2', '@masters', '@ledger', '@opening'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_019', createsData: true });
  const party = os.freshName('QA_BBB_Open_CMAS_019');

  try {
    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(os.COMPANY);
      await oms.newParty(app, party);   // precondition: the Bill By Bill ledger of this case
      await ledgerList(app);
    });

    await test.step('2. Type QA_BBB_Open in the search box and select the row', async () => {
      await search(app, party);
      await app.click(`xpath=${ROW(party)}//div[@col-id="LedgerName"]`, { note: `Select the row ${party}` });
    });

    await test.step('3. Press F3 (or click the Edit icon); the Modify Ledger window opens', async () => {
      await app.click(`xpath=${ROW(party)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit icon (F3)' });
      await app.waitText('Modify Party');
      await app.sleep(2);
      await app.assertValue('#txtlegername', party);
      halt(app);
      expect(await selectedText(app, '#ddlBalancingMethod'), 'precondition: Bill By Bill').toBe('Bill By Bill');
    });

    await test.step('4. Go to Opening Balance and press Enter to open the bill-wise window', async () => {
      await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
      await app.press('Control+a', { target: '#txtOpeningBalance' });
      await app.fill('#txtOpeningBalance', 1000, { note: 'Opening 1000 (precondition value, not saved)' });
      await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
      await app.press('Enter', { target: '#txtOpeningBalance', note: 'Enter: the bill-wise Opening Balance window' });
      await app.assertVisible(`xpath=${OB_WIN}`, { note: 'the bill-wise Opening Balance window is open' });
      await app.sleep(2);
    });

    await test.step('5. Add a new row; leave Bill No and Bill Value empty', async () => {
      await rs.gridCell(app, 'Bill No', 0, /^remark/i, 'QA row without bill');
    });

    await test.step('6. Click Save in the window', async () => {
      const toasts = os.watchToasts(app);
      await app.click(`xpath=(${OB_WIN}//button[contains(normalize-space(),"Save")])[1]`, { insideModal: true, note: 'Save in the window' });
      await app.sleep(3);
      const said = `${await toasts()} | ${await oms.windowsText(app)}`;
      halt(app);
      await app.screenshot('TC_CMAS_019');
      expect(said, "Alert 'Please enter the required details!'").toMatch(/Please enter the required details!/i);
      // the alert may be its own window: close it (OK) and look at the bill-wise window behind it
      await app.click('xpath=(//ngb-modal-window)[last()][not(.//*[starts-with(normalize-space(),"Bill No")])]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"]',
        { optional: true, insideModal: true, note: 'Alert: OK (when it is a window)' });
      await app.sleep(1);
      await app.assertVisible(`xpath=${OB_WIN}`, { note: 'The window stays open' });
      // nothing is saved: leave without saving, reopen the ledger: still no opening balance
      await os.home(app);   // Esc out of the window and of Modify Party without saving
      await openModify(app, party);
      const ob = await app.readValue('#txtOpeningBalance', 'ob019', { note: 'Opening Balance after the refused save' });
      halt(app);
      expect(os.num(ob), 'nothing is saved: the opening balance is still 0').toBe(0);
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
