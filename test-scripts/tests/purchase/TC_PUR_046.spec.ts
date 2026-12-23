// TC_PUR_046: Debit Note Book report: Report > Combined Report > Books of Account > Debit Note   (P2; scenario DNV-03)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is overwritten.
// Selectors: Debit Note voucher create / list / open / Delete from purchase/TC_PUR_044 and TC_PUR_045 (passed
// 19-Nov-2026); Report > Books of Account > Debit Note from TC_PUR_047 (passed 19-Nov-2026); Date Filter window
// (Alt+D, input#fromDateFilter / input#toDateFilter, #btn-Ok) from gst/TC_CACC_078 (passed 18-Nov-2026).
// Test data the script makes itself: a NEW supplier QA_Supp_PUR046_<time> (Sundry Creditors, made in a purchase bill's
// Select Party window, the bill left unsaved) and one debit note Dr that supplier / Cr Purchase 146.00 today (the
// precondition "at least one saved debit note in the current period"). The sheet's QA_Supplier_Reg is replaced by it.
// Data notes: company QA GST Billing General (os.COMPANY, as the YAML). The voucher is deleted at the end.
// Destructive: saves and deletes one debit note voucher in the QA company.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const AMOUNT = 146;

// ---------------------------------------------------------------- local steps (Debit Note voucher: TC_PUR_044/045/047/056, passed 19-Nov-2026)

const DN_LIST = 'Debit Note Voucher List';
const SEARCH = 'input[placeholder="Search here.."]';
/** XPath of the list row(s) of `party` whose Amount is `amount` (commas ignored). */
const dnRow = (party: string, amount: number) =>
  `//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]][.//div[@col-id="tmp_amount" and contains(translate(.,",",""),"${amount.toFixed(2)}")]]`;
const vnoRow = (vno: string) => `//div[@role="row"][.//div[@col-id="voucherNo" and normalize-space(.)="${vno}"]]`;

async function toastLike(app: App, toasts: () => Promise<string>, re: RegExp, ms = 10000): Promise<string> {
  for (let t = 0; t < ms && !re.test(await toasts()); t += 500) await app.sleep(0.5);
  return toasts();
}

/** A NEW supplier (Sundry Creditors), made in the 'Select Party' window of a purchase bill that is then left unsaved. */
async function makeSupplier(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'Purchase Bill (Alt+P): its Select Party window creates the supplier' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await om.createSupplier(app, name);
  await os.home(app);
}

/** Side menu Accounting Trans. > Debit Note: the 'Debit Note Voucher List'. */
async function debitNoteList(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase (folds other groups)' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]', { note: 'Side menu: Accounting Trans.' });
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]', { note: 'Accounting Trans. > Debit Note' });
  await app.waitText(DN_LIST);
  await app.sleep(3);
}

/** Create/F2 on the list; a transaction-preferences window is saved when it shows. */
async function createVoucher(app: App): Promise<void> {
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window[contains(.,"Preference")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true, note: 'Transaction preferences: Save (when shown)' });
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
}

/** 'Ledger Master' window of a voucher line: search and take `name`. */
async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

/** Date box: leave it (Enter): the account list of line 1 opens. */
async function dateEnter(app: App): Promise<void> {
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]', note: 'Date: Enter' });
  await app.sleep(1.5);
}

/** A Bill Adjustment window (a Bill-By-Bill supplier) is saved with nothing ticked (the amount goes to advance). */
async function adjustmentIfAsked(app: App): Promise<void> {
  for (let t = 0; t < 6 && !(await os.seen(app, 'Bill Adjustment')); t++) await app.sleep(0.5);
  if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app, 'Yes');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
}

/** Line 1 (Dr): `ledger`, Debit `amount` (typed as text, e.g. '0.01'). */
async function drLine(app: App, ledger: string, amount: string): Promise<void> {
  await pickLedger(app, ledger);
  await app.assertVisible(`xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="${ledger}"]`, { note: `Line 1 is ${ledger}` });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Debit of line 1' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', amount, { insideModal: true, note: `Debit ${amount}` });
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await adjustmentIfAsked(app);
}

/** Line 2 (Cr): `ledger`, Credit `amount`. The voucher proposes the Dr total on line 2 (TC_PUR_044, live): when it
 *  already shows `amount` nothing is typed (typing + Enter would open a third line), else the amount is typed. */
async function crLine(app: App, ledger: string, amount: string): Promise<void> {
  await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2 (Cr)' });
  await pickLedger(app, ledger);
  await app.assertVisible(`xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID" and normalize-space(.)="${ledger}"]`, { note: `Line 2 is ${ledger}` });
  const shown = (await app.page.locator('xpath=(//div[@row-index="1"]//div[@col-id="crAmount"])[1]').innerText().catch(() => '')).replace(/,/g, '').trim();
  if (os.num(shown) !== Number(amount)) {
    await app.click('xpath=(//div[@row-index="1"]//div[@col-id="crAmount"])[1]', { note: 'Credit of line 2' });
    await app.sleep(1);
    await app.press('Control+a', { target: '#txt-crAmount-1' });
    await app.fill('#txt-crAmount-1', amount, { insideModal: true, note: `Credit ${amount}` });
    await app.press('Tab', { target: '#txt-crAmount-1' });
    await app.sleep(1.5);
    await adjustmentIfAsked(app);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'No third line: close the account list' });
  } else await app.note(`Line 2 Credit shows ${shown} (= ${amount})`);
  await app.sleep(1);
}

/** Narration (textarea remark, TC_PUR_056). */
async function narration(app: App, text: string): Promise<void> {
  await app.click('textarea[formcontrolname="remark"]', { note: 'Narration' });
  await app.fill('textarea[formcontrolname="remark"]', text, { note: `Narration '${text.slice(0, 40)}'` });
}

/** F10 / End save; Save in a confirm window when shown. Returns what the app said; saved = the print window came. */
async function saveVoucher(app: App): Promise<{ said: string; saved: boolean }> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'End / F10 Save' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window[not(contains(.,"Format"))]//button[normalize-space()="Save" or normalize-space()="SAVE"]', { optional: true, insideModal: true, note: 'Confirm window: Save (when shown)' });
  let saved = false;
  for (let t = 0; t < 30 && !saved; t++) {
    saved = /Format/.test(await om.windowsText(app)) || /Saved Successfully|Updated Successfully/i.test(await toasts());
    if (!saved) await app.sleep(0.5);
  }
  const said = `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
  await app.note(`Voucher save: ${said.slice(0, 300) || '(nothing)'}`);
  return { said, saved };
}

/** After a save: print window Close, the next account list and empty voucher closed, dashboard. */
async function closeAfterSave(app: App): Promise<void> {
  await app.click('role=button:Close', { insideModal: true, optional: true, note: 'Close the print window' });
  await app.sleep(2);
  await app.press('Escape', { optional: true, note: 'Close the next account list' });
  await app.sleep(1.5);
  await app.click('role=button:Close', { optional: true, note: 'Close the next empty voucher' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

/** One debit note Dr `party` / Cr `crLedger` of `amount` (optional narration), saved; returns its Voucher No. from the list. */
async function makeDebitNote(app: App, party: string, crLedger: string, amount: number, remark?: string): Promise<string> {
  await debitNoteList(app);
  await createVoucher(app);
  await dateEnter(app);
  await drLine(app, party, String(amount));
  await crLine(app, crLedger, String(amount));
  if (remark) await narration(app, remark);
  const r = await saveVoucher(app);
  expect(r.saved, `the debit note of ${amount} is saved (${r.said.slice(0, 120)})`).toBe(true);
  await closeAfterSave(app);
  await debitNoteList(app);
  return voucherNoOf(app, party, amount);
}

/** Voucher No. of the (first) row of `party` / `amount` in the open list. */
async function voucherNoOf(app: App, party: string, amount: number): Promise<string> {
  return app.readValue(`xpath=(${dnRow(party, amount)})[1]//div[@col-id="voucherNo"]`, 'vno', { note: `Voucher No. of ${party} ${amount}` });
}

/** List search box: `text`. */
async function searchList(app: App, text: string): Promise<void> {
  await app.click(SEARCH);
  await app.press('Control+a', { target: SEARCH });
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

/** Open the voucher `vno` from the list (row -> Enter): the voucher view with 'F3 Modify'. */
async function openVoucher(app: App, vno: string): Promise<void> {
  await app.click(`xpath=(${vnoRow(vno)})[1]//div[@col-id="tmp_ledgername"]`, { note: `Row of voucher ${vno}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
  await app.assertVisible('role=button:F3 Modify');
}

/** Open voucher view: Delete -> Yes. Returns the toasts. */
async function deleteOpenVoucher(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('role=button:Del Delete');
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  const said = await toastLike(app, toasts, /delete/i, 8000);
  await app.note(`Delete: ${said || '(no toast)'}`);
  await app.waitText(DN_LIST);
  await app.sleep(2);
  return said;
}

/** Clean-up: list -> voucher `vno` -> Delete -> Yes; it is gone from the list. */
async function deleteVoucher(app: App, vno: string): Promise<void> {
  await debitNoteList(app);
  await searchList(app, vno);
  await openVoucher(app, vno);
  await deleteOpenVoucher(app);
  await searchList(app, vno);
  expect(await app.page.locator(`xpath=${vnoRow(vno)}`).count(), `voucher ${vno} is gone from the list`).toBe(0);
  await os.home(app);
}

/** Report > Combined Report > Books of Account > Debit Note (TC_PUR_047). */
async function debitNoteBook(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[@title="Reports" and starts-with(@id,"menu-9-")]', { note: 'Side menu: Reports (Combined Report)' });
  await app.waitText('Books of Account');
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space()="Books of Account"]/following::a[normalize-space()="Debit Note"][1]', { note: 'Books of Account > Debit Note' });
  await app.waitText('Books of Account : Debit Note');
  await app.sleep(3);
}

/** Ledger Master closing balance as a signed number: Cr (payable) +, Dr -. '' (no balance) = 0. */
async function signedBalance(app: App, ledger: string): Promise<number> {
  const b = await om.ledgerBalance(app, ledger);
  return /Dr/i.test(b) ? -os.num(b) : os.num(b);
}
/** Values of the grid column headed `header` (all rows, the grid scrolled so no row is missed). */
async function columnValues(app: App, header: RegExp): Promise<string[]> {
  return app.page.evaluate(async (src) => {
    const re = new RegExp(src, 'i');
    const head = ([...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).find((h) => re.test((h.innerText || '').trim()));
    if (!head) return ['__NO_COLUMN__'];
    const id = head.getAttribute('col-id');
    const seen = new Map<string, string>();
    const grab = () => document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header') || r.closest('[class*="floating"]')) return;
      const c = r.querySelector(`[col-id="${id}"]`) as HTMLElement | null;
      if (c && (c.innerText || '').trim()) seen.set(r.getAttribute('row-index')!, (c.innerText || '').trim());
    });
    const v = document.querySelector('.ag-body-viewport') as HTMLElement | null;
    grab();
    if (v) {
      for (let y = 0; y <= v.scrollHeight; y += 300) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 200)); grab(); }
      v.scrollTop = 0;
    }
    return [...seen.values()];
  }, header.source);
}

/** Date Filter (the 'Date' key, Alt+D): From = 1st of this month, To = today, Ok. */
async function dateFilterThisMonth(app: App): Promise<void> {
  await app.press('Alt+D', { note: "'Date' in the shortcut keys" });
  await app.waitText('Date Filter');
  await app.sleep(1);
  await app.fill('input#fromDateFilter', '{month_start}', { insideModal: true, note: 'From = 1st of this month' });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true, note: 'To = today' });
  await app.click('#btn-Ok', { insideModal: true, note: 'Ok' });
  await app.sleep(3);
}

test('Debit Note Book report → new supplier + debit note 146.00 today → Report > Combined Report > Books of Account > Debit Note → Date 1st of month..today → columns Date, Voucher No., Particular, Debit, Credit; same vouchers as the Debit Note Voucher List → Enter opens Modify Debit Note Voucher with Modify / Delete / Print → Back changes nothing',
  { tag: ['@TC_PUR_046', '@p2', '@purchase', '@debit-note'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_046', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_PUR046');

  // precondition: at least one saved debit note in the current period (made here)
  await makeSupplier(app, supplier);
  const vno = await makeDebitNote(app, supplier, 'Purchase', AMOUNT);
  expect(vno, 'the test debit note has a Voucher No.').toBeTruthy();
  // the Debit Note Voucher List for the same dates (for the count check of step 5)
  await dateFilterThisMonth(app);
  const listed = await columnValues(app, /^Voucher No/);
  await app.note(`Debit Note Voucher List, 1st of month..today: ${listed.length} vouchers`);
  expect(listed, 'the Debit Note Voucher List has a Voucher No. column').not.toContain('__NO_COLUMN__');
  expect(listed, 'the list for these dates has the test voucher').toContain(vno);

  await test.step("1. Click Report in the left menu; the 'Combined Report' window opens", async () => {
    await os.home(app);
    await app.click('xpath=//a[@title="Reports" and starts-with(@id,"menu-9-")]', { note: 'Side menu: Reports' });
    await app.waitText('Books of Account');
    await app.sleep(2);
  });

  await test.step("2-3. Under the 'Books of Account' tab select 'Debit Note'; the 'Books of Account: Debit Note' window opens", async () => {
    await app.click('xpath=//*[normalize-space()="Books of Account"]/following::a[normalize-space()="Debit Note"][1]', { note: 'Books of Account > Debit Note' });
    await app.waitText('Books of Account : Debit Note');
    await app.sleep(3);
    expect(await app.page.locator('body').innerText(), "window title 'Books of Account: Debit Note'").toMatch(/Books of Account\s*:\s*Debit Note/);
  });

  await test.step("4. Click 'Date' in the shortcut keys on the right; in the Date filter set From = 1st of this month, To = today; click Ok", async () => {
    await dateFilterThisMonth(app);
  });

  await test.step('5. Look at the columns and rows', async () => {
    const heads = (await app.page.locator('.ag-header-cell').allInnerTexts()).map((h) => h.trim());
    await app.note(`Debit Note Book columns: ${heads.join(' | ')}`);
    for (const col of [/^Date/, /^Voucher No/, /^Particular/, /^Debit/, /^Credit/]) {
      expect(heads.some((h) => col.test(h)), `the book has the column ${col.source.slice(1)}`).toBe(true);
    }
    const book = await columnValues(app, /^Voucher No/);
    await app.note(`Debit Note Book, 1st of month..today: ${book.length} vouchers`);
    expect(book, 'the test voucher is in the book').toContain(vno);
    expect([...new Set(book)].sort(), 'all debit notes of the chosen dates are listed (same vouchers as the Debit Note Voucher List)')
      .toEqual([...new Set(listed)].sort());
    await app.assertVisible(`xpath=//div[@role="row"][.//div[normalize-space(.)="${vno}"]][.//div[contains(translate(.,",",""),"${AMOUNT.toFixed(2)}")]]`, { note: `voucher ${vno} with ${AMOUNT.toFixed(2)}` });
  });

  await test.step("6. Press Enter on one entry; the 'Modify Debit Note Voucher' window opens", async () => {
    await app.click(`xpath=(//div[@role="row"][.//div[normalize-space(.)="${vno}"]])[1]//div[@col-id][1]`, { note: `Entry ${vno}` });
    await app.press('Enter', { note: 'Open the entry' });
    await app.sleep(4);
    await app.waitText('Modify Debit Note Voucher');
  });

  await test.step('7. Look at the Modify, Delete, Print buttons and the share options (WhatsApp, E-mail, Drive); click Back without changing', async () => {
    await app.assertVisible('role=button:F3 Modify', { note: 'Modify is available' });
    await app.assertVisible('role=button:Del Delete', { note: 'Delete is available' });
    await app.assertVisible('xpath=//button[contains(normalize-space(),"Print")]', { note: 'Print is available' });
    const text = await app.page.locator('body').innerText();
    for (const share of [/WhatsApp/i, /E-?mail/i, /Drive/i]) expect(text, `share option ${share.source} is shown (looked at, never clicked)`).toMatch(share);
    await app.click('xpath=//button[contains(normalize-space(),"Back")]', { note: 'Back (nothing changed)' });
    await app.sleep(3);
    await app.waitText('Books of Account : Debit Note');
    await app.assertVisible(`xpath=//div[@role="row"][.//div[normalize-space(.)="${vno}"]][.//div[contains(translate(.,",",""),"${AMOUNT.toFixed(2)}")]]`, { note: 'nothing changed after Back: same voucher, same amount' });
  });

  // clean-up: the test voucher is deleted
  await deleteVoucher(app, vno);
});
