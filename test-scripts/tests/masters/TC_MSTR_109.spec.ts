// TC_MSTR_109: Change an existing (own) party's opening balance from the Opening Balance list (Edit/F3) to another amount and side   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: its own party QA_OB_Chg_109_<time> (the sheet's QA_OB_Chg_1, a fresh name each run),
// made first with Balancing Method On Account and Opening Balance 1000 Dr (the steps of TC_MSTR_107), Mobile 9876543210.
// Expected (sheet): toast "Record saved successfully." (or "Record updated successfully."); the list shows "400.000 Cr" for
// the party and the old 1,000.000 Dr is gone; the reopened form shows Opening Balance 400.000 and side Cr.
// Screens (backend/knowledge/e2e_specs/opening-balance-entry.md OB-C, seen live 08-Oct-2026 in the garments account):
// /partymaster/opening-ledger, #SearchBox, columns Ledger Name / Station / ₹ Balance / Action, row "Edit/F3" -> 'Modify
// Party', #txtOpeningBalance, #ddlIsDebitCredit, F10. The list columns are found by their header text.
// Company: QA Garment (sheet).
// Destructive: creates one party with an opening balance and changes it. Clean-up tries to delete it (a party with an
// opening balance may be refused, "Transaction Available"; it then stays, a fresh name each run).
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

test("Change an existing (own) party's opening balance from the Opening Balance list (Edit/F3) to another amount and side → 1,000.000 Dr → Edit/F3 → 400 Cr → list 400.000 Cr, form 400.000 Cr",
  { tag: ['@TC_MSTR_109', '@p2', '@masters', '@opening'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_109', createsData: true });
  const name = os.freshName('QA_OB_Chg_109');
  let saved = false;

  try {
    // precondition: own party QA_OB_Chg_1, On Account, Opening Balance 1000 Dr (steps of TC_MSTR_107)
    await app.useCompany(COMPANY);
    await obList(app);
    await app.press('F2', { note: 'Create/F2' });
    await app.waitText('Create Party');
    await app.sleep(3);
    await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
    await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account group Sundry Debtors' });
    await app.fill('#ddlstation', 'Others', { note: 'Station' });
    await app.sleep(2);
    await app.click(OPTION('Others'), { note: 'Station Others' });
    await app.fill('#txtMobile', '9876543210', { note: 'Mobile 9876543210' });
    await app.select('#ddlBalancingMethod', 'On Account', { note: 'Balancing Method On Account' });
    await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
    await app.press('Control+a', { target: '#txtOpeningBalance' });
    await app.fill('#txtOpeningBalance', '1000', { note: 'Opening Balance 1000' });
    await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
    const made = await f10(app);
    halt(app);
    saved = /saved successfully/i.test(made);
    expect(made, `precondition: ${name} with 1000 Dr is saved`).toMatch(/Record saved successfully/i);

    await test.step('1. Open Master > Opening Balance > Ledger', async () => {
      await obList(app);
    });

    await test.step('2. Type QA_OB_Chg_1 in the "Search" box; the list shows "1,000.000 Dr"', async () => {
      await app.fill(OB_SEARCH, name, { note: `Search ${name}` });
      await app.sleep(3);
      halt(app);
      const row = await listRow(app, name);
      expect(row?.balance, 'the list shows "1,000.000 Dr"').toBe('1,000.000 Dr');
    });

    await test.step('3. Click "Edit/F3" on that row (or select it and press F3): the "Modify Party" form opens with Ledger Name QA_OB_Chg_1', async () => {
      await app.click(ROW_BTN(name, 'Grideditbtn'), { note: `Edit/F3 ${name}` });
      await app.waitText('Modify Party');
      await app.sleep(2);
      await app.assertValue('#txtlegername', name, { note: `Ledger Name ${name}` });
    });

    await test.step('4. Opening Balance ₹: select the old amount (Ctrl+A) and type 400', async () => {
      await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
      await app.press('Control+a', { target: '#txtOpeningBalance' });
      await app.fill('#txtOpeningBalance', '400', { note: 'Opening Balance 400' });
    });

    await test.step('5. Dr/Cr select: change it to "Cr"', async () => {
      await app.select('#ddlIsDebitCredit', 'Cr', { note: 'Cr' });
    });

    await test.step('6. Press F10 or click "F10 Update" / "F10 Save"', async () => {
      const said = await f10(app);
      halt(app);
      await app.screenshot('TC_MSTR_109_updated');
      expect(said, 'toast "Record saved successfully." (or "Record updated successfully.")').toMatch(/Record (saved|updated) successfully\./i);
    });

    await test.step('7. Search QA_OB_Chg_1 again and read the "₹ Balance" column', async () => {
      await obList(app);
      await app.fill(OB_SEARCH, name, { note: `Search ${name}` });
      await app.sleep(3);
      halt(app);
      const row = await listRow(app, name);
      await app.note(`List row after the change: ${JSON.stringify(row)}`);
      expect(row?.balance, 'the list shows "400.000 Cr" for the party').toBe('400.000 Cr');
      expect(row?.balance, 'the old 1,000.000 Dr is gone').not.toContain('1,000.000');
    });

    await test.step('8. Click "Edit/F3" again, read the Opening Balance ₹ field and the Dr/Cr select, then press Esc to close without saving', async () => {
      await app.click(ROW_BTN(name, 'Grideditbtn'), { note: `Edit/F3 ${name}` });
      await app.waitText('Modify Party');
      await app.sleep(2);
      halt(app);
      const amount = (await app.page.locator('#txtOpeningBalance').inputValue()).trim();
      const side = await app.page.locator('#ddlIsDebitCredit').evaluate((e) => {
        const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
      });
      await app.screenshot('TC_MSTR_109_reopened');
      expect(amount, 'the reopened form shows Opening Balance 400.000').toBe('400.000');
      expect(side, 'and side Cr').toBe('Cr');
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
