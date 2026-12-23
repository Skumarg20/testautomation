// TC_CACC_147: Journal for a Bill-by-Bill party shows only that party's pending bills in adjustment   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) used the shared parties QA_Party_Debtor / QA_Party_B2B and the 12% item, so older bills
// of those parties mixed into the adjustment window; it is overwritten here.
// Test data the script makes itself (fresh names per run):
//   - two NEW Bill-By-Bill debtors QA_Party_C147A_<time> (the case's QA_Party_Debtor) and QA_Party_C147B_<time> (the second party),
//     each with one credit sale bill (A: 1,000, B: 500 = QA_Item_Exempt x 50, 0% GST, as lib/outstandingSteps.saleBill);
//   - a NEW expense ledger QA_Exp_C147_<time> under Indirect Expenses (the case's QA_Exp_Txn).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's "QA Billing General" - the voucher screens are the
// same for every trade). Journal line 1 Cr + Bill Adjustment come from lib/outstandingReportSteps.journalCrTo.
// Destructive: creates two sale bills, a ledger and a journal in the QA company; the journal and both bills are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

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

/** Ledger Master window of a voucher line: search and take the ledger. */
async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

/** Accounting Trans. > Journal list -> the journal of `ledger` for `amount` -> Enter -> Del Delete -> Yes. */
async function deleteJournal(app: App, ledger: string, amount: string): Promise<void> {
  await os.home(app);
  await app.openScreen('journal');
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  await app.click(`xpath=(//div[@role="row"][contains(.,"${ledger}")][contains(.,"${amount}")])[1]//div[@col-id][1]`, { note: `Journal of ${ledger} ${amount}` });
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
  await app.click('role=button:Del Delete', { note: 'Delete' });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await os.home(app);
}

test("Journal for a Bill-by-Bill party shows only that party's pending bills in adjustment",
  { tag: ['@TC_CACC_147', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_147', createsData: true });
  const partyA = os.freshName('QA_Party_C147A');
  const partyB = os.freshName('QA_Party_C147B');
  const exp = os.freshName('QA_Exp_C147');
  let billA = '';
  let billB = '';

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    // preconditions made here: two Bill-By-Bill debtors with one open sale bill each, and the expense ledger
    billA = await os.saleBill(app, partyA, 1000, { create: true });
    billB = await os.saleBill(app, partyB, 500, { create: true });
    expect(billA, 'bill of the first party saved').toBeTruthy();
    expect(billB, 'bill of the second party saved').toBeTruthy();
    await createLedger(app, exp, 'Indirect', 'Indirect Expenses');
  });

  await test.step('2-3. Open Accounting Trans. > Journal > Create; Row 1: Cr, Account QA_Party_Debtor, Credit 100, Enter: Bill Adjustment opens', async () => {
    await rs.journalCrTo(app, partyA, 100);
    expect(await os.seen(app, 'Bill Adjustment'), 'Bill Adjustment opens for the Bill-By-Bill party').toBe(true);
  });

  await test.step('4. Read the bills listed (Bill No, Balance)', async () => {
    const rows = await os.adjRows(app);
    await app.note(`Bill Adjustment rows: ${JSON.stringify(rows)}`);
    const own = rows.find((r) => r.ref === billA);
    expect(own, `the party's own bill ${billA} is listed`).toBeTruthy();
    expect(own!.balance, 'its balance is the bill amount 1,000').toBe(1000);
    expect(rows.filter((r) => r.ref === billB).length, `no bill of the second party (${billB}) appears`).toBe(0);
    expect(rows.length, 'only the one pending bill of this (new) party is listed').toBe(1);
  });

  await test.step('5. Tick one bill (Space), F10', async () => {
    await os.adjTick(app, billA);
    const foot = await os.adjFooter(app);
    expect(foot.adjusted, 'Adjusted Amount 100').toBe(100);
    await os.adjSave(app);
    expect(await os.seen(app, 'Bill Adjustment'), 'the Bill Adjustment window closed').toBe(false);
  });

  await test.step('6. Row 2: Dr QA_Exp_Txn 100; F10 / End', async () => {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
    await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2' });
    await pickLedger(app, exp);
    await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="drAmount" and contains(normalize-space(.),"100.00")]', { note: 'Line 2 Dr 100.00' });
    await app.press('F10', { note: 'Save the journal' });
    await app.waitText('Format', { note: 'Saved: print window' });
    await app.click('role=button:Close', { insideModal: true, optional: true });
    await app.sleep(2);
    await os.home(app);
    // expected: the journal saves and that bill's outstanding falls by 100 (1,000 -> 900)
    const r = await os.outstanding(app, partyA, 'TC_CACC_147_after');
    const row = r.rows.find((x) => x.BillNo === billA);
    expect(row, `bill ${billA} is still outstanding`).toBeTruthy();
    expect(row!.Outstanding, "the bill's outstanding fell by 100").toBe(900);
  });

  // clean-up: the journal, then both bills (nothing is adjusted against them any more)
  await deleteJournal(app, partyA, '100.00');
  await os.deleteBill(app, billA);
  await os.deleteBill(app, billB);
  await os.home(app);
});
