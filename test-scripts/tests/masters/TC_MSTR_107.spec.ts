// TC_MSTR_107: New party (own data), On Account, opening balance 1234.50 Dr, save   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself: its own new party QA_OB_Dr_107_<time> (the sheet's QA_OB_Dr_1 / "QA_OB_<ddmm>_<n>":
// a fresh name each run), Sundry Debtors, Station Others, Mobile 9876543210 (as the sheet and the live pack use).
// Expected (sheet): toast "Record saved successfully." after F10 Save; the party row shows Ledger Name, Station Others and
// ₹ Balance "1,234.500 Dr" (3 decimals, Dr side); no bill-wise "Opening Balance" window opens (On Account).
// Screens (backend/knowledge/e2e_specs/opening-balance-entry.md, seen live 08-Oct-2026 in the garments account):
// /partymaster/opening-ledger (Master > Opening Balance > Ledger, heading "Opening Balance"), search box #SearchBox,
// columns Ledger Name / Station / ₹ Balance / Action; Create/F2 -> 'Create Party' with #txtlegername, #drpAccountGroup,
// #ddlstation (listbox > option), #txtMobile, #ddlBalancingMethod, #txtOpeningBalance, #ddlIsDebitCredit; F10 Save.
// The list columns are found by their header text.
// Company: QA Garment (sheet).
// Destructive: creates one party with an opening balance. Clean-up tries to delete it (a party with an opening balance
// may be refused, "Transaction Available", masters.md NEEDS DECISION 3; it then stays, a fresh name each run).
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

test('New party (own data), On Account, opening balance 1234.50 Dr, save → "Record saved successfully." → list row: Station Others, ₹ Balance 1,234.500 Dr; no bill-wise window',
  { tag: ['@TC_MSTR_107', '@p2', '@masters', '@opening'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_107', createsData: true });
  const name = os.freshName('QA_OB_Dr_107');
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

    await test.step('3. Ledger Name: type QA_OB_Dr_1', async () => {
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

    await test.step('8. Opening Balance ₹: type 1234.50', async () => {
      await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
      await app.press('Control+a', { target: '#txtOpeningBalance' });
      await app.fill('#txtOpeningBalance', '1234.50', { note: 'Opening Balance 1234.50' });
    });

    await test.step('9. Dr/Cr select next to the amount: choose "Dr"', async () => {
      await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
    });

    await test.step('10. Press F10 or click "F10 Save"', async () => {
      said = await f10(app);
      halt(app);
      saved = /saved successfully/i.test(said);
      const win = await billWiseWindow(app);
      await app.screenshot('TC_MSTR_107_saved');
      expect(said, 'toast "Record saved successfully." after F10 Save').toMatch(/Record saved successfully\./i);
      expect(win, 'no bill-wise "Opening Balance" window opens (On Account needs no bill details)').toBe('');
    });

    await test.step('11. Back on Master > Opening Balance > Ledger, type QA_OB_Dr_1 in the "Search" box', async () => {
      await obList(app);
      await app.fill(OB_SEARCH, name, { note: `Search ${name}` });
      await app.sleep(3);
    });

    await test.step('12. Read the "₹ Balance" column of the party row', async () => {
      halt(app);
      const row = await listRow(app, name);
      await app.note(`Opening Balance list row of ${name}: ${JSON.stringify(row)}`);
      expect(row, `the party row ${name} is listed`).toBeTruthy();
      expect(row!.name, 'Ledger Name').toBe(name);
      expect(row!.station, 'Station Others').toBe('Others');
      expect(row!.balance, '₹ Balance "1,234.500 Dr" (3 decimals, Dr side)').toBe('1,234.500 Dr');
      await os.home(app);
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

/** Text of an open bill-wise "Opening Balance" window ('' when none is open). */
async function billWiseWindow(app: App): Promise<string> {
  const t = ((await app.page.locator(`${MODAL}:visible`).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
  return /Opening Balance/i.test(t) && /Bill/i.test(t) ? t : '';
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
