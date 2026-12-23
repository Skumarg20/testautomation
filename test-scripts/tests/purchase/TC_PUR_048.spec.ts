// TC_PUR_048: Modify a saved debit note (amount, narration)   (P2; scenario DNV-05)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run, shared QA_Supplier) is overwritten.
// Selectors: Debit Note voucher create / list search / open / F3 Modify / Delete from purchase/TC_PUR_044, TC_PUR_045
// (passed 19-Nov-2026); narration textarea[formcontrolname="remark"] from TC_PUR_056 (passed); Books of Account >
// Debit Note from TC_PUR_047 (passed); Ledger Master closing balance from lib/outstandingMoreSteps.ledgerBalance.
// Test data the script makes itself: a NEW supplier QA_Supp_PUR048_<time> (Sundry Creditors, made in a purchase bill's
// Select Party window, the bill left unsaved) and the precondition debit note Dr that supplier / Cr Purchase 500.00,
// narration 'QA debit note test'. The sheet's QA_Supplier_Reg is replaced by the new supplier: its only entry is this
// voucher, so its ledger balance is the voucher amount (500.00 Dr before, 750.00 Dr after the modify).
// Data notes: company QA GST Billing General (os.COMPANY, as the YAML). The voucher is deleted at the end.
// Destructive: saves, modifies and deletes one debit note voucher in the QA company.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const BEFORE = 500;
const AFTER = 750;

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
test('Modify a saved debit note (amount, narration) → new supplier + debit note 500.00 "QA debit note test" → open it, Modify: Dr 750 / Cr 750, narration "QA debit note modified" → End, Save → same Voucher No. with 750.00 (no second row), narration kept, Debit Note Book 750.00, supplier ledger 750.00',
  { tag: ['@TC_PUR_048', '@p2', '@purchase', '@debit-note'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_048', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_PUR048');

  // precondition: a saved debit note Dr supplier / Cr Purchase 500, narration 'QA debit note test' (made here)
  await makeSupplier(app, supplier);
  const vno = await makeDebitNote(app, supplier, 'Purchase', BEFORE, 'QA debit note test');
  expect(vno, 'the debit note has a Voucher No.').toBeTruthy();
  expect(await signedBalance(app, supplier), 'supplier balance before the modify: 500.00 Dr').toBe(-BEFORE);

  await test.step("1. Open Accounting Trans. > Debit Note; the 'Debit Note Voucher List' opens", async () => {
    await debitNoteList(app);
  });

  await test.step('2. Type the Voucher No. in the search box', async () => {
    await searchList(app, vno);
    await app.assertVisible(`xpath=${vnoRow(vno)}`, { note: `voucher ${vno} is found` });
  });

  await test.step("3. Double click the row (or press Enter); the 'Modify Debit Note Voucher' window opens", async () => {
    await openVoucher(app, vno);
    // live 19-Dec-2026 (run 1, fail_step_124): the voucher opens in VIEW mode ('Debit Note Voucher', buttons F3 Modify /
    // Delete / Print). F3 Modify turns it into 'Modify Debit Note Voucher'.
    await app.click('xpath=//button[contains(normalize-space(),"Modify")] >> visible=true', { optional: true, note: 'F3 Modify (the voucher opened in view mode)' });
    await app.sleep(2);
    // live 21-Dec-2026: after F3 the title stays 'Debit Note Voucher' and the save button turns into 'F10 / End Update'
    // (edit mode) - the Update button is the sign the voucher is open for changes
    await app.assertVisible('xpath=//button[contains(normalize-space(),"Update")] >> visible=true', { note: "edit mode: the 'Update' button is shown" });
  });

  await test.step("4. Click the 'Modify' tab", async () => {
    // already in edit mode after step 3 (the 'Update' button shows): the Modify button is gone then
    await app.click('role=button:F3 Modify', { optional: true, unlessText: 'Update', note: "'Modify' (when still in view mode)" });
    await app.sleep(2);
  });

  await test.step('5. Change the Dr amount to 750 and the Cr amount to 750', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Dr of line 1' });
    await app.sleep(1);
    await app.press('Control+a', { target: '#txt-drAmount-0' });
    await app.fill('#txt-drAmount-0', String(AFTER), { insideModal: true, note: `Dr ${AFTER}` });
    await app.press('Tab', { target: '#txt-drAmount-0' });
    await app.sleep(1.5);
    await adjustmentIfAsked(app);
    await app.click('xpath=(//div[@row-index="1"]//div[@col-id="crAmount"])[1]', { note: 'Cr of line 2' });
    await app.sleep(1);
    await app.press('Control+a', { target: '#txt-crAmount-1' });
    await app.fill('#txt-crAmount-1', String(AFTER), { insideModal: true, note: `Cr ${AFTER}` });
    await app.press('Tab', { target: '#txt-crAmount-1' });
    await app.sleep(1.5);
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="drAmount" and contains(translate(.,",",""),"${AFTER.toFixed(2)}")]`, { note: 'Dr 750.00' });
    await app.assertVisible(`xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(translate(.,",",""),"${AFTER.toFixed(2)}")]`, { note: 'Cr 750.00' });
  });

  await test.step("6. Change Narration to 'QA debit note modified'", async () => {
    await app.press('Control+a', { target: 'textarea[formcontrolname="remark"]' });
    await narration(app, 'QA debit note modified');
    await app.assertValue('textarea[formcontrolname="remark"]', 'QA debit note modified');
  });

  await test.step('7. Press End to save; click Save if a confirm window shows', async () => {
    const r = await saveVoucher(app);
    expect(r.saved, 'the modified voucher is saved').toBe(true);
    expect(r.said, 'success message on save').toMatch(/Successfully/i);
    await closeAfterSave(app);
  });

  await test.step('8. Search the Voucher No. again in the list; then open Report > Combined Report > Books of Account > Debit Note', async () => {
    await debitNoteList(app);
    await searchList(app, vno);
    expect(await app.page.locator(`xpath=${vnoRow(vno)}`).count(), 'the list shows the Voucher No. once (not a second row)').toBe(1);
    const amt = await app.page.locator(`xpath=(${vnoRow(vno)})[1]//div[@col-id="tmp_amount"]`).innerText();
    expect(os.num(amt), 'the list shows Amount 750.00').toBe(AFTER);
    expect(await app.page.locator(`xpath=${dnRow(supplier, BEFORE)}`).count(), 'no row of the old 500.00 is left').toBe(0);
    // reopening shows the new narration
    await openVoucher(app, vno);
    await app.assertValue('textarea[formcontrolname="remark"]', 'QA debit note modified', { note: "reopened: narration 'QA debit note modified'" });
    await os.home(app);
    await debitNoteBook(app);
    await app.assertVisible(`xpath=//div[@role="row"][.//div[normalize-space(.)="${vno}"]][.//div[contains(translate(.,",",""),"${AFTER.toFixed(2)}")]]`, { note: `Debit Note Book: ${vno} with 750.00` });
    expect(await signedBalance(app, supplier), 'supplier ledger shows 750.00 (Dr)').toBe(-AFTER);
  });

  // clean-up: the test voucher is deleted
  await deleteVoucher(app, vno);
});
