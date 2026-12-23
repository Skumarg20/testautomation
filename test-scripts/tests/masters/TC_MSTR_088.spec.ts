// TC_MSTR_088: Edit a ledger that is already used on a posted bill (change name/group/GSTIN)   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Used_MSTR_088_<time> (the sheet's QA-<run>-Used), made
// from Select Party of its first sale bill, and one credit Sale > Bill of ₹1,000 for it (20 x ₹50 of QA_Item_Exempt) - the
// proven steps of lib/outstandingSteps.ts (saleBill, openBill, deleteBill; live-verified 11-Dec-2026). The new name is
// <name>2 (the sheet's QA-<run>-Used2); the GSTIN is a correct 15-character UP (09) GSTIN with a PAN made from the run time.
// Expected (sheet): the name change shows on the old bill (linked by id); "record" whether the old bill keeps the old GSTIN
// and whether the group change is allowed for a ledger with transactions. For the two "record" lines the spec asserts
// what can be proven: the app's answer and the stored ledger agree (an Update that says it saved shows the new value on
// reopen; a refused one keeps the old value), and the ledger report still lists the bill under the renamed ledger.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's "QA Billing General", "any QA trade company works"):
// the sale bill steps and the GSTIN box (Ledger Type 'Registered' -> #txtGSTNo, masters/TC_MSTR_079 passed) are proven
// there. Ledger report: double click on the name in the Ledger Master list (backend/knowledge/e2e_specs/ledger-report.md,
// seen live 08-Oct-2026; col-id VoucherNo). Update button #btn-Update (masters.md).
// Destructive: creates a ledger and a sale bill; at the end the bill is deleted, then the ledger.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
const MODAL = 'ngb-modal-window';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Edit a ledger that is already used on a posted bill (change name/group/GSTIN) → the old bill shows the new name; GSTIN and group changes stored as the app answered; bill still in the ledger report',
  { tag: ['@TC_MSTR_088', '@p2', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_088', createsData: true });
  const party = os.freshName('QA_Used_MSTR_088');
  const renamed = `${party}2`;
  const d = Date.now();
  const gstin = td.gstin('09', `QAAC${String.fromCharCode(65 + (Math.floor(d / 10000) % 26))}${String(d % 10000).padStart(4, '0')}R`);
  let bill = '';
  let current = party;

  try {
    // precondition: a ledger QA-<run>-Used that is the party of a saved Sale > Bill (note the bill no.)
    await app.useCompany(os.COMPANY);
    bill = await os.saleBill(app, party, 1000, { create: true });
    halt(app);
    expect(bill, `precondition: the sale bill of ${party} is saved and has a number`).toBeTruthy();

    await test.step('1. Open Master > Accounts Master > Ledger, search QA-<run>-Used and click Edit/F3', async () => {
      await openEdit(app, party);
      await app.assertValue('#txtlegername', party);
    });

    await test.step('2. Change Party Name to QA-<run>-Used2 and click Update', async () => {
      await app.click('#txtlegername', { note: 'Party Name' });
      await app.press('Control+a', { target: '#txtlegername' });
      await app.fill('#txtlegername', renamed, { note: `Party Name ${renamed}` });
      const said = await update(app);
      halt(app);
      expect(said, 'the new name is saved').toMatch(/Record Updated Successfully/i);
      current = renamed;
    });

    await test.step('3. Open the saved bill (Sale > Bill list, the bill no.) and read the party name', async () => {
      await os.openBill(app, bill);
      halt(app);
      const shown = (await app.page.locator('[formcontrolname="ledgerName"]').first().inputValue()).trim();
      await app.screenshot('TC_MSTR_088_bill_after_rename');
      expect(shown, `the old bill ${bill} shows the new name (linked by id)`).toBe(renamed);
      await os.home(app);   // leave the bill unchanged
    });

    await test.step('4. Edit the ledger again: change GSTIN, Update; reopen the bill and its print preview', async () => {
      await openEdit(app, renamed);
      await app.select('#ddlLedgerType', 'Registered', { note: 'Ledger Type Registered (shows the GSTIN box)' });
      await app.click('#txtGSTNo', { note: 'GSTIN box' });
      await app.press('Control+a', { target: '#txtGSTNo' });
      await app.fill('#txtGSTNo', gstin, { note: `GSTIN ${gstin}` });
      await app.press('Tab', { target: '#txtGSTNo' });
      const said = await update(app);
      halt(app);
      expect(said, 'the GSTIN change is saved').toMatch(/Record Updated Successfully/i);
      await openEdit(app, renamed);
      expect((await app.page.locator('#txtGSTNo').inputValue()).trim(), 'the ledger keeps the new GSTIN').toBe(gstin);
      await os.openBill(app, bill);
      halt(app);
      const text = ((await app.page.locator('body').innerText().catch(() => '')) || '');
      await app.screenshot('TC_MSTR_088_bill_after_gstin');
      await app.note(`Old bill ${bill} after the GSTIN change: the new GSTIN ${gstin} is ${text.includes(gstin) ? '' : 'NOT '}on the bill screen`);
      // QUESTION: the sheet gives no expected value for the old bill's GSTIN ("record whether it keeps the old GSTIN
      // (GST history) or shows the new one") and the print preview window of a bill is not a proven step here: what
      // should the old bill and its print show?
      await os.home(app);
    });

    await test.step('5. Edit again: Account Group -> Sundry Creditors; Update; read the message', async () => {
      await openEdit(app, renamed);
      await app.click('#drpAccountGroup', { note: 'Account Group' });
      await app.press('Control+a', { target: '#drpAccountGroup' });
      await app.fill('#drpAccountGroup', 'Sundry Cred', { note: 'Account Group Sundry Creditors' });
      await app.sleep(2);
      await app.click(OPTION('Sundry Creditors'), { note: 'Pick Sundry Creditors' });
      const said = await update(app);
      halt(app);
      const allowed = /Updated Successfully/i.test(said);
      await app.note(`Group change of a ledger with a bill: ${said || '(no message)'} -> ${allowed ? 'ALLOWED' : 'REFUSED'}`);
      expect(said, 'the app answers the group change with a message').toBeTruthy();
      await openEdit(app, renamed);
      const group = (await app.page.locator('#drpAccountGroup').inputValue()).trim();
      expect(group, 'the stored group is what the app answered (new group when allowed, old group when refused)')
        .toBe(allowed ? 'Sundry Creditors' : 'Sundry Debtors');
      // QUESTION: the sheet only asks to record whether a group change is allowed for a ledger with transactions: which is intended?
      await os.home(app);
    });

    await test.step('6. Open the ledger report of the party for the bill date', async () => {
      await ledgerList(app);
      await search(app, renamed);
      await app.dblclick(`xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${renamed}"])[1]`, { note: `Ledger report of ${renamed}` });
      halt(app);
      await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 });
      await app.sleep(4);
      // the report opens on the whole financial year, which holds the bill date (today)
      const vouchers = await app.page.evaluate(() => [...document.querySelectorAll('[role=row] [col-id="VoucherNo"]')]
        .map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean));
      await app.screenshot('TC_MSTR_088_ledger_report');
      await app.note(`Ledger report of ${renamed}: vouchers ${JSON.stringify(vouchers)}`);
      expect(vouchers.some((v) => v.split(/\s+/)[0] === bill || v === bill), `bill ${bill} is in the ledger report of the renamed party`).toBe(true);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (bill) await os.deleteBill(app, bill);
      await ledgerList(app);
      await search(app, current);
      if (await rowsNamed(app, current)) {
        await app.click(`xpath=${ROW(current)}//div[@col-id="LedgerName"]`, { note: `Row ${current}` });
        await app.click(`xpath=${ROW(current)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Clean-up: delete ${current}` });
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

/** Ledger list -> search -> row -> Edit/F3 -> 'Modify Party'. */
async function openEdit(app: App, name: string): Promise<void> {
  await ledgerList(app);
  await search(app, name);
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
}

/** F10 Update of the open 'Modify Party' form; returns the toasts (waits up to 8 s for the first one). */
async function update(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('#btn-Update', { note: 'F10 Update' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}
