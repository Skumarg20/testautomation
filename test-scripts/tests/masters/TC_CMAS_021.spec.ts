// TC_CMAS_021: Bill No over 16 characters and Remark over 35 in the opening bill grid are cut   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). No old script.
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_BBB_Open_CMAS_021_<time> (the sheet's QA_BBB_Open),
// made from 'Select Party' of an unsaved sale bill (outstandingMoreSteps.newParty, live-verified by FE_OS_010); deleted at the end.
// Data note: the bill-wise window opens from the Opening Balance of Modify Party (Enter); an opening of 1000 Dr is typed
// there first so the window has an amount to split; it is never saved.
// Expected limits: KB opening-balance-and-ecommerce.md#2-3 (Bill No maxLength 16, Remark maxLength 35). The keys are
// typed one by one (as a person would), so the field's maxlength applies.
// Sheet note: the Remark text 'QA remark text to test the limit 12345678' has 41 characters (the sheet says 40); either
// way the first 35 must be kept.
// QUESTION: e2e_specs/opening-balance-entry.md (live 08-Oct-2026) saw NO bill-wise window for a Bill By Bill party; the
// sheet's window is asserted.
// Destructive: creates one ledger (deleted at the end); nothing in the window is saved.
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

const OB_TITLE = 'Bill No';
const OB_WIN = '(//ngb-modal-window[.//*[starts-with(normalize-space(),"Bill No")]])[last()]';
const BILL_NO = 'QA-BILL-123456789012';                       // 20 characters
const REMARK = 'QA remark text to test the limit 12345678';   // over 35 characters

test('Bill No over 16 characters and Remark over 35 in the opening bill grid are cut → Bill By Bill party → F3 → bill-wise Opening Balance window → Bill No 20 chars keeps 16 (QA-BILL-12345678), Remark keeps 35, no error → Esc',
  { tag: ['@TC_CMAS_021', '@p3', '@masters', '@ledger', '@opening'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_021', createsData: true });
  const party = os.freshName('QA_BBB_Open_CMAS_021');
  let toasts: () => Promise<string> = async () => '';
  let keptBill = '';
  let keptRemark = '';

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
    });

    await test.step('4. Open the bill-wise Opening Balance window', async () => {
      await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
      await app.press('Control+a', { target: '#txtOpeningBalance' });
      await app.fill('#txtOpeningBalance', 1000, { note: 'Opening 1000 (see the data note; not saved)' });
      await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
      await app.press('Enter', { target: '#txtOpeningBalance', note: 'Enter: the bill-wise Opening Balance window' });
      await app.assertVisible(`xpath=${OB_WIN}`, { note: 'the bill-wise Opening Balance window is open' });
      await app.sleep(2);
      toasts = os.watchToasts(app);
    });

    await test.step('5. In Bill No type 20 characters: QA-BILL-123456789012', async () => {
      keptBill = await typeInCell(app, /^bill\s*no/i, BILL_NO);
    });

    await test.step('6. In Remark type 40 characters: QA remark text to test the limit 12345678', async () => {
      keptRemark = await typeInCell(app, /^remark/i, REMARK);
    });

    await test.step('7. Count the characters kept in each cell', async () => {
      halt(app);
      await app.screenshot('TC_CMAS_021');
      expect(keptBill, 'Bill No keeps only 16 characters (QA-BILL-12345678)').toBe(BILL_NO.slice(0, 16));
      expect(keptBill.length).toBe(16);
      expect(keptRemark, 'Remark keeps only 35 characters').toBe(REMARK.slice(0, 35));
      expect(keptRemark.length).toBe(35);
      const said = `${await toasts()} | ${await oms.windowsText(app)}`;
      expect(said, 'No error is shown').not.toMatch(/error|invalid|not allowed|maximum|exceed/i);
    });

    await test.step('8. Press Esc without saving', async () => {
      await os.home(app);   // Esc out of the window and Modify Party, "close?" Yes
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteLedger(app, party);
      await os.home(app);
    });
  }
});

/** Row 1 of the bill-wise window: open the cell whose header matches `header`, type `text` key by key, Enter.
 *  Returns what the cell keeps (its editor's value before Enter; the cell text after Enter when they differ). */
async function typeInCell(app: App, header: RegExp, text: string): Promise<string> {
  const colId = await app.page.evaluate(({ title, src, flags }) => {
    const re = new RegExp(src, flags);
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length
      && ((e as HTMLElement).innerText || '').includes(title)).pop();
    const h = m && [...m.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    return h ? h.getAttribute('col-id') : null;
  }, { title: OB_TITLE, src: header.source, flags: header.flags });
  if (!colId) throw new Error(`The bill-wise window has no column ${header}`);
  const cell = `xpath=(${OB_WIN}//div[@row-index="0"]//div[@col-id="${colId}"])[1]`;
  await app.dblclick(cell, { insideModal: true, note: `Row 1: ${colId}` });
  await app.sleep(0.8);
  const input = app.page.locator(`${cell}//input`).first();
  await input.waitFor({ state: 'visible', timeout: 8000 });
  await input.press('Control+a');
  await input.pressSequentially(text, { delay: 40 });
  const typed = (await input.inputValue()).trim();
  await input.press('Enter');
  await app.sleep(1);
  const shown = ((await app.page.locator(cell).first().innerText().catch(() => '')) || '').trim();
  await app.note(`${colId}: typed ${text.length} characters, the editor kept '${typed}' (${typed.length}), the cell shows '${shown}'`);
  return shown && shown !== typed ? shown : typed;
}
