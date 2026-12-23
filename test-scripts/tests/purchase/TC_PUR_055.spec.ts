// TC_PUR_055: Double click on Save / refresh mid-save   (P2; scenario DNV-12)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run, shared QA_Supplier) is overwritten.
// Selectors: Debit Note voucher create / list / open / Delete from purchase/TC_PUR_044, TC_PUR_045 (passed 19-Nov-2026);
// narration textarea[formcontrolname="remark"] from TC_PUR_056 (passed); Ledger Master balance from
// lib/outstandingMoreSteps.ledgerBalance.
// Test data the script makes itself: a NEW supplier QA_Supp_PUR055_<time> (Sundry Creditors, made in a purchase bill's
// Select Party window, the bill left unsaved) for the sheet's QA_Supplier_Reg; Cr ledger 'Purchase'. With no other
// entries, the supplier's balance is exactly the sum of this case's vouchers.
// Data notes: company QA GST Billing General (os.COMPANY, as the YAML). "Press End twice quickly" is done with the
// F10 / End save key pressed twice without a pause. The test vouchers are deleted at the end (sheet).
// Destructive: saves and deletes up to two debit note vouchers in the QA company.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const FIRST = 300;
const SECOND = 301;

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
test('Double save / refresh mid-save of a debit note → new supplier → Dr / Cr 300, End twice quickly → ONE voucher of 300 and one success message → voucher 301, F5 right after End → one voucher of 301 or none, never two → supplier ledger shows each amount once → test vouchers deleted',
  { tag: ['@TC_PUR_055', '@p2', '@purchase', '@debit-note'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_055', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supp_PUR055');
  let n301 = 0;

  await makeSupplier(app, supplier);

  await test.step("1. Open Accounting Trans. > Debit Note. The 'Debit Note Voucher List' opens", async () => {
    await debitNoteList(app);
  });

  await test.step('2. Click Create/F2 (if a transaction-preferences window appears, click its Save)', async () => {
    await createVoucher(app);
  });

  await test.step('3. Check the Date field = today and note the Voucher No.', async () => {
    await app.assertValue('input[id^="txtEntryDate"]', '{today}', { note: 'Date = today' });
    // live 19-Dec-2026 (run 2 screenshot): on Create the Voucher No. box is EMPTY; MargBooks fills the next number when
    // the Date is left with Enter (the first voucher showed 0000003 after that). Enter on the date first, then read.
    await dateEnter(app);
    // live 19-Dec-2026 (run 1): the first read right after Create gave "" (TC_PUR_054 the same). Read the VISIBLE Voucher
    // No. box (selectors of accounting/TC_ACC_002) for up to 5 s, then screenshot it; the assert stays strict.
    let vno = '';
    for (let t = 0; t < 10 && !vno; t++) {
      for (const sel of ['[id^="txtVoucherNo"]', '[formcontrolname="voucherNo"]', '[formcontrolname="entryNo"]', 'xpath=//*[normalize-space(text())="Voucher No."]/following::input[1]']) {
        const box = app.page.locator(`${sel} >> visible=true`).first();
        if (!(await box.count())) continue;
        vno = ((await box.inputValue().catch(() => '')) || '').trim();
        if (vno) break;
      }
      if (!vno) await app.sleep(0.5);
    }
    await app.note(`Voucher No.: "${vno}"`);
    await app.screenshot('TC_PUR_055_voucher_no');
    expect(vno, 'the voucher has a number').toMatch(/\S/);
  });

  await test.step('4. Row 1 (Dr): in the account cell pick QA_Supplier_Reg from the Ledger window, type Debit amount 300', async () => {
    // the date was already left with Enter in step 3
    await drLine(app, supplier, String(FIRST));
  });

  await test.step('5. Row 2 (Cr): pick ledger Purchase, type Credit amount 300', async () => {
    await crLine(app, 'Purchase', String(FIRST));
  });

  await test.step("6. Narration: type 'QA debit note test'", async () => {
    await narration(app, 'QA debit note test');
  });

  let toasts: () => Promise<string> = async () => '';
  await test.step('7. Press End twice quickly (or double click the Save button in the confirm window)', async () => {
    toasts = os.watchToasts(app);
    await app.page.keyboard.press('F10');
    await app.page.keyboard.press('F10');
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window[not(contains(.,"Format"))]//button[normalize-space()="Save" or normalize-space()="SAVE"]', { optional: true, insideModal: true, note: 'Confirm window: Save (when shown)' });
  });

  await test.step('8. Wait for the message; search the list for today', async () => {
    await toastLike(app, toasts, /Saved Successfully/i, 15000);
    await app.sleep(3);
    const all = await toasts();
    await app.note(`Messages after the double save: ${all || '(none)'}`);
    expect((all.match(/Saved Successfully/gi) || []).length, 'one success message').toBe(1);
    await closeAfterSave(app);
    await debitNoteList(app);
    expect(await app.page.locator(`xpath=${dnRow(supplier, FIRST)}`).count(), 'only ONE voucher of 300 is in the list').toBe(1);
  });

  await test.step('9. Create another voucher (amount 301) and press F5 (refresh) right after pressing End', async () => {
    await debitNoteList(app);
    await createVoucher(app);
    await dateEnter(app);
    await drLine(app, supplier, String(SECOND));
    await crLine(app, 'Purchase', String(SECOND));
    await narration(app, 'QA debit note test');
    await app.page.keyboard.press('F10');
    await app.reload({ note: 'F5 (refresh) right after End' });
    await app.sleep(6);
  });

  await test.step('10. After reload search the list for today', async () => {
    await debitNoteList(app);
    n301 = await app.page.locator(`xpath=${dnRow(supplier, SECOND)}`).count();
    await app.note(`FINDING: refresh mid-save left ${n301} voucher(s) of 301`);
    expect(n301, 'refresh mid-save: one voucher of 301 or none, never two').toBeLessThanOrEqual(1);
    // supplier ledger shows each amount once: 300 (+ 301 when that one was saved), on the Dr side
    expect(await signedBalance(app, supplier), 'supplier ledger shows the amount once').toBe(-(FIRST + n301 * SECOND));
  });

  // sheet: delete test vouchers afterwards
  await debitNoteList(app);
  const v300 = await voucherNoOf(app, supplier, FIRST);
  const v301 = n301 ? await voucherNoOf(app, supplier, SECOND) : '';
  await deleteVoucher(app, v300);
  if (v301) await deleteVoucher(app, v301);
});
