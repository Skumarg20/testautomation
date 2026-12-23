// TC_CACC_099: Payment / receipt mode defaults to the mode used in the last voucher   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the case is trade:all, the sheet names QA Billing General). The sheet's
// shared data (QA_Party_Debtor ...) is replaced by data the script makes itself each run, with fresh names, so other
// tests' bills cannot change the numbers. Bills are QA_Item_Exempt (0% GST) at rate 50, value by quantity (FE_OS_004 live).
// Destructive: saves one 10 advance receipt for the script's own new party (QA company only).
// QUESTION: the sheet's QA_Bank may not exist: the first bank ledger (a name with 'Bank') of the Receipt Mode list is used.
// QUESTION: the Receipt Mode box has no id known from a live run: it is read as the box focused on the new receipt.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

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

/** The focused box now: its id and value (the voucher's Mode box has no id known from a live run). */
async function focused(app: App): Promise<{ id: string; value: string; inLine: boolean }> {
  return app.page.evaluate(() => {
    const e = document.activeElement as HTMLInputElement | null;
    return { id: e?.id || '', value: String(e?.value ?? ''), inLine: !!e && (/ledgerLinkID/.test(e.id || '') || !!e.closest('[col-id="ledgerLinkID"]')) };
  });
}

/** Type an amount key by key into the focused voucher cell (the grid keeps only typed keys, as os.receiptTo). */
async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.sleep(0.3); }
}

test("Payment / receipt mode defaults to the mode used in the last voucher → new debtor → Receipt with a bank as Receipt Mode, 10 as Advance, saved → the new receipt pre-selects that bank → Space: mode can be changed to Cash Account → Esc",
  { tag: ['@TC_CACC_099', '@p3', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_099', createsData: true });
  const party = os.freshName('QA_Party_CACC_099');
  let bank = '';
  let mode = { id: '', value: '', inLine: false };

  await test.step("Precondition (sheet): Company: QA Billing General (the case is trade:all; any QA trade company can be used). Data: a bank ledger (e.g. QA_Bank) and QA_Party_Debtor.", async () => {
    await app.useCompany(os.COMPANY);
    await om.newParty(app, party);   // the debtor of this run (Select Party > Create/F2, Bill By Bill)
  });

  await test.step("1-2. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens; Click Create (or press F2) to open a new receipt", async () => {
    await os.home(app);
    await app.openScreen('receipt', { note: 'Accounting Trans. > Receipt' });
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create/F2' });
    await app.waitText('Receipt Voucher');
    await app.sleep(3);
  });

  await test.step("3. In Receipt Mode press Space, pick 'QA_Bank' and press Enter", async () => {
    await app.press('Space', { note: 'Space in Receipt Mode' });
    const names = await listNames(app);
    await app.note('Receipt modes: ' + JSON.stringify(names));
    bank = names.find((n) => /bank/i.test(n) && !/cash/i.test(n)) || '';
    expect(bank, 'a bank ledger is offered as Receipt Mode').not.toBe('');
    await pickInList(app, bank);
  });

  await test.step("4. Account = QA_Party_Debtor, Enter; Date today, Enter; Amount 10, Enter", async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', optional: true, unlessText: 'Ledger Master', note: 'Account list' });
    await app.waitText('Ledger Master');
    await pickInList(app, party);
    await digits(app, '#txt-drAmount-0', 10);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 10' });
    await app.sleep(2);
    await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short amount' });
    await app.waitText('Bill Adjustment');
  });

  await test.step("5. In Bill Adjustment set Reference Type = Advance, press F10; save with End", async () => {
    const prompt = await os.adjSave(app, 'Yes');   // nothing selected: the 10 goes to Advance (FE_OS_010 path)
    await app.note('Advance question: ' + (prompt || '(not asked)'));
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save the receipt' });
    await app.waitText('Receipt Voucher Saved Successfully');
    await app.sleep(3);
    await app.press('Escape', { optional: true, ifText: 'Select Format', note: 'Close the print window if it comes' });
    await app.note('Toasts: ' + (await toasts()));
  });

  await test.step("6. In the new empty receipt read the Receipt Mode", async () => {
    mode = await focused(app);
    await app.note('Receipt Mode of the new receipt: ' + JSON.stringify(mode));
    await app.screenshot('TC_CACC_099_new_receipt');
    expect(mode.value, `the new receipt pre-selects ${bank} (the mode of the last voucher)`).toContain(bank);
  });

  await test.step("7. Press Space on the mode and pick Cash Account (to check it can be changed)", async () => {
    await app.press('Space', { note: 'Space on the Receipt Mode' });
    const names = await listNames(app);
    expect(names, 'the list opens with Cash Account').toContain('Cash Account');
    await pickInList(app, 'Cash Account');
    const now = mode.id ? await app.page.locator(`#${mode.id}`).inputValue().catch(() => '') : (await focused(app)).value;
    expect(now, 'the mode can be changed to Cash Account').toContain('Cash Account');
  });

  await test.step("8. Press Esc without saving", async () => {
    await os.leave(app);   // Esc without saving
  });


});
