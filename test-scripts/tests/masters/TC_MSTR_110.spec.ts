// TC_MSTR_110: Party with Bill By Bill and an opening balance   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: its own new party QA_OB_Bill_110_<time> (the sheet's QA_OB_Bill_1, a fresh name each
// run), Sundry Debtors, Station Others, Mobile 9876543210, Bill By Bill, Opening Balance 1500 Dr.
// Expected (sheet): the bill-wise "Opening Balance" window appears for a Bill By Bill party (Amount fixed, empty bill
// grid); after saving, toast "Record saved successfully." and the list shows "1,500.000 Dr" for the party.
// The window check is a soft assertion (the test fails when it does not open, and still checks the save and the list).
// Screens (backend/knowledge/e2e_specs/opening-balance-entry.md, seen live 08-Oct-2026 in the garments account):
// /partymaster/opening-ledger, #SearchBox, columns Ledger Name / Station / ₹ Balance / Action; 'Create Party' fields
// #txtlegername, #drpAccountGroup, #ddlstation, #txtMobile, #ddlBalancingMethod, #txtOpeningBalance, #ddlIsDebitCredit;
// party form save #btn-Save (F10). The window's own save: its button with "Save" in its text.
// Company: QA Garment (sheet).
// Destructive: creates one party with an opening balance. Clean-up tries to delete it (a party with an opening balance
// may be refused, "Transaction Available"; it then stays, a fresh name each run).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Garment';
const MODAL = 'ngb-modal-window';
const OB_SEARCH = 'input#SearchBox >> visible=true';
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
const ROW_BTN = (n: string, id: string) => `xpath=(//div[@role="row"][@row-index=(//div[@role="row"][.//div[@col-id][normalize-space()="${n}"]]/@row-index)]//button[starts-with(@id,"${id}")])[1]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Party with Bill By Bill and an opening balance → 1500 Dr → F10 → bill-wise "Opening Balance" window (Amount 1500) → saved → list 1,500.000 Dr',
  { tag: ['@TC_MSTR_110', '@p2', '@masters', '@opening'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_110', createsData: true });
  const name = os.freshName('QA_OB_Bill_110');
  const toasts = { all: '' };
  let windowText = '';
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

    await test.step('3. Ledger Name: type QA_OB_Bill_1', async () => {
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

    await test.step('7. Balancing Method: select "Bill By Bill"', async () => {
      await app.select('#ddlBalancingMethod', 'Bill By Bill', { note: 'Balancing Method Bill By Bill' });
    });

    await test.step('8. Opening Balance ₹: type 1500', async () => {
      await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
      await app.press('Control+a', { target: '#txtOpeningBalance' });
      await app.fill('#txtOpeningBalance', '1500', { note: 'Opening Balance 1500' });
    });

    await test.step('9. Dr/Cr select next to the amount: choose "Dr"', async () => {
      await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
    });

    await test.step('10. Press F10 or click "F10 Save"', async () => {
      const watch = os.watchToasts(app);
      await app.press('F10', { note: 'F10 Save' });
      for (let i = 0; i < 24; i++) {
        windowText = await openingWindow(app);
        if (windowText || (await watch())) break;
        await app.page.waitForTimeout(250);
      }
      toasts.all = await watch();
      await app.screenshot('TC_MSTR_110_after_f10');
    });

    await test.step('11. If a window with heading "Opening Balance" opens: look at its Amount (1500, fixed) and the bill grid (Bill Date, Bill No., Days, Bill Value, Balance, Remark); click its "F10 Save", then press F10 Save again on the party form', async () => {
      halt(app);
      if (!windowText) return;
      await app.note(`Opening Balance window: ${windowText.slice(0, 300)}`);
      expect.soft(windowText.replace(/,/g, ''), 'its Amount is 1500').toMatch(/1500/);
      const watch = os.watchToasts(app);
      await app.click(`xpath=(//${MODAL})[last()]//button[contains(normalize-space(),"Save")]`, { insideModal: true, note: 'Opening Balance window: F10 Save' });
      await app.sleep(2);
      await app.click('#btn-Save', { note: 'F10 Save on the party form' });
      for (let i = 0; i < 32 && !(await watch()); i++) await app.page.waitForTimeout(250);
      await app.page.waitForTimeout(800);
      toasts.all = `${toasts.all} ${await watch()}`.trim();
    });

    await test.step('12. Note whether that window opened or the party saved directly', async () => {
      halt(app);
      saved = /saved successfully/i.test(toasts.all);
      await app.note(`Bill-wise window ${windowText ? 'OPENED' : 'did NOT open'}; save: ${toasts.all || '(no message)'}`);
      expect.soft(windowText, 'the bill-wise "Opening Balance" window appears for a Bill By Bill party').not.toBe('');
      // QUESTION: the sheet's live probes disagree (08-Oct-2026: no window, direct save; 16-Oct-2026: window, Amount fixed,
      // empty grid) and it says NEEDS DECISION; asserted as its first expected line (the window appears).
      expect(toasts.all, 'toast "Record saved successfully."').toMatch(/Record saved successfully\./i);
    });

    await test.step('13. Back on Master > Opening Balance > Ledger, type QA_OB_Bill_1 in the "Search" box', async () => {
      await obList(app);
      await app.fill(OB_SEARCH, name, { note: `Search ${name}` });
      await app.sleep(3);
    });

    await test.step('14. Read the "₹ Balance" column of the party row', async () => {
      halt(app);
      const row = await listRow(app, name);
      await app.note(`List row: ${JSON.stringify(row)}`);
      expect(row?.balance, 'the list shows "1,500.000 Dr" for the party').toBe('1,500.000 Dr');
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (!saved) { await os.home(app); return; }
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

/** Text of an open bill-wise "Opening Balance" window ('' when none is open). */
async function openingWindow(app: App): Promise<string> {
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
