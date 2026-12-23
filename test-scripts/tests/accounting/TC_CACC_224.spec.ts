// TC_CACC_224: Current Balance line shows the selected ledger's closing balance   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) compared with the balance of the Ledger Master popup of the voucher; it is overwritten here.
// Test data the script makes itself (fresh names per run):
//   - supplier QA_Supp_C224_<time> (Sundry Creditors, Masters > Ledger; the case's QA_Supplier_Reg), balance 0;
//   - debtor QA_Party_C224_<time> (Bill By Bill) with one credit sale bill of 500 (the case's QA_Party_Debtor), so its
//     balance is 500 Dr and differs from the supplier's.
// Data notes: company QA GST Billing General (os.COMPANY). The ledger closing balance is read from the Ledger Master list
// (Alt+L, column '0', lib/outstandingMoreSteps.ledgerBalance). QUESTION: the sheet names Report > Combined Report >
// Accounts Report > Ledger; its route needs urldata that is not known, so the list's closing balance stands for it.
// TODO live: the 'Current Balance' line is read as the text after the words 'Current Balance' (no id recorded).
// Destructive: creates two ledgers and a sale bill (deleted at the end); the payment is not saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

/** Masters > Ledger (Alt+L) > F2: a new ledger in the group (steps of tests/accounting/DATA_ACC_contra_ledgers). */
async function createLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create ledger' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped);
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: `Group ${groupLabel}` });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(1.5);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

/** { amount, side } of a balance text: '500.00 Dr' -> { 500, 'Dr' }; 0 has no side. */
function bal(text: string): { amount: number; side: string } {
  const amount = os.num(text);
  return { amount, side: amount === 0 ? '' : ((/\b(Dr|Cr)\b/i.exec(text) || [])[1] || '').toLowerCase() };
}

/** The text after 'Current Balance' on the voucher screen. */
async function currentBalance(app: App): Promise<string> {
  await app.waitText('Current Balance');
  await app.sleep(1);
  const body = (await app.page.innerText('body').catch(() => '')) || '';
  const m = /Current Balance\s*:?\s*(?:₹\s*)?(-?[\d,]+(?:\.\d+)?\s*(?:Dr|Cr)?)/i.exec(body);
  const shown = m ? m[1].trim() : '';
  await app.note(`Current Balance shows ${JSON.stringify(shown)}`);
  return shown;
}

test("Current Balance line shows the selected ledger's closing balance",
  { tag: ['@TC_CACC_224', '@p3', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_224', createsData: true });
  const supplier = os.freshName('QA_Supp_C224');
  const party = os.freshName('QA_Party_C224');
  const toasts = os.watchToasts(app);
  let supplierClosing = '';
  let partyClosing = '';
  let first = '';

  await app.useCompany(os.COMPANY);
  await createLedger(app, supplier, 'Sundry Cred', 'Sundry Creditors');
  const bill = await os.saleBill(app, party, 500, { create: true });
  // precondition: note the closing balances
  supplierClosing = await om.ledgerBalance(app, supplier);
  partyClosing = await om.ledgerBalance(app, party);
  await app.note(`Closing balances: ${supplier} ${JSON.stringify(supplierClosing)}, ${party} ${JSON.stringify(partyClosing)}`);
  expect(bal(partyClosing).amount, `${party} closing balance is its bill 500`).toBe(500);

  await test.step('1. Open Accounting Trans. > Payment > Create.', async () => {
    await os.home(app);
    await app.press('Control+F2', { note: 'Payment (Ctrl+F2)' });
    await app.waitText('Payment Voucher');
    await app.press('F2', { ifText: 'Payment Voucher List', note: 'Create' });
    await app.sleep(3);
    await app.press('Enter', { note: 'Payment Mode: Cash Account' });
    await app.sleep(1.5);
  });

  await test.step('2. Select QA_Supplier_Reg as the party.', async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
    await pickLedger(app, supplier);
  });

  await test.step("3-4. Look at the 'Current Balance' line under the grid; compare it with the ledger report closing balance.", async () => {
    first = await currentBalance(app);
    expect(bal(first), "'Current Balance' shows the same amount and Dr/Cr side as the ledger's closing balance").toEqual(bal(supplierClosing));
  });

  await test.step('5. Select another ledger (e.g. QA_Party_Debtor) and look again.', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]', { note: 'Line 1 account' });
    await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
    await pickLedger(app, party);
    const second = await currentBalance(app);
    expect(bal(second), `'Current Balance' shows ${party}'s closing balance`).toEqual(bal(partyClosing));
    expect(bal(second), 'it changes when another ledger is selected').not.toEqual(bal(first));
  });

  await test.step('6. Press Esc without saving.', async () => {
    await os.home(app);
    expect(await toasts(), 'nothing is saved').not.toMatch(/Saved Successfully/i);
  });

  // clean-up: the sale bill
  await os.deleteBill(app, bill);
  await os.home(app);
});
