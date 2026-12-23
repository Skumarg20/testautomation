// TC_CACC_097: Create a Ledger from inside a Payment Voucher (Ledger Master window > Create/F2) and use it   (P2)
// Rewritten 18-Dec-2026 to the manual-QA review (Need Correction: 'Process to Create a Ledger in Payment Voucher - MargBooks'):
// Payment > F2 > Payment Mode Cash Account > Account: Space opens the Ledger Master window > Create/F2 > Create Ledger
// (name, group Indirect Expenses) > F10 'Record Saved Successfully' > the new ledger is found in the window and taken
// into the Account cell > Esc without saving the payment > the ledger is in Master > Ledger. The Create/F2 key of the list
// window is the one seen live in the Select Party window (TC_COTH_197, os.createParty).
// Destructive: creates one ledger (fresh name per run); the payment is not saved.
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the YAML's use_company). Reads only, nothing is saved.
// QUESTION: which bank ledgers the company has (the old AI script expected QA_Bank_1): a bank is any listed name with 'Bank';
// the Payment Mode box has no known id, so the chosen ledger is read from the focused box / the page text.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** Names in the list window that is open now (the last visible window's grid cells, first column of each row). */
async function listNames(app: App): Promise<string[]> {
  const win = app.page.locator('ngb-modal-window:visible').last();
  await win.waitFor({ state: 'visible', timeout: 10000 });
  await app.sleep(2);
  return app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return [];
    return [...m.querySelectorAll('[role=row][row-index]')].map((r) => ((r.querySelector('[role=gridcell]') as HTMLElement | null)?.innerText || '').trim()).filter(Boolean);
  });
}

/** In the open list window: search `name`, click its row, Enter (as os.receiptTo picks the party). */
async function pickInList(app: App, name: string): Promise<void> {
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Pick ${name}` });
  await app.press('Enter', { note: `Take ${name}` });
  await app.sleep(2);
}

test("Create a Ledger in Payment Voucher → Accounting Trans. > Payment → F2: new payment → Payment Mode: Cash Account → Account: Space opens Ledger Master → Create/F2: Create Ledger, name + Indirect Expenses → F10: 'Record Saved Successfully' → the new ledger is listed and taken into Account → Esc without saving → ledger is in Master > Ledger",
  { tag: ['@TC_CACC_097', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_097', createsData: true });
  const led = os.freshName('QA_Led_C097');

  await test.step("1. Open Accounting Trans. > Payment", async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.openScreen('payment', { note: 'Accounting Trans. > Payment' });
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
  });

  await test.step("2. Press F2 (Create); a new payment opens", async () => {
    await app.press('F2', { note: 'Create/F2' });
    await app.sleep(3);
    expect(await os.seen(app, 'Payment Voucher List'), 'F2 left the list: a new payment is open').toBe(false);
    await app.waitText('Payment Voucher');
  });

  await test.step("3. Payment Mode: Cash Account, Enter", async () => {
    await app.press('Enter', { note: 'Payment Mode: Cash Account (the default), Enter' });
    await app.sleep(1.5);
  });

  await test.step("4. In the Account field press Space: the Ledger Master window opens", async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', unlessText: 'Ledger Master', optional: true, note: 'Open the ledger list' });
    await app.waitText('Ledger Master');
    await app.sleep(1.5);
    await app.screenshot('TC_CACC_097_ledger_window');
  });

  await test.step(`5. Press Create/F2 in the Ledger Master window, type the ledger name ${led}, Account Group Indirect Expenses, F10 Save`, async () => {
    await app.press('F2', { target: 'xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', note: 'Create/F2 in the Ledger Master window' });
    await app.sleep(3);
    expect(await app.page.locator('#txtlegername:visible').count(), 'a Create Ledger window opens from the payment').toBeGreaterThan(0);
    await app.screenshot('TC_CACC_097_create_ledger');
    await app.fill('#txtlegername', led, { insideModal: true, note: `Ledger Name ${led}` });
    await app.click('#drpAccountGroup', { insideModal: true });
    await app.press('Control+a', { target: '#drpAccountGroup' });
    await app.fill('#drpAccountGroup', 'Indirect Exp', { insideModal: true, note: 'Account Group Indirect Expenses' });
    await app.sleep(2);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Indirect Expenses"]', { insideModal: true, note: 'Indirect Expenses' });
    await app.sleep(1.5);
    await app.assertValue('#drpAccountGroup', 'Indirect Expenses');
    if (await app.page.locator('#ddlstation:visible').count()) {
      await app.click('#ddlstation', { insideModal: true });
      await app.fill('#ddlstation', 'Oth', { insideModal: true });
      await app.sleep(2);
      await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
    }
    if (await app.page.locator('#txtMobile:visible').count()) await app.fill('#txtMobile', '{{mobile}}', { insideModal: true });
    const toasts = os.watchToasts(app);
    await app.press('F10', { target: '#txtlegername', note: 'Save the ledger (F10)' });
    await app.waitText('Record Saved Successfully');
    expect(await toasts(), "message 'Record Saved Successfully'").toMatch(/Record Saved Successfully/i);
    await app.sleep(2);
    if (await app.page.locator('#txtlegername:visible').count()) {
      await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'Are you sure you want to close? Yes' });
      await app.sleep(2);
    }
  });

  await test.step("6. Select the new ledger in the Ledger Master window and press Enter: it is in the payment's Account", async () => {
    if (!(await app.page.locator('ngb-modal-window:visible input#SearchBox').count())) {
      await app.press('Space', { target: '#txt-ledgerLinkID-0', optional: true, note: 'Open the ledger list again' });
      await app.waitText('Ledger Master');
    }
    await pickInList(app, led);
    const acc = (await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]').innerText().catch(() => '')).trim();
    await app.note(`Account cell: ${acc}`);
    expect(acc, `the new ledger ${led} is in the Account of the payment`).toContain(led);
    await app.screenshot('TC_CACC_097_ledger_taken');
  });

  await test.step("7. Press Esc to close without saving; the new ledger is in Master > Ledger", async () => {
    await os.leave(app);
    await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
    await app.waitText('Ledger Master');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', led, { note: `Search ${led}` });
    await app.sleep(3);
    await app.assertVisible(`xpath=//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${led}"]`, { note: `${led} is in the Ledger list` });
    await os.home(app);
  });
});
