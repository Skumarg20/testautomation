// TC_PUR_052: Amount boundaries: 0.01, very large (9,99,99,999.99), 3 decimals   (P2; scenario DNV-09)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run, shared QA_Supplier) is overwritten.
// Selectors: Debit Note voucher create / list / open / Delete from purchase/TC_PUR_044, TC_PUR_045 (passed 19-Nov-2026);
// narration textarea[formcontrolname="remark"] from TC_PUR_056 (passed).
// Test data the script makes itself: a NEW supplier QA_Supp_PUR052_<time> (Sundry Creditors, made in a purchase bill's
// Select Party window, the bill left unsaved) for the sheet's QA_Supplier_Reg; Cr ledger 'Purchase'.
// Data notes: company QA Billing General (the YAML's use_company). The test vouchers are deleted at the end (sheet).
// Destructive: saves and deletes up to three debit note vouchers in the QA company.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const BIG = '99999999.99';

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
/** Text shown in the Dr cell of line 1 / Cr cell of line 2 (commas removed). */
const cellText = async (app: App, row: number, col: 'drAmount' | 'crAmount') =>
  (await app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`).innerText().catch(() => '')).replace(/,/g, '').trim();

test('Debit note amount boundaries → new supplier → 0.01 saves and lists 0.01 → 9,99,99,999.99 saves with the full amount (no scientific notation / overflow) or a clear max-amount message → 10.555 shows 10.55 or 10.56, Dr = Cr, no mismatch error → test vouchers deleted',
  { tag: ['@TC_PUR_052', '@p2', '@purchase', '@debit-note'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_052', createsData: true });
  await app.useCompany(COMPANY);
  const supplier = os.freshName('QA_Supp_PUR052');
  const made: string[] = [];
  let bigSaved = false;
  let shown3 = '';

  await makeSupplier(app, supplier);

  await test.step("1. Open Accounting Trans. > Debit Note. The 'Debit Note Voucher List' opens", async () => {
    await debitNoteList(app);
  });

  await test.step('2. Click Create/F2 (if a transaction-preferences window appears, click its Save)', async () => {
    await createVoucher(app);
  });

  await test.step('3. Check the Date field = today and note the Voucher No.', async () => {
    await app.assertValue('input[id^="txtEntryDate"]', '{today}', { note: 'Date = today' });
    expect(await app.readValue('input[id^="txtVoucherNo"]', 'vno1', { note: 'Voucher No.' }), 'the voucher has a number').toMatch(/\S/);
  });

  await test.step('4. Row 1 (Dr): in the account cell pick QA_Supplier_Reg from the Ledger window, type Debit amount 0.01', async () => {
    await dateEnter(app);
    await drLine(app, supplier, '0.01');
  });

  await test.step('5. Row 2 (Cr): pick ledger Purchase, type Credit amount 0.01', async () => {
    await crLine(app, 'Purchase', '0.01');
  });

  await test.step("6. Narration: type 'QA debit note test'", async () => {
    await narration(app, 'QA debit note test');
  });

  await test.step('7. Press End to save; if a confirm window shows, click Save', async () => {
    const r = await saveVoucher(app);
    expect(r.saved, `0.01 saves (${r.said.slice(0, 120)})`).toBe(true);
    await closeAfterSave(app);
    await debitNoteList(app);
    made.push(await voucherNoOf(app, supplier, 0.01));
  });

  await test.step('8. Note the result; create a second voucher with amount 99999999.99 (9,99,99,999.99) on both rows and save', async () => {
    await debitNoteList(app);
    await createVoucher(app);
    await dateEnter(app);
    await drLine(app, supplier, BIG);
    await crLine(app, 'Purchase', BIG);
    await narration(app, 'QA debit note test');
    const r = await saveVoucher(app);
    bigSaved = r.saved;
    if (r.saved) {
      await closeAfterSave(app);
      await debitNoteList(app);
      made.push(await voucherNoOf(app, supplier, Number(BIG)));
    } else {
      // not saved: only a CLEAR max-amount message is accepted
      expect(r.said, '9,99,99,999.99 refused with a clear max-amount message').toMatch(/max|maximum|limit|exceed|too large|greater than|length/i);
      await os.home(app);
    }
  });

  await test.step('9. Create a third voucher and type 10.555 (3 decimals) on both rows; look at what the field shows before saving; save', async () => {
    await debitNoteList(app);
    await createVoucher(app);
    await dateEnter(app);
    await drLine(app, supplier, '10.555');
    shown3 = await cellText(app, 0, 'drAmount');
    await app.note(`Dr field shows '${shown3}' for 10.555`);
    expect(shown3, 'the Dr field rounds or stops at 2 decimals (10.56 or 10.55)').toMatch(/^10\.5[56]$/);
    await crLine(app, 'Purchase', '10.555');
    const cr = await cellText(app, 1, 'crAmount');
    expect(cr, 'Dr total = Cr total').toBe(shown3);
    await narration(app, 'QA debit note test');
    const r = await saveVoucher(app);
    expect(r.said, "no 'mismatch' error caused by rounding").not.toMatch(/mismatch|not (equal|match)|difference/i);
    expect(r.saved, '10.555 saves').toBe(true);
    await closeAfterSave(app);
    await debitNoteList(app);
    made.push(await voucherNoOf(app, supplier, Number(shown3)));
  });

  await test.step('10. Search each saved Voucher No. in the list and read Amount', async () => {
    const want = [0.01, ...(bigSaved ? [Number(BIG)] : []), Number(shown3)];
    for (let i = 0; i < made.length; i++) {
      await debitNoteList(app);
      await searchList(app, made[i]);
      const amt = (await app.page.locator(`xpath=(${vnoRow(made[i])})[1]//div[@col-id="tmp_amount"]`).innerText()).trim();
      await app.note(`Voucher ${made[i]}: Amount '${amt}'`);
      expect(amt, 'the amount is shown in full, without scientific notation').not.toMatch(/e[+-]?\d/i);
      expect(os.num(amt), `voucher ${made[i]} lists Amount ${want[i]}`).toBe(want[i]);
    }
  });

  // sheet: delete the test vouchers afterwards
  for (const vno of made) await deleteVoucher(app, vno);
});
