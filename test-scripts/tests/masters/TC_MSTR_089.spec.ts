// TC_MSTR_089: Opening balance on the ledger shows in the ledger report / trial balance   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself: a NEW party ledger QA_OB_MSTR_089_<time> (the sheet's QA-<run>-OB): Sundry Debtors,
// Station Others, a new mobile, Opening Balance 1500 Dr. Balancing Method On Account, so no bill-wise opening window is
// involved (the sheet names no method; "as in TC_MSTR_071").
// Expected (sheet): Ledger Master Balance column 1,500.00 Dr; ledger report opening line 1,500.00 Dr; Trial Balance has
// 1,500.00 on the debit side for this ledger. "1,500.00" is checked as text; the report's 3-decimal form "1,500.000"
// (seen live, ledger-report.md) contains it too.
// Screens: Ledger Master grid col-id "0" = Balance (backend/knowledge/e2e_specs/masters.md); ledger report = double click
// on the name in that list, route /report/ledger/... on the whole financial year (ledger-report.md, seen live 08-Oct-2026);
// Trial Balance /report/trialbalance/tb-group with Expand All and Debit / Credit col-ids
// (lib/outstandingReportSteps.trialBalanceGroup, not seen live yet).
// Company: QA Billing General (sheet).
// Destructive: creates one ledger with an opening balance. Clean-up tries to delete it; a ledger with an opening balance
// may be refused ("Transaction Available", masters.md NEEDS DECISION 3) and then stays (a fresh name each run).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
const MODAL = 'ngb-modal-window';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

test('Opening balance on the ledger shows in the ledger report / trial balance → ledger with opening 1500 Dr → Ledger Master 1,500.00 Dr, ledger report opening 1,500.00 Dr, Trial Balance debit 1,500.00',
  { tag: ['@TC_MSTR_089', '@p2', '@masters', '@ledger', '@opening'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_089', createsData: true });
  const name = os.freshName('QA_OB_MSTR_089');

  try {
    // precondition: create ledger QA-<run>-OB with Opening Balance 1500 Dr
    await app.useCompany(COMPANY);
    await ledgerList(app);
    await app.press('F2', { note: 'Create/F2' });
    await app.waitText('Create Party');
    await app.sleep(3);
    await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
    await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
    await app.fill('#ddlstation', 'Others', { note: 'Station' });
    await app.sleep(2);
    await app.click(OPTION('Others'), { note: 'Station Others' });
    await app.fill('#txtMobile', newMobile(), { note: 'Mobile' });
    await app.select('#ddlBalancingMethod', 'On Account', { note: 'Balancing Method On Account' });
    await app.click('#txtOpeningBalance', { note: 'Opening Balance' });
    await app.press('Control+a', { target: '#txtOpeningBalance' });
    await app.fill('#txtOpeningBalance', '1500', { note: 'Opening Balance 1500' });
    await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
    const made = await f10(app);
    halt(app);
    expect(made, `precondition: ${name} with opening 1500 Dr is saved`).toMatch(/Record Saved Successfully/i);

    await test.step('1. Open Master > Accounts Master > Ledger and read the Balance column of QA-<run>-OB', async () => {
      await ledgerList(app);
      await search(app, name);
      halt(app);
      const bal = (await app.page.locator(`xpath=(${ROW(name)}//div[@col-id="0"])[1]`).innerText()).trim();
      await app.note(`Ledger Master Balance of ${name}: '${bal}'`);
      expect(bal, 'Ledger Master Balance column shows 1,500.00').toContain('1,500.00');
      expect(bal, 'on the Dr side').toMatch(/Dr/);
    });

    await test.step('2. Open the Ledger report (Reports > ledger) for QA-<run>-OB from the start of the year', async () => {
      await app.dblclick(`xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${name}"])[1]`, { note: `Ledger report of ${name}` });
      halt(app);
      await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 });
      await app.sleep(4);
      await app.waitText(name, { note: 'the report is the ledger of the test party' });
      await app.note('the ledger report opens on the whole financial year (from 01-04, the start of the year)');
    });

    await test.step('3. Read the Opening Balance line', async () => {
      halt(app);
      const lines = await app.page.evaluate(() => [...document.querySelectorAll('[role=row]')]
        .filter((r) => !r.closest('.ag-header'))
        .map((r) => ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim())
        .filter((t) => /opening/i.test(t)));
      await app.screenshot('TC_MSTR_089_ledger_report');
      await app.note(`Opening line(s): ${JSON.stringify(lines)}`);
      expect(lines.length, 'the ledger report has an Opening Balance line').toBeGreaterThan(0);
      expect(lines[0], 'the opening line shows 1,500.00').toContain('1,500.00');
      expect(lines[0], 'on the Dr side').toMatch(/Dr/);
    });

    await test.step('4. Open Trial Balance as on today and find the ledger under Sundry Debtors', async () => {
      await os.home(app);
      await app.goto('/report/trialbalance/tb-group');
      await app.waitText('Trial Balance');
      await app.sleep(4);
      await app.click('xpath=//button[contains(normalize-space(),"Expand All")]', { note: 'Expand All (ledgers under their groups)' });
      await app.sleep(3);
      halt(app);
      // the grid draws only the rows in view: scroll down until the ledger's row is drawn
      const found = await app.page.evaluate(async (n) => {
        const v = document.querySelector('.ag-body-viewport') as HTMLElement | null;
        const seen: Record<number, string> = {};     // every row drawn so far, by row-index
        for (let y = 0; ; y += 300) {
          const rows = [...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('.ag-header'));
          for (const r of rows) {
            const k = Number(r.getAttribute('row-index'));
            seen[k] = `${seen[k] || ''} ${((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()}`.trim();
          }
          const hit = rows.find((r) => ((r as HTMLElement).innerText || '').includes(n));
          if (hit) {
            const idx = Number(hit.getAttribute('row-index'));
            // a pinned name column and the amount columns are separate row elements with the same row-index
            const cell = rows.filter((r) => Number(r.getAttribute('row-index')) === idx)
              .map((r) => r.querySelector('[col-id="Debit"]') as HTMLElement | null).find(Boolean);
            const debit = cell ? cell.innerText.trim() : '';
            const above = Object.keys(seen).map(Number).filter((k) => k < idx).sort((a, b) => b - a).map((k) => seen[k]);
            const groupAbove = above.find((t) => /Sundry Debtors|Sundry Creditors|Current Assets|Capital/i.test(t)) || '';
            return { debit, groupAbove, line: seen[idx] };
          }
          if (!v || y > v.scrollHeight) return null;
          v.scrollTop = y;
          await new Promise((r) => setTimeout(r, 300));
        }
      }, name);
      await app.screenshot('TC_MSTR_089_trial_balance');
      await app.note(`Trial Balance row of ${name}: ${JSON.stringify(found)}`);
      expect(found, `${name} is in the Trial Balance`).toBeTruthy();
      expect(found!.groupAbove, 'the ledger is listed under Sundry Debtors').toMatch(/Sundry Debtors/);
      expect(found!.debit, 'Trial Balance includes 1,500.00 on the debit side for this ledger').toContain('1,500.00');
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await ledgerList(app);
      await search(app, name);
      if (await rowsNamed(app, name)) {
        await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
        await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Clean-up: delete ${name}` });
        await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
        await app.sleep(3);
      }
      await os.home(app);
    });
  }
});

// ------------------------------------------------------------------------------------------------ local steps

/** Dashboard, then Master > Accounts Master > Ledger (Alt+L): the 'Ledger Master' list. */
async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
}

async function search(app: App, name: string): Promise<void> {
  await app.fill(SEARCH, name.trim(), { note: `Search ${name.trim()}` });
  await app.sleep(3);
}

/** Rows of the open list whose Ledger Name is `name` (letter case ignored). */
async function rowsNamed(app: App, name: string): Promise<number> {
  return app.page.evaluate((n) => [...document.querySelectorAll('[role=row] [col-id="LedgerName"]')]
    .filter((c) => !c.closest('.ag-header') && ((c as HTMLElement).innerText || '').trim().toLowerCase() === n.toLowerCase()).length,
  name.trim()).catch(() => 0);
}

/** F10 on the open form; returns the toasts seen (waits up to 8 s for the first one). */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}
