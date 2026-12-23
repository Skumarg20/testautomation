// TC_CACC_135: Editing a voucher with two bill-adjusting party lines keeps both lines' allocations   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Written 16-Dec-2026 from the sheet steps; NOT run yet (sheet: UNVERIFIED, needs a runtime test).
// Built on lib/outstandingSteps.ts (sale bill, Bill Adjustment Agst Ref / tick / F10, Outstanding report, receipt list ->
// Enter -> 'F3 Modify', all seen live) and the double entry radio text 'Double Entry' (Control Room 4071).
// Company: QA GST Billing General (os.COMPANY, where those steps ran; the sheet says QA Billing General).
// Control Room 'Is double entry required' (select#ddl3455) is set to Yes; the fixture puts it back after the test.
// Test data the script makes itself: TWO NEW Bill-By-Bill debtors (QA_Party_CACC_135_<time>, QA_Party2_CACC_135_<time>),
// a credit sale bill of 1,000 for each (QA_Item_Exempt 20 x 50, 0% GST), and the double-entry receipt Cr party 1 300
// (Agst Ref its bill), Cr party 2 200 (Agst Ref its bill), Dr 'Cash Account' 500.
// TODO live: the receipt list row of a double-entry receipt is found by party 1's name; Enter on a saved party line's
// Credit cell is taken to reopen its Bill Adjustment.
// Destructive: changes a setting (put back); creates two parties, two bills and a receipt (kept: the bills are adjusted).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const CASH = 'Cash Account';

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

/** Double entry line `row`: Cr/Dr, account, amount; a Bill Adjustment window that opens is left open for the caller. */
async function line(app: App, row: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { note: `Cr/Dr of line ${row + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { note: side });
  await app.press('Enter');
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
  await app.sleep(3);
}

/** Bill Adjustment of the line just entered: Agst Ref, tick the bill, F10. */
async function adjustTo(app: App, bill: string): Promise<void> {
  await app.waitText('Bill Adjustment');
  await os.adjRefType(app, 'Agst Ref');
  await os.adjTick(app, bill);
  await os.adjSave(app);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
}

/** Outstanding of the party's bill: [Adjustment, Outstanding]. */
async function billOs(app: App, party: string, bill: string, shot: string): Promise<[number, number]> {
  const r = await os.outstanding(app, party, shot);
  const row = r.rows.find((x) => x.BillNo === bill);
  expect(row, `bill ${bill} of ${party} is outstanding`).toBeTruthy();
  return [row!.Adjustment, row!.Outstanding];
}

/** Receipt list -> the receipt (party 1's row) -> Enter. */
async function openReceipt(app: App, party: string): Promise<void> {
  await os.openReceipt(app, party);
}

test("Editing a voucher with two bill-adjusting party lines keeps both lines' allocations",
  { tag: ['@TC_CACC_135', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_135', createsData: true });
  const p1 = os.freshName('QA_Party_CACC_135');
  const p2 = os.freshName('QA_Party2_CACC_135');
  let b1 = '';
  let b2 = '';
  let before1: [number, number] = [0, 0];
  let before2: [number, number] = [0, 0];

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting('Is double entry required = Yes');
    // preconditions: two Bill-By-Bill debtors with one open sale bill each, and the double-entry receipt
    b1 = await os.saleBill(app, p1, 1000, { create: true });
    b2 = await os.saleBill(app, p2, 1000, { create: true });
    await os.home(app);
    await app.openScreen('receipt', { note: 'Accounting Trans. > Receipt' });
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.clickText('Double Entry', { exact: true, note: 'Double Entry' });
    await app.sleep(2);
    await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
    await line(app, 0, 'Cr', p1, 300);
    await adjustTo(app, b1);
    await line(app, 1, 'Cr', p2, 200);
    await adjustTo(app, b2);
    await line(app, 2, 'Dr', CASH, 500);
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save the receipt' });
    for (let t = 0; t < 16 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
    expect(await toasts(), 'the double-entry receipt is saved').toMatch(/Saved Successfully/i);
    await os.home(app);
  });

  await test.step("2. Open Report > Outstanding Report > Receivable for both parties; note each bill's outstanding", async () => {
    before1 = await billOs(app, p1, b1, 'TC_CACC_135_p1_before');
    before2 = await billOs(app, p2, b2, 'TC_CACC_135_p2_before');
    expect(before1, 'party 1 bill: adjusted 300, outstanding 700').toEqual([300, 700]);
    expect(before2, 'party 2 bill: adjusted 200, outstanding 800').toEqual([200, 800]);
  });

  await test.step('3. Open Accounting Trans. > Receipt, select the voucher, Enter, Modify', async () => {
    await openReceipt(app, p1);
    await app.click('role=button:F3 Modify', { note: 'F3 Modify' });
    await app.sleep(2);
  });

  await test.step("4. Change only the narration to 'QA edited'", async () => {
    await app.fill('#remark', 'QA edited', { note: "Narration 'QA edited'" });
  });

  await test.step('5. Press F10 / End (Update)', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End: Update' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
    for (let t = 0; t < 16 && !/successfully/i.test(await toasts()); t++) await app.sleep(0.5);
    expect(await toasts(), 'the receipt is updated').toMatch(/updated successfully/i);
    await os.home(app);
  });

  await test.step('6. Open the outstanding report again for both parties', async () => {
    expect(await billOs(app, p1, b1, 'TC_CACC_135_p1_after'), 'party 1 bill: outstanding the same as before the edit').toEqual(before1);
    expect(await billOs(app, p2, b2, 'TC_CACC_135_p2_after'), 'party 2 bill: outstanding the same as before the edit').toEqual(before2);
  });

  await test.step('7. Reopen the receipt and open Bill Adjustment on each party line', async () => {
    await openReceipt(app, p1);
    await app.click('role=button:F3 Modify', { note: 'F3 Modify' });
    await app.sleep(2);
    for (const [party, bill, amount] of [[p1, b1, 300], [p2, b2, 200]] as [string, string, number][]) {
      const cr = `xpath=(//div[@role="row"][.//div[@col-id="ledgerLinkID" and normalize-space()="${party}"]]//div[@col-id="crAmount"])[1]`;
      await app.click(cr, { note: `${party}: Credit` });
      await app.sleep(1);
      await app.press('Enter', { note: 'Open its Bill Adjustment' });
      await app.waitText('Bill Adjustment');
      const rows = await os.adjRows(app);
      await app.note(`Bill Adjustment of ${party}: ${JSON.stringify(rows)}`);
      const row = rows.find((r) => r.ref === bill);
      expect(row, `${party} still has its bill ${bill} in the adjustment`).toBeTruthy();
      expect(row!.adjusted, `${party} keeps its bill adjustment (${amount}) after the update`).toBe(amount);
      await app.press('Escape', { note: 'Close Bill Adjustment' });
      await app.sleep(1.5);
    }
  });

  await os.home(app);   // Esc without saving the reopened receipt
});
