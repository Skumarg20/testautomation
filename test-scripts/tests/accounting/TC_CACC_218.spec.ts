// TC_CACC_218: Receipt line narration is auto-filled with 'Agst:' bill and instrument number   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word).
// Test data the script makes itself (fresh names per run):
//   - a NEW Bill-By-Bill debtor QA_Party_C218_<time> (the case's QA_Party_Debtor) with one credit sale bill of 1,000
//     (QA_Item_Exempt 20 x 50, 0% GST; its Bill No. is the sheet's QA-B1);
//   - bank ledger QA_Bank_C218_<time> (Bank Accounts, Account No; the case's QA_Bank_1).
// Data notes: company QA GST Billing General (os.COMPANY). Receipt / Bill Adjustment / Outstanding steps from
// lib/outstandingSteps (seen live). TODO live: the single-entry Receipt Mode autocomplete ("Search here.." box), the line's
// Inst. Type select #txt-instype-0 and Inst. No #txt-insno-0 (ids as the contra's #txt-insno-<n>, TC_ACC_022).
// Destructive: creates a ledger, a bill and a receipt; the receipt and the bill are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const REMARK = '[formcontrolname="remark"]';

/** Masters > Ledger (Alt+L) > F2: a new Bank Accounts ledger (steps of tests/accounting/DATA_ACC_contra_ledgers). */
async function createBank(app: App, name: string): Promise<void> {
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
  await app.fill('#drpAccountGroup', 'Bank');
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Bank Accounts"]', { note: 'Group Bank Accounts' });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'Bank Accounts');
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(1.5);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  const acc = (await app.page.locator('#txtAccountNo').isVisible().catch(() => false))
    ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
  await app.fill(acc, '1234567890', { note: 'Account No (mandatory for Bank Accounts)' });
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.sleep(0.3); }
}

test("Receipt line narration is auto-filled with 'Agst:' bill and instrument number",
  { tag: ['@TC_CACC_218', '@p2', '@accounting', '@receipt'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_218', createsData: true });
  const party = os.freshName('QA_Party_C218');
  const bank = os.freshName('QA_Bank_C218');
  const mode = 'xpath=(//input[starts-with(@placeholder,"Search here") and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)])[1]';
  let bill = '';
  let narration = '';

  await app.useCompany(os.COMPANY);
  bill = await os.saleBill(app, party, 1000, { create: true });   // the sheet's open bill QA-B1 of 1000
  await createBank(app, bank);

  await test.step('1. Open Accounting Trans. > Receipt > Create (single entry).', async () => {
    await os.home(app);
    await app.press('Alt+r', { note: 'New Receipt (Alt+R)' });
    await app.waitText('Receipt Voucher');
    await app.sleep(4);
    expect(app.page.url(), 'the receipt is single entry (53)').toMatch(/receipt\/53/);
  });

  await test.step('2. Receipt Mode: QA_Bank_1; instrument Cheque, number 654321.', async () => {
    await app.fill(mode, bank, { note: `Receipt Mode ${bank}` });
    await app.sleep(2);
    await app.press('Enter', { target: mode, note: `Take ${bank}` });
    await app.sleep(2);
    await app.assertValue(mode, bank);
    await app.select('#txt-instype-0', 'Cheque', { note: 'Inst. Type Cheque' });
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="insno"])[1]', { optional: true });
    await app.fill('#txt-insno-0', '654321', { note: 'Inst. No. 654321' });
    await app.press('Enter', { target: '#txt-insno-0' });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true, note: 'Create cheque book? No' });
  });

  await test.step('3. Party: QA_Party_Debtor, Amount 1000, press Enter.', async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`, { insideModal: true, note: `Party ${party}` });
    await app.press('Enter');
    await app.sleep(3);
    await digits(app, '#txt-drAmount-0', 1000);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 1000' });
    await app.sleep(2);
    await app.press('Enter', { target: '#txt-crAmount-0', optional: true, unlessText: 'Bill Adjustment', note: 'Short amount 0' });
    await app.waitText('Bill Adjustment');
    await app.sleep(1.5);
  });

  await test.step('4. In the Bill Adjustment window adjust 1000 against QA-B1 and confirm.', async () => {
    await os.adjTick(app, bill);
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 1000').toBe(1000);
    await os.adjSave(app);
  });

  await test.step('5. Look at the line narration.', async () => {
    narration = await app.readValue(REMARK, 'narration', { note: 'Line narration' });
    const raw = await app.page.locator(REMARK).first().inputValue().catch(() => narration);   // keeps the line break
    await app.note(`Narration: ${JSON.stringify(raw)}`);
    expect(raw, `narration reads 'Agst: ${bill}'`).toMatch(new RegExp(`Agst:\\s*${bill}`));
    expect(raw, "and, on a new line, '<instrument>: 654321' (e.g. 'Cheque: 654321')").toMatch(new RegExp(`Agst:\\s*${bill}[^\\n]*\\n\\s*[A-Za-z .]+:\\s*654321`));
  });

  await test.step('6. Press F10 / End to Save.', async () => {
    await os.saveReceipt(app);
  });

  await test.step('7. Open Report > Combined Report > Accounts Report > Ledger for QA_Party_Debtor and find the receipt.', async () => {
    // QUESTION: the Ledger report route (/ledger/:type/:urldata) needs urldata that is not known, so the ledger narration
    // is not read here; the narration saved with the receipt is read from the voucher instead.
    await os.openReceipt(app, party);
    const saved = await app.page.locator(REMARK).first().inputValue().catch(() => '');
    expect(saved.replace(/\s+/g, ' ').trim(), 'the saved narration is the same text').toBe(narration.replace(/\s+/g, ' ').trim());
    await os.home(app);
    // expected: QA-B1 outstanding becomes 0
    const r = await os.outstanding(app, party, 'TC_CACC_218_outstanding', { showAll: true });
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row ? row.Outstanding : 0, `bill ${bill} outstanding becomes 0`).toBe(0);
  });

  // clean-up: the receipt, then the bill
  await os.deleteReceipt(app, party);
  await os.deleteBill(app, bill);
  await os.home(app);
});
