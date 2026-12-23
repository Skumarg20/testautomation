// TC_COTH_194: Daily flow 23: a party with outstanding bills cannot be deleted   (P2; QA GST Billing General)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it used the shared party QA_Party_Debtor in QA Computer Hardware
// (whose bills other cases change) and compared a whole row's text as "balance".
// Test data the script makes itself: a NEW customer QA_CUS_194_<ddHHmmss> (the sheet's QA-CUS-<run>) with one unpaid sale
// bill of 1,000 (20 x 50 of QA_Item_Exempt, 0% GST), made with the proven steps of lib/outstandingSteps (FE_OS_004, live).
// Selectors: Ledger list balance column col-id "0" ('1,000.00 Dr', lib/outstandingMoreSteps ledgerBalance); row Delete
// button Griddeletetbtn + 'Are you sure you want to delete' + #btnYes (as the Item List, masters/TC_CMAS_063).
// QUESTION: F8 on the Ledger list is taken from the sheet ('press F8 and note the outstanding bill'); what F8 opens there is
// not in the KB - the step checks that the screen it opens shows the bill number.
// QUESTION: the exact refusal text is UNVERIFIED (sheet); the check is 'transactions exist' type words and no
// 'Record deleted successfully'.
// Destructive: creates a customer and a sale bill; the bill is deleted at the end (the customer stays, fresh name).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const AMOUNT = 1000;
const SEARCH = 'input[placeholder="Search here.."]';
const ledgerRow = (name: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;

async function ledgerList(app: App, search: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill(SEARCH, search, { note: `Search ${search}` });
  await app.sleep(3);
}
async function windowsText(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ')).join(' | '))
    .catch(() => '');
}

test('Daily flow 23: a party with outstanding bills cannot be deleted',
  { tag: ['@TC_COTH_194', '@p2', '@masters', '@daily-flow'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_194', createsData: true });
  const party = os.freshName('QA_CUS_194');
  let bill = '';
  let before = '';

  try {
    await test.step(`Precondition: test customer ${party} with an unpaid sale bill (outstanding ${AMOUNT})`, async () => {
      await app.useCompany(os.COMPANY);
      bill = await os.saleBill(app, party, AMOUNT, { create: true });
      if (!app.failed) expect(bill, 'the unpaid bill has a number').toBeTruthy();
    });

    await test.step('1. Open Master > Accounts Master > Ledger (Alt+L)', async () => {
      await os.home(app);
      await app.press('Alt+l', { note: 'Alt+L' });
      await app.waitText('Ledger Master');
      await app.sleep(2);
    });

    await test.step('2. Search QA-CUS-<run>; press F8 and note the outstanding bill', async () => {
      await app.fill(SEARCH, party, { note: `Search ${party}` });
      await app.sleep(3);
      before = (await app.readValue(`xpath=(${ledgerRow(party)})[1]//div[@col-id="0"]`, 'before', { note: 'Balance before' })).trim();
      if (!app.failed) {
        expect(os.num(before), `the customer owes the bill (${AMOUNT})`).toBe(AMOUNT);
        expect(before, 'balance is Dr').toMatch(/Dr/i);
      }
      await app.click(`xpath=${ledgerRow(party)}//div[@col-id="LedgerName"]`, { note: `Select ${party}` });
      await app.press('F8', { note: 'F8' });
      await app.sleep(3);
      await app.assertText(bill, { note: `the outstanding bill ${bill} is shown` });
      await app.screenshot('TC_COTH_194_f8');
      await ledgerList(app, party);
    });

    await test.step('3. Click the delete icon of the customer row', async () => {
      await app.click(`xpath=${ledgerRow(party)}//div[@col-id="LedgerName"]`, { note: `Select ${party}` });
      await app.click(`xpath=${ledgerRow(party)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: 'Delete icon' });
      await app.waitText('Are you sure you want to delete');
    });

    await test.step('4. Click Yes at the question; read the message', async () => {
      const mark = (await getToasts(app.page)).length;
      await app.click('#btnYes', { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      const toasts = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
      const said = `${toasts} | ${await windowsText(app)}`;
      await app.note(`Delete of ${party}: ${said}`);
      await app.screenshot('TC_COTH_194_msg');
      if (!app.failed) {
        expect(said, "no 'Record deleted successfully'").not.toMatch(/deleted successfully/i);
        expect(said, 'delete is refused (transactions exist)').toMatch(/transaction|exist|being used|can.?t (be )?delete|cannot (be )?delete|not allowed/i);
      }
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { insideModal: true, optional: true, note: 'Close the message' });
      await app.sleep(1);
    });

    await test.step('5. Search the customer again', async () => {
      await ledgerList(app, party);
      await app.assertVisible(`xpath=${ledgerRow(party)}`, { note: 'the ledger stays in the list' });
      const after = (await app.readValue(`xpath=(${ledgerRow(party)})[1]//div[@col-id="0"]`, 'after', { note: 'Balance after' })).trim();
      if (!app.failed) expect(after, 'same balance as before the delete').toBe(before);
      const os2 = await os.outstanding(app, party, 'TC_COTH_194_outstanding');
      if (!app.failed) {
        const row = os2.rows.find((r) => r.BillNo === bill);
        expect(row, 'the bill is still outstanding').toBeTruthy();
        expect(row!.Outstanding, `outstanding of the bill is still ${AMOUNT}`).toBe(AMOUNT);
      }
    });

    await test.step("6. Press Alt+M and find the customer's bill", async () => {
      await os.saleBillList(app);
      if (!app.failed) expect(await os.inList(app, bill), 'the bill is still in the sale list').toBe(true);
      await os.openBill(app, bill);   // opens normally: Bill No. and party on the form
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `bill ${bill} of ${party}` });
      await app.screenshot('TC_COTH_194');
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (bill) await os.deleteBill(app, bill);
      await os.home(app);
    });
  }
});
