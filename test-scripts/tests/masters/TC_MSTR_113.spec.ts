// TC_MSTR_113: Zero opening balance   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: its own new party QA_OB_Zero_113_<time> (the sheet's QA_OB_Zero_1, a fresh name each
// run), Sundry Debtors, Station Others, Mobile 9876543210, On Account, Opening Balance 0 Dr.
// Expected (sheet): the party saves with toast "Record saved successfully."; the list row shows no balance (blank or 0.000)
// in ₹ Balance, the exact display recorded in the step log; no error such as "amount required" appears.
// Screens (backend/knowledge/e2e_specs/opening-balance-entry.md, seen live 08-Oct-2026 in the garments account):
// /partymaster/opening-ledger (heading "Opening Balance"), #SearchBox, columns Ledger Name / Station / ₹ Balance / Action;
// 'Create Party' #txtlegername, #drpAccountGroup, #ddlstation, #txtMobile, #ddlBalancingMethod, #txtOpeningBalance,
// #ddlIsDebitCredit; row "Edit/F3" -> 'Modify Party'. The list columns are found by their header text.
// Company: QA Garment (sheet).
// Destructive: creates one party with a zero opening balance; the clean-up deletes it.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Garment';
const MODAL = 'ngb-modal-window';
const OB_SEARCH = 'input#SearchBox >> visible=true';
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
/** a button of the list row whose cells show `n` (a pinned column may be a separate row element with the same row-index) */
const ROW_BTN = (n: string, id: string) => `xpath=(//div[@role="row"][@row-index=(//div[@role="row"][.//div[@col-id][normalize-space()="${n}"]]/@row-index)]//button[starts-with(@id,"${id}")])[1]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Zero opening balance → new party, On Account, opening 0 Dr → "Record saved successfully.", no "amount required" → ₹ Balance blank or 0.000 → Edit/F3 shows the zero',
  { tag: ['@TC_MSTR_113', '@p2', '@masters', '@opening'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_113', createsData: true });
  const name = os.freshName('QA_OB_Zero_113');
  let said = '';
  let saved = false;

  try {
    await app.useCompany(COMPANY);

    await test.step('1. Open Master > Opening Balance > Ledger (page heading "Opening Balance", list with columns Ledger Name, Station, ₹ Balance, Action)', async () => {
      await obList(app);
    });

    await test.step('2. Click "Create/F2" (or press F2): the "Create Party" form opens', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
    });

    await test.step('3. Ledger Name: type QA_OB_Zero_1', async () => {
      await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
    });

    await test.step('4. Account group: keep "Sundry Debtors" (party ledger)', async () => {
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account group Sundry Debtors' });
    });

    await test.step('5. Station: type "Others" and pick it from the drop-down list', async () => {
      await app.fill('#ddlstation', 'Others', { note: 'Station' });
      await app.sleep(2);
      await app.click(OPTION('Others'), { note: 'Station Others' });
    });

    await test.step('6. Mobile: type 9876543210', async () => {
      await app.fill('#txtMobile', '9876543210', { note: 'Mobile 9876543210' });
    });

    await test.step('7. Balancing Method: select "On Account"', async () => {
      await app.select('#ddlBalancingMethod', 'On Account', { note: 'Balancing Method On Account' });
    });

    await test.step('8. Opening Balance ₹: type 0', async () => {
      await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
      await app.press('Control+a', { target: '#txtOpeningBalance' });
      await app.fill('#txtOpeningBalance', '0', { note: 'Opening Balance 0' });
    });

    await test.step('9. Dr/Cr select next to the amount: choose "Dr"', async () => {
      await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
    });

    await test.step('10. Press F10 or click "F10 Save"', async () => {
      said = await f10(app);
      halt(app);
      saved = /saved successfully/i.test(said);
      await app.screenshot('TC_MSTR_113_saved');
      await app.note(`F10 with Opening Balance 0: ${said || '(no message)'}`);
      expect(said, 'the party saves: toast "Record saved successfully."').toMatch(/Record saved successfully\./i);
      expect(said, 'no error such as "amount required" appears').not.toMatch(/required|invalid|amount/i);
    });

    await test.step('11. Back on Master > Opening Balance > Ledger, type QA_OB_Zero_1 in the "Search" box', async () => {
      await obList(app);
      await app.fill(OB_SEARCH, name, { note: `Search ${name}` });
      await app.sleep(3);
    });

    await test.step('12. Read the "₹ Balance" column of the party row', async () => {
      halt(app);
      const row = await listRow(app, name);
      await app.note(`Opening Balance list row of ${name}: ${JSON.stringify(row)}`);
      expect(row, `the party row ${name} is listed`).toBeTruthy();
      await app.note(`₹ Balance shown for a zero opening: '${row!.balance}'`);
      expect(row!.balance, 'the list row shows no balance (blank or 0.000) in ₹ Balance').toMatch(/^(0\.000( Dr| Cr)?)?$/);
    });

    await test.step('13. Click "Edit/F3", read the Opening Balance ₹ field, then press Esc', async () => {
      await app.click(ROW_BTN(name, 'Grideditbtn'), { note: `Edit/F3 ${name}` });
      await app.waitText('Modify Party');
      await app.sleep(2);
      halt(app);
      const amount = (await app.page.locator('#txtOpeningBalance').inputValue()).trim();
      await app.note(`Reopened: Opening Balance '${amount}'`);
      await app.screenshot('TC_MSTR_113_reopened');
      expect(os.num(amount), 'the reopened Opening Balance is 0').toBe(0);
      expect(await os.seen(app, 'required'), 'no error such as "amount required" appears').toBe(false);
      await os.home(app);   // Esc, close without saving
    });
  } finally {
    await app.cleanup(async () => {
      if (!saved) return;
      await obList(app);
      await app.fill(OB_SEARCH, name, { note: `Search ${name}` });
      await app.sleep(3);
      await app.click(ROW_BTN(name, 'Griddeletetbtn'), { optional: true, note: `Clean-up: delete ${name}` });
      await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
      await app.sleep(3);
      await os.home(app);
    });
  }
});

// ------------------------------------------------------------------------------------------------ local steps

/** Master > Opening Balance > Ledger (/partymaster/opening-ledger): the "Opening Balance" list. */
async function obList(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/partymaster/opening-ledger', { note: 'Master > Opening Balance > Ledger' });
  await app.waitText('Opening Balance');
  await app.sleep(3);
}

/** F10 on the open form; returns the toasts seen (waits up to 8 s for the first one). */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** The list row of `name`: Ledger Name, Station and ₹ Balance cells (columns found by their header text). */
async function listRow(app: App, name: string): Promise<{ name: string; station: string; balance: string } | null> {
  return app.page.evaluate((n) => {
    const col = (re: RegExp) => [...document.querySelectorAll('.ag-header-cell[col-id]')]
      .find((h) => re.test(((h as HTMLElement).innerText || '').trim()))?.getAttribute('col-id') || '';
    const cName = col(/ledger\s*name/i);
    const cStation = col(/^station/i);
    const cBal = col(/balance/i);
    const cells = [...document.querySelectorAll(`[role=row][row-index] [col-id="${cName}"]`)]
      .filter((c) => !c.closest('.ag-header') && ((c as HTMLElement).innerText || '').trim() === n);
    if (!cells.length) return null;
    const idx = cells[0].closest('[role=row]')!.getAttribute('row-index');
    const cell = (id: string) => ([...document.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${id}"]`)]
      .map((c) => ((c as HTMLElement).innerText || '').trim()).find(Boolean) || '');
    return { name: cell(cName), station: cell(cStation), balance: cell(cBal) };
  }, name).catch(() => null);
}
