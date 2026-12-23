// TC_MSTR_082: Delete a ledger that has transactions   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): it used an Indirect Expenses ledger and a Debit Note; the sheet asks for a
// party ledger with a saved sale bill.
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Txn_MSTR_082_<time> (the sheet's QA-<run>-Txn), made from
// Select Party of its first sale bill, and one credit Sale > Bill of ₹1,000 for it (20 x ₹50 of QA_Item_Exempt) - the
// proven steps of lib/outstandingSteps.ts (saleBill, openBill, deleteBill; live-verified 11-Dec-2026).
// Expected (sheet): delete is refused with the warning "Transaction Available"; the ledger is still listed and the bill
// still shows the party name.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's "QA Billing General", "any QA trade company works"):
// the sale bill steps are proven there. Ledger list row buttons from backend/knowledge/e2e_specs/masters.md.
// Destructive: creates a ledger and a sale bill; at the end the bill is deleted, then the ledger.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const MODAL = 'ngb-modal-window';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Delete a ledger that has transactions → new party + sale bill → Ledger Master → Delete → "Transaction Available" → ledger still listed, bill still shows the party',
  { tag: ['@TC_MSTR_082', '@p2', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_082', createsData: true });
  const party = os.freshName('QA_Txn_MSTR_082');
  let bill = '';
  let said = '';
  let asked = '';

  try {
    // precondition: a ledger QA-<run>-Txn with a saved sale bill
    await app.useCompany(os.COMPANY);
    bill = await os.saleBill(app, party, 1000, { create: true });
    halt(app);
    expect(bill, `precondition: the sale bill of ${party} is saved and has a number`).toBeTruthy();

    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await ledgerList(app);
    });

    await test.step('2. Search QA-<run>-Txn', async () => {
      await search(app, party);
      halt(app);
      expect(await rowsNamed(app, party), `${party} is listed before the delete`).toBe(1);
    });

    await test.step('3. Click the "Delete" icon on its row', async () => {
      const toasts = os.watchToasts(app);
      await app.click(`xpath=${ROW(party)}//div[@col-id="LedgerName"]`, { note: `Row ${party}` });
      await app.click(`xpath=${ROW(party)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${party}` });
      for (let i = 0; i < 24; i++) {
        asked = ((await app.page.locator(`${MODAL}:visible`).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
        if (/Are you sure/i.test(asked) || (await toasts())) break;
        await app.page.waitForTimeout(250);
      }
      // step 4: the confirmation, only when it is asked
      if (/Are you sure you want to delete the selected Record\?/i.test(asked)) {
        await test.step('4. If the "Confirmation" dialog asks "Are you sure you want to delete the selected Record?", click Yes', async () => {
          await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Confirmation: Yes' });
        });
      } else {
        await app.note(`No confirmation was asked (${asked || 'no window'}): step 4 not needed`);
      }
      for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
      await app.page.waitForTimeout(800);
      said = await toasts();
    });

    await test.step('5. Read the toast', async () => {
      halt(app);
      await app.screenshot('TC_MSTR_082_delete');
      await app.note(`Delete answered: ${said || '(no toast)'}`);
      expect(said, 'delete is refused with the warning "Transaction Available"').toMatch(/Transaction Available/i);
      expect(said, 'nothing is deleted').not.toMatch(/Deleted Successfully/i);
    });

    await test.step('6. Search the ledger again', async () => {
      await ledgerList(app);
      await search(app, party);
      halt(app);
      expect(await rowsNamed(app, party), `${party} is still listed`).toBe(1);
      await os.openBill(app, bill);
      halt(app);
      const shown = (await app.page.locator('[formcontrolname="ledgerName"]').first().inputValue().catch(() => '')).trim();
      expect(shown, `bill ${bill} still shows the party name ${party}`).toBe(party);
      await os.home(app);   // leave the bill unchanged
    });
  } finally {
    await app.cleanup(async () => {
      if (bill) await os.deleteBill(app, bill);
      await ledgerList(app);
      await search(app, party);
      if (await rowsNamed(app, party)) {
        await app.click(`xpath=${ROW(party)}//div[@col-id="LedgerName"]`, { note: `Row ${party}` });
        await app.click(`xpath=${ROW(party)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Clean-up: delete ${party}` });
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
