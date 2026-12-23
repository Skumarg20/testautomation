// TC_CACC_158: Credit note adjusted against several bills shows them in the ledger narration   (P3; jira MBC-13736 / 13609 / 15596)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word).
// Test data the script makes itself (fresh names per run):
//   - a NEW Bill-By-Bill debtor QA_Party_C158_<time> (the case's QA_Party_Debtor) with two credit sale bills of 300 and 200
//     (QA_Item_Exempt x 50, 0% GST, lib/outstandingSteps.saleBill);
//   - a NEW expense ledger QA_Exp_C158_<time> under Indirect Expenses (the case's QA_Exp_Txn).
// Data notes: company QA GST Billing General (os.COMPANY). The credit-note steps are those of
// lib/outstandingReportSteps.creditNoteAgst (one bill), here with both bills ticked; receipt steps from lib/outstandingSteps.
// Destructive: creates two bills, a ledger, a credit note and a receipt; the receipt, the credit note and the bills are
// deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const REMARK = '[formcontrolname="remark"]';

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

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.sleep(0.3); }
}

/** Credit Note list -> the note of `party` -> Enter -> Del Delete -> Yes. */
async function deleteCreditNote(app: App, party: string): Promise<void> {
  await os.home(app);
  await app.openScreen('credit_note');
  await app.waitText('Credit Note Voucher List');
  await app.sleep(3);
  await app.click(`xpath=(//div[@role="row"][contains(.,"${party}")])[1]//div[@col-id][1]`, { note: `Credit note of ${party}` });
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
  await app.click('role=button:Del Delete', { note: 'Delete' });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await os.home(app);
}

test('Credit note adjusted against several bills shows them in the ledger narration',
  { tag: ['@TC_CACC_158', '@p3', '@accounting', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_158', createsData: true });
  const party = os.freshName('QA_Party_C158');
  const exp = os.freshName('QA_Exp_C158');
  let b300 = '';
  let b200 = '';
  let cnNarration = '';

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    b300 = await os.saleBill(app, party, 300, { create: true });
    b200 = await os.saleBill(app, party, 200);
    await createLedger(app, exp, 'Indirect', 'Indirect Expenses');
  });

  await test.step('2. Open Accounting Trans. > Credit Note > Create; Cr QA_Party_Debtor 500', async () => {
    await os.home(app);
    await app.openScreen('credit_note');
    await app.waitText('Credit Note Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create' });
    await app.waitText('Credit Note Voucher');
    await app.sleep(2);
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]', { note: 'Line 1: Account' });
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await pickLedger(app, party);
    await digits(app, '#txt-crAmount-0', 500);
    await app.press('Enter', { target: '#txt-crAmount-0', note: 'Cr 500' });
    await app.waitText('Bill Adjustment');
    await app.sleep(1.5);
  });

  await test.step('3. Bill Adjustment: Agst, tick both bills (300 + 200), F10', async () => {
    await os.adjRefType(app, 'Agst Ref');
    await os.adjTick(app, b300);
    await os.adjTick(app, b200);
    const foot = await os.adjFooter(app);
    expect(foot.selected, 'two bills selected').toBe(2);
    expect(foot.adjusted, 'Adjusted Amount 500 (300 + 200)').toBe(500);
    await os.adjSave(app);
  });

  await test.step('4. Dr QA_Exp_Txn 500, F10 / End', async () => {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
    await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2' });
    await pickLedger(app, exp);
    cnNarration = await app.readValue(REMARK, 'cnNarration', { note: 'Narration of the credit note' });
    await app.press('F10', { note: 'Save the credit note' });
    await app.waitText('Format', { note: 'Saved: print window' });
    await app.click('role=button:Close', { insideModal: true, optional: true });
    await app.sleep(2);
    await os.home(app);
  });

  await test.step('5. Open Report > Ledger for QA_Party_Debtor and read the narration of the credit note row', async () => {
    // QUESTION: the Ledger report route (/ledger/:type/:urldata, backend/knowledge/accounts.yaml) needs urldata that is not
    // known; until it is recorded, the narration saved with the credit note is read from the voucher itself (the ledger
    // report shows the voucher's narration).
    await os.home(app);
    await app.openScreen('credit_note');
    await app.waitText('Credit Note Voucher List');
    await app.sleep(3);
    await app.click(`xpath=(//div[@role="row"][contains(.,"${party}")])[1]//div[@col-id][1]`, { note: `Credit note of ${party}` });
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    const saved = await app.readValue(REMARK, 'savedNarration', { note: 'Saved narration' });
    await app.note(`Credit note narration: before save ${JSON.stringify(cnNarration)}, saved ${JSON.stringify(saved)}`);
    expect(saved, `the credit note narration lists bill ${b300}`).toContain(b300);
    expect(saved, `the credit note narration lists bill ${b200}`).toContain(b200);
    await os.home(app);
  });

  await test.step('6. Compare with a receipt adjusted against bills', async () => {
    // a receipt of the same party adjusted against a bill shows 'Agst: <bill no>' (outstanding-advance.md); the credit note
    // must show its bills the same way
    const bill = await os.saleBill(app, party, 100);
    await os.receiptTo(app, party, 100);
    await os.adjTick(app, bill);
    await os.adjSave(app);
    const rcpt = await app.readValue(REMARK, 'receiptNarration', { note: 'Narration of the receipt' });
    await os.saveReceipt(app);
    expect(rcpt, "the receipt shows 'Agst: <bill no>'").toMatch(new RegExp(`Agst:\\s*${bill}`));
    expect(cnNarration, "the credit note shows its bills as the receipt does ('Agst: ...')").toMatch(/Agst:/);
    // clean-up of this step's receipt and bill
    await os.deleteReceipt(app, party);
    await os.deleteBill(app, bill);
  });

  // clean-up: the credit note, then both bills
  await deleteCreditNote(app, party);
  await os.deleteBill(app, b300);
  await os.deleteBill(app, b200);
  await os.home(app);
});
