// TC_CACC_155: Create a Credit Note Voucher (sales return) with bill adjustment   (P2)
// Source: D:\Accounting 18_12.xlsx, manual-QA review 18-Dec-2026 (Need Correction): the reviewer's 14 steps
// ("Process to Create a Credit Note Voucher in MargBooks", care.margcompusoft.com credit-note 172694) replace the old
// YAML look-only steps. Written 18-Dec-2026 (no spec existed).
// Company: QA GST Billing General (os.COMPANY; the sheet's YAML used QA GST Mobile Trade, the voucher is trade-independent).
// Test data the script makes itself (fresh names per run): a Bill-By-Bill debtor QA_Party_C155_<time> with a credit sale
// bill of 500 (os.saleBill, QA_Item_Exempt), so the bill to adjust is known; the 'Sales Return' ledger (group Sales
// Accounts) is created if the company has none (ensure-step).
// Expected (reviewer): 'Credit Note Voucher Saved Successfully' and the sales return is recorded; checked on the list and
// on the party's balance (500 Dr -> 400 Dr) and on the bill (adjusted 100).
// Destructive: creates a party, a sale bill and a credit note of 100 in the QA company.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
// live 18-Dec-2026: the narration box has no id #remark; it is the box under the caption 'Narration'
const NARR_BOX = 'xpath=(//*[normalize-space(text())="Narration"]/following::*[self::textarea or self::input[not(@type="hidden") and not(@type="checkbox")]][1])[1]';
import * as om from '../../lib/outstandingMoreSteps';

const DATE = 'input[id^="txtEntryDate"]';
const RETURN_LEDGER = 'Sales Return';

async function newLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped, { note: `Account Group ${groupLabel}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: groupLabel });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  if (groupLabel === 'Bank Accounts') {
    const acc = (await app.page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, '1234567890', { note: 'Account No' });
  }
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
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

async function _line(app: App, row: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { optional: true, note: `Cr/Dr of line ${row + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { optional: true, note: side });
  await app.press('Enter', { optional: true });
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, ledger);
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${row + 1}` });
    await app.sleep(1);
  }
  await digits(app, `#txt-${col}-${row}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${row}`, note: `${side} ${amount}` });
  await app.sleep(2);
}


/** Ensure-step: the 'Sales Return' ledger exists (Ledger list search); created under Sales Accounts if absent. */
async function ensureSalesReturnLedger(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', RETURN_LEDGER, { note: `Search ${RETURN_LEDGER}` });
  await app.sleep(3);
  const has = await app.page.locator(`xpath=//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${RETURN_LEDGER}"]`).count();
  await os.home(app);
  if (has) { await app.note(`${RETURN_LEDGER} ledger exists`); return; }
  await app.note(`${RETURN_LEDGER} ledger is missing: created now (Sales Accounts)`);
  await newLedger(app, RETURN_LEDGER, 'Sales Acc', 'Sales Accounts');
}

test("Create a Credit Note Voucher → new debtor + sale bill 500 → Accounting Trans. > Credit Note → Credit Note Voucher List → Create → date, Enter → Ledger Master: party → Credit 100, Enter → Bill Adjustment: Agst Ref, the bill, Save → Debit: Sales Return → narration → Save → 'Credit Note Voucher Saved Successfully' → listed; party 500 Dr → 400 Dr",
  { tag: ['@TC_CACC_155', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_155', createsData: true });
  const party = os.freshName('QA_Party_C155');
  let bill = '';
  let said = '';

  await test.step('Test data: a debtor with a credit sale bill of 500; the Sales Return ledger', async () => {
    await app.useCompany(os.COMPANY);
    bill = await os.saleBill(app, party, 500, { create: true });
    await ensureSalesReturnLedger(app);
    const b = await om.ledgerBalance(app, party);
    expect(os.num(b), 'party balance before: 500').toBe(500);
  });

  await test.step('1-2. Go to Accounting Trans. > Credit Note; the Credit Note Voucher List window appears', async () => {
    await os.home(app);
    await app.openScreen('credit_note', { note: 'Accounting Trans. > Credit Note' });
    await app.waitText('Credit Note Voucher List');
    await app.sleep(3);
  });

  await test.step('3. Click on Create to open a new Credit Note Voucher', async () => {
    await app.click('role=button:Create/F2', { optional: true, note: 'Create' });
    await app.press('F2', { ifText: 'Credit Note Voucher List', optional: true, note: 'Create (F2)' });
    await app.waitText('Credit Note Voucher');
    await app.sleep(3);
  });

  await test.step('4-5. Enter the Transaction Date (today) and press Enter: the Ledger Master window appears', async () => {
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'the list opened by itself: close it, the date first' });
    await app.click(DATE, { note: 'Date' });
    await app.press('Enter', { target: DATE, note: 'Date today, Enter' });
    await app.sleep(2);
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
  });

  await test.step('6-7. Select the party ledger; on the Credit side enter 100 and press Enter', async () => {
    await pickLedger(app, party);
    const col = (await app.page.locator('#txt-crAmount-0:visible').count()) ? 'crAmount' : 'drAmount';
    if (col === 'drAmount') {
      // the first line came up as Dr: switch it to Cr, as the reviewer's 'Credit Side'
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="creditOrDebit"])[1]', { optional: true, note: 'Cr/Dr of line 1' });
      await app.press('C', { optional: true, note: 'Cr' });
      await app.press('Enter', { optional: true });
      await app.sleep(1);
    }
    if (!(await app.page.locator('#txt-crAmount-0:visible').count())) {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]', { note: 'Credit of line 1' });
      await app.sleep(1);
    }
    await digits(app, '#txt-crAmount-0', 100);
    await app.press('Enter', { target: '#txt-crAmount-0', note: 'Credit 100' });
    await app.sleep(3);
  });

  await test.step('8-10. The Bill Adjustment window appears: Reference Type Agst Ref, adjust 100 against the bill, Save', async () => {
    const open = await os.seen(app, 'Bill Adjustment');
    await app.screenshot('TC_CACC_155_bill_adjustment');
    expect(open, 'the Bill Adjustment window appears').toBe(true);
    await os.adjRefType(app, 'Agst Ref');
    await os.adjTick(app, bill);
    const foot = await os.adjFooter(app);
    await app.note(`Bill Adjustment footer: ${foot.text}`);
    expect(foot.adjusted, 'adjusted 100 against the bill').toBe(100);
    await os.adjSave(app);
    await app.sleep(2);
  });

  await test.step(`11. On the Debit side select the ${RETURN_LEDGER} ledger and press Enter`, async () => {
    await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2' });
    await app.sleep(1.5);
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await pickLedger(app, RETURN_LEDGER);
    if (!(await app.page.locator('#txt-drAmount-1:visible').count())) {
      await app.click('xpath=(//div[@row-index="1"]//div[@col-id="drAmount"])[1]', { optional: true, note: 'Debit of line 2' });
      await app.sleep(1);
    }
    const dr = (await app.page.locator('#txt-drAmount-1').inputValue().catch(() => '')) || (await app.page.locator('xpath=(//div[@row-index="1"]//div[@col-id="drAmount"])[1]').innerText().catch(() => ''));
    if (os.num(dr) !== 100) {
      await digits(app, '#txt-drAmount-1', 100);
      await app.press('Enter', { target: '#txt-drAmount-1', note: 'Debit 100' });
      await app.sleep(1.5);
    }
  });

  await test.step('12. Enter the Narration', async () => {
    if (await app.page.locator(NARR_BOX).count()) await app.fill(NARR_BOX, 'QA sales return TC_CACC_155', { note: 'Narration' });
  });

  await test.step("13-14. Click on Save: 'Credit Note Voucher Saved Successfully'", async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save (F10)' });
    for (let t = 0; t < 20 && !/Saved Successfully/i.test(await toasts()) && !(await os.seen(app, 'Select Format')); t++) await app.sleep(0.5);
    said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
    await app.note(`Save: ${said}`);
    await app.screenshot('TC_CACC_155_saved');
    expect(said, "message 'Credit Note Voucher Saved Successfully'").toMatch(/Credit Note Voucher Saved Successfully/i);
    await app.click('role=button:Close', { insideModal: true, optional: true });
    await os.leave(app);
  });

  await test.step('Expected: the Credit Note Voucher is created, recording the sales return', async () => {
    await app.openScreen('credit_note', { note: 'Credit Note Voucher List' });
    await app.waitText('Credit Note Voucher List');
    await app.sleep(3);
    await app.assertVisible(`xpath=//div[@role="row"][contains(.,"${party}")][contains(.,"100.00")]`, { note: `the credit note of ${party} 100.00 is listed` });
    const after = await om.ledgerBalance(app, party);
    await app.note(`party balance after: ${after}`);
    expect(os.num(after), 'party balance falls by the return: 500 Dr -> 400 Dr').toBe(400);
    expect(after, 'still Dr').toContain('Dr');
  });

  await os.home(app);
});
