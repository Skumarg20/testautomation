// TC_CMAS_022: Adjusted opening bill rows are read-only   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). No old script.
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Test data the script makes itself (precondition "QA_BBB_Open has opening bill QA-OB-1 already adjusted by a Receipt"):
//   - a NEW Bill-By-Bill debtor QA_BBB_Open_CMAS_022_<time> (outstandingMoreSteps.newParty, live-verified by FE_OS_010);
//   - its opening 1500 Dr split bill-wise into QA-OB-1 = 1000 and QA-OB-2 = 500 (QA-OB-2 is the unadjusted row the
//     expected result talks about), saved with Update;
//   - a Receipt of 1000 adjusted 'Agst Ref' against QA-OB-1 (os.receipt, live-verified by FE_OS_*).
//   Clean-up: the receipt is deleted, then the ledger.
// Screens: the bill-wise 'Opening Balance' window is NOT seen live (KB opening-balance-and-ecommerce.md#2-3: columns
// S.No., Date, Bill No, Days, Bill Value Dr/Cr, Balance Amount Dr/Cr, Remark; a row is not editable when isBillAdjusted = 1).
// The grid's row-delete key is not known: the Delete key is pressed on the selected row.
// QUESTION: the KB marks it UNVERIFIED whether deleting the adjusted row is also blocked; read-only is taken to include it,
// so the row must still be there after the delete try.
// QUESTION: e2e_specs/opening-balance-entry.md (live 08-Oct-2026) saw NO bill-wise window for a Bill By Bill party; the
// sheet's window is asserted.
// Destructive: creates a ledger with an opening balance and a receipt; both are deleted at the end.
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

const OB_TITLE = 'Bill No';
const OB_WIN = '(//ngb-modal-window[.//*[starts-with(normalize-space(),"Bill No")]])[last()]';
const BILLS = [{ no: 'QA-OB-1', value: 1000 }, { no: 'QA-OB-2', value: 500 }];
const OPENING = BILLS.reduce((s, b) => s + b.value, 0);   // 1500

test('Adjusted opening bill rows are read-only → Bill By Bill party with opening bills QA-OB-1 (adjusted by a receipt) and QA-OB-2 → F3 → bill-wise window → QA-OB-1 Bill No / Bill Value cannot be changed or deleted; QA-OB-2 stays editable → Esc',
  { tag: ['@TC_CMAS_022', '@p2', '@masters', '@ledger', '@opening'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_022', createsData: true });
  const party = os.freshName('QA_BBB_Open_CMAS_022');
  let receiptMade = false;

  try {
    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(os.COMPANY);
      // precondition: the party, its bill-wise opening and the receipt adjusted against QA-OB-1
      await oms.newParty(app, party);
      await openModify(app, party);
      await openBillWise(app, OPENING);
      for (let i = 0; i < BILLS.length; i++) {
        await rs.gridCell(app, OB_TITLE, i, /^bill\s*no/i, BILLS[i].no);
        await rs.gridCell(app, OB_TITLE, i, /^bill\s*value/i, BILLS[i].value);
      }
      await app.click(`xpath=(${OB_WIN}//button[contains(normalize-space(),"Save")])[1]`, { insideModal: true, note: 'Save the bill-wise rows' });
      await app.sleep(2);
      const said = await f10(app);
      halt(app);
      expect(said, `precondition: the opening ${OPENING} Dr with its bills is saved`).toMatch(/Record Updated Successfully/i);
      await os.receipt(app, party, BILLS[0].value, [BILLS[0].no]);
      receiptMade = true;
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
    });

    await test.step('4. Open the bill-wise Opening Balance window', async () => {
      await app.press('Enter', { target: '#txtOpeningBalance', note: 'Opening Balance: Enter opens the bill-wise window' });
      await app.assertVisible(`xpath=${OB_WIN}`, { note: 'the bill-wise Opening Balance window is open' });
      await app.sleep(2);
      halt(app);
      for (const b of BILLS) expect(await rowIndex(app, b.no), `row ${b.no} is in the window`).not.toBeNull();
    });

    await test.step('5. Click the QA-OB-1 row and try to change Bill Value', async () => {
      await tryType(app, BILLS[0].no, /^bill\s*value/i, '999');
      await tryType(app, BILLS[0].no, /^bill\s*no/i, 'QA-OB-9');
      halt(app);
      await app.screenshot('TC_CMAS_022_adjusted_row');
      expect(os.num(await cellText(app, BILLS[0].no, /^bill\s*value/i)), 'The adjusted row is read-only: Bill Value cannot be changed').toBe(BILLS[0].value);
      expect(await rowIndex(app, BILLS[0].no), 'The adjusted row is read-only: Bill No cannot be changed').not.toBeNull();
      // Unadjusted rows remain editable: the Bill Value of QA-OB-2 opens an editor
      expect(await opensEditor(app, BILLS[1].no, /^bill\s*value/i), 'Unadjusted rows remain editable (QA-OB-2 Bill Value)').toBe(true);
    });

    await test.step('6. Try to delete the row', async () => {
      const cell = await cellPath(app, BILLS[0].no, /^bill\s*no/i);
      await app.click(cell, { insideModal: true, note: `Select the row ${BILLS[0].no}` });
      await app.press('Delete', { note: 'Delete key on the adjusted row' });
      await app.sleep(1.5);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Confirmation: Yes (when asked)' });
      await app.sleep(1.5);
      halt(app);
      await app.screenshot('TC_CMAS_022_delete_try');
      expect(await rowIndex(app, BILLS[0].no), 'The adjusted row cannot be deleted (still in the window)').not.toBeNull();
    });

    await test.step('7. Press Esc without saving', async () => {
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (receiptMade) await os.deleteReceipt(app, party);
      await deleteLedger(app, party);
      await os.home(app);
    });
  }
});

/** In the open Modify Party: Opening Balance = `amount` Dr, Enter -> the bill-wise window. */
async function openBillWise(app: App, amount: number): Promise<void> {
  await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
  await app.press('Control+a', { target: '#txtOpeningBalance' });
  await app.fill('#txtOpeningBalance', amount, { note: `Opening ${amount}` });
  await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
  await app.press('Enter', { target: '#txtOpeningBalance', note: 'Enter: the bill-wise Opening Balance window' });
  await app.assertVisible(`xpath=${OB_WIN}`, { note: 'the bill-wise Opening Balance window is open' });
  await app.sleep(2);
}

/** col-id of the bill-wise window's column whose header matches `header`. */
async function colId(app: App, header: RegExp): Promise<string> {
  const id = await app.page.evaluate(({ title, src, flags }) => {
    const re = new RegExp(src, flags);
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length
      && ((e as HTMLElement).innerText || '').includes(title)).pop();
    const h = m && [...m.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    return h ? h.getAttribute('col-id') : null;
  }, { title: OB_TITLE, src: header.source, flags: header.flags });
  if (!id) throw new Error(`The bill-wise window has no column ${header}`);
  return id;
}

/** row-index of the row whose Bill No is `no` (null when it is not there). */
async function rowIndex(app: App, no: string): Promise<string | null> {
  const bill = await colId(app, /^bill\s*no/i);
  return app.page.locator(`xpath=(${OB_WIN}//div[@role="row"][.//div[@col-id="${bill}"][normalize-space()="${no}"]])[1]`)
    .getAttribute('row-index', { timeout: 3000 }).catch(() => null);
}

async function cellPath(app: App, no: string, header: RegExp): Promise<string> {
  const idx = await rowIndex(app, no);
  if (idx === null) throw new Error(`No row ${no} in the bill-wise window`);
  return `xpath=(${OB_WIN}//div[@row-index="${idx}"]//div[@col-id="${await colId(app, header)}"])[1]`;
}

async function cellText(app: App, no: string, header: RegExp): Promise<string> {
  return ((await app.page.locator(await cellPath(app, no, header)).first().innerText().catch(() => '')) || '').trim();
}

/** Double-click the cell; does an editor (an enabled input) open? The editor is left with Esc. */
async function opensEditor(app: App, no: string, header: RegExp): Promise<boolean> {
  const cell = await cellPath(app, no, header);
  await app.dblclick(cell, { insideModal: true, note: `${no}: open the cell` });
  await app.sleep(0.8);
  const input = app.page.locator(`${cell}//input`).first();
  const ok = (await input.isVisible().catch(() => false)) && (await input.isEditable().catch(() => false));
  if (ok) await input.press('Escape').catch(() => undefined);
  await app.note(`${no} ${header}: editor ${ok ? 'opened' : 'did not open'}`);
  return ok;
}

/** Try to type `text` into the cell of row `no` (when an editor opens) and Enter. */
async function tryType(app: App, no: string, header: RegExp, text: string): Promise<void> {
  const cell = await cellPath(app, no, header);
  await app.dblclick(cell, { insideModal: true, note: `${no}: try to edit` });
  await app.sleep(0.8);
  const input = app.page.locator(`${cell}//input`).first();
  if (await input.isEditable({ timeout: 1500 }).catch(() => false)) {
    await input.press('Control+a').catch(() => undefined);
    await input.pressSequentially(text, { delay: 40 }).catch(() => undefined);
    await input.press('Enter').catch(() => undefined);
    await app.note(`${no} ${header}: an editor opened and '${text}' was typed`);
  } else {
    await app.note(`${no} ${header}: no editor opened (read-only)`);
  }
  await app.sleep(1);
}
