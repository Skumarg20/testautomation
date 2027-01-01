/**
 * More Outstanding steps for FE_OS_021-043 (Downloads/TestCases (3).xlsx, sheet "Outstanding", Remark column applied).
 * Built on lib/outstandingSteps.ts (used as it is, not changed) and only app.* steps.
 *
 * Written 14-Dec-2026 WITHOUT a live run (the MargBooks login was busy). Selectors come from:
 *  - lib/outstandingSteps.ts (sale bill, receipt, sale return, Bill Adjustment, Outstanding report: all seen live 11-Dec-2026)
 *  - the Mode Of Payment window of os.saveBill (FE_OS_020, passed live): .modal.show #txt-amount-0, button SAVE
 *  - purchase/TC_CPUR_218 + TC_CPUR_134 (purchase bill Alt+P, purchase return, Payment voucher Ctrl+F2, Alt+O Payable)
 *  - reports/TC_CACC_012 (Ledger Master list Alt+L: closing balance in col-id "0", '<amount> Dr/Cr')
 * Each "TODO live:" says what to confirm on the first run.
 *
 * Reviewer remarks (sheet "Outstanding", 11/14-Dec-2026) used here:
 *  - the Bill Adjustment window does NOT open while a sale bill / sale return is created; the document is saved first,
 *    then opened again and saved with the Tab key, which opens Bill Adjustment (openAdjustment below).
 */
import { expect } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';
import { GST_SUMMARY_SAVE, enterOnBillValue } from './purchaseSteps';

const MODAL = 'ngb-modal-window';
const wait = (app: App, ms: number) => app.page.waitForTimeout(ms);

async function until(app: App, test: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (await test()) return true;
    await wait(app, 250);
  }
  return test();
}

/** Text of every open window (newest first). */
export async function windowsText(app: App): Promise<string> {
  const ms = app.page.locator(`${MODAL}:visible`);
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n');
}

// ------------------------------------------------------------------------------------------------ parties

/** A NEW Bill-By-Bill debtor (Sundry Debtors, no opening, Credit Days 0) made from the Select Party window of a sale
 *  bill that is then left unsaved (the FE_OS_010 precondition steps). */
export async function newParty(app: App, party: string): Promise<void> {
  await os.newSaleBill(app);
  await os.createParty(app, party);
  await os.leave(app);
}

/**
 * In the open 'Select Party' window: Create/F2 a NEW debtor with `creditDays` (os.createParty asserts Credit Days 0,
 * so this one types the days) and pick it.
 */
export async function createPartyWithCredit(app: App, party: string, creditDays: number): Promise<void> {
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { insideModal: true, note: `Party Name ${party}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  await app.press('Control+a', { target: '#txtCreditDays' });
  await app.fill('#txtCreditDays', creditDays, { insideModal: true, note: `Credit Days ${creditDays}` });
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true, note: 'Mobile No. 1 (mandatory)' });
  await app.press('F10', { target: '#txtMobile', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await os.pickParty(app, party);
}

/** Ledger Master list (Alt+L): the closing balance of `ledger` as shown ('1,000.00 Dr'); '' when it shows none. */
export async function ledgerBalance(app: App, ledger: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', ledger, { note: `Search ${ledger}` });
  await app.sleep(3);
  const v = await app.readValue(`xpath=(//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="${ledger}"]])[1]//div[@col-id="0"]`,
    'ledgerBalance', { note: `Closing balance of ${ledger}` });
  await os.home(app);
  return v;
}

// ------------------------------------------------------------------------------------------------ Mode of Payment (sale)

/** F10 on the open sale bill until the 'Mode Of Payment' window is there (Control Room 'Mode of Payment required in Sale' = Yes). */
// Live 14-Dec-2026: the bill page itself has the words 'Mode Of Payment', so waiting for the text did not press F10.
// F10 is pressed until the window's cash box is there (as os.saveBill does, FE_OS_020 passed).
const MOP_CASH = '.modal.show #txt-amount-0 >> nth=0';

export async function mopOpen(app: App): Promise<void> {
  const box = app.page.locator(MOP_CASH);
  // (FE_OS_035, QA Automobile: the save spun for a while before the window came: up to 6 x 6 s)
  for (let i = 0; i < 6 && !(await box.isVisible().catch(() => false)); i++) {
    if (!(await app.page.locator('ngb-modal-window').count())) await app.press('F10', { note: 'F10 Save -> Mode Of Payment' });
    await box.waitFor({ state: 'visible', timeout: 6000 }).catch(() => undefined);
  }
  await app.waitText('Mode Of Payment');
  await app.sleep(1);
}

/** Mode Of Payment window: the cash row = `cash` (0 clears it). */
export async function mopCash(app: App, cash: number): Promise<void> {
  await app.press('Control+a', { target: MOP_CASH });
  await app.fill(MOP_CASH, cash, { insideModal: true, note: `Cash ${cash}` });
  await app.press('Enter', { target: MOP_CASH });
  await app.sleep(1);
}

/** Mode Of Payment window: SAVE; a 'Proceed' (rest to a new reference) is answered when it comes. Returns the toasts. */
export async function mopSave(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'SAVE in Mode Of Payment' });
  await app.sleep(1.5);
  // TODO live: a part-paid bill of a Bill-By-Bill party may ask 'Proceed' (as the purchase side does, TC_CPUR_218)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true, note: 'Proceed (when asked)' });
  await until(app, async () => /Successfully/i.test(await toasts()), 8000);
  return toasts();
}

/** After the save toast: the print window may come (short wait), then the dashboard. */
async function afterSave(app: App, updated: boolean): Promise<void> {
  await app.waitText(updated ? 'Sale Bill Updated Successfully' : 'Sale Bill Saved Successfully');
  await until(app, async () => /Select Format/.test(await windowsText(app)), 4000);
  await os.home(app);
}

/** Save the open sale bill with Mode Of Payment cash `cash`. */
export async function saveWithCash(app: App, cash: number, updated = false): Promise<void> {
  await mopOpen(app);
  await mopCash(app, cash);
  await mopSave(app);
  await afterSave(app, updated);
}

/** One sale bill of `amount` (QA_Item_Exempt x 50) for `party` paid `cash` in Mode Of Payment. Returns the Bill No. */
export async function saleBillCash(app: App, party: string, amount: number, cash: number, opts: { create?: boolean } = {}): Promise<string> {
  await os.newSaleBill(app);
  if (opts.create) await os.createParty(app, party); else await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await os.itemLine(app, amount);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await saveWithCash(app, cash);
  return no;
}

/** Edit the saved bill (Sale Bill list > pencil) and save it again with Mode Of Payment cash `cash` (0 = removed). */
export async function editBillCash(app: App, no: string, cash: number): Promise<void> {
  await os.openBill(app, no);
  await saveWithCash(app, cash, true);
}

// ------------------------------------------------------------------------------------------------ adjustment after save (remark)

/**
 * Reviewer's remark: the Bill Adjustment window does not open while a sale bill / sale return is created. The saved
 * document is opened again (list > pencil) and saved with the Tab key: Bill Adjustment opens; 'Agst Ref' is chosen.
 * Returns the rows offered.
 */
export async function openAdjustment(app: App, kind: 'bill' | 'return', no: string): Promise<os.AdjRow[]> {
  if (kind === 'bill') await os.openBill(app, no); else await os.openReturn(app, no);
  const said = await os.tabSave(app);
  if (!(await os.seen(app, 'Bill Adjustment'))) throw new Error(`Bill Adjustment did not open after saving ${kind} ${no} with Tab. App said: ${said || '(nothing)'}`);
  await os.adjRefType(app, 'Agst Ref');
  const rows = await os.adjRows(app);
  await app.note(`Bill Adjustment of ${kind} ${no} (Agst Ref): ${JSON.stringify(rows)}`);
  return rows;
}

/** The open advance (a Cr row) offered in the Bill Adjustment window; `amount` narrows it. */
export function advanceRow(rows: os.AdjRow[], amount?: number): os.AdjRow | undefined {
  return rows.find((r) => /Cr/i.test(r.balanceText) && (amount === undefined || r.balance === amount));
}

/** Receipt of `amount` with no bill selected: F10 in Bill Adjustment -> 'Amount will be transfered into Advance' Yes -> Save
 *  (the flow of FE_OS_010, passed live). Returns the prompt text. */
export async function advanceReceipt(app: App, party: string, amount: number): Promise<string> {
  // TODO live: the sheet says Reference Type 'Advance'; FE_OS_010 (passed) saves an unselected receipt as advance
  // through the prompt. If the window offers Reference Type 'Advance', choosing it is the same result.
  await os.receiptTo(app, party, amount);
  let prompt = await os.adjSave(app, 'Yes');
  await app.note('Advance prompt: ' + prompt);
  if (!prompt.trim()) {
    // live 23-Dec-2026 (TC_CACC_124, QA GST Billing General): no prompt comes; the app keeps the amount as an advance
    // itself and writes its advance ref into the Narration ('Adv: AD0052,'). That ref is the evidence of the advance.
    const narr = (await app.page.locator('textarea:visible').first().inputValue().catch(() => '')).trim();
    const ref = /Adv:\s*(AD\d+)/i.exec(narr)?.[1];
    await app.note(`No advance prompt; Narration: "${narr}"`);
    if (ref) prompt = `Advance ref ${ref} made by the app (Narration "${narr}")`;
  }
  await os.saveReceipt(app);
  return prompt;
}

// ------------------------------------------------------------------------------------------------ purchase side

export const SUPPLIER = 'QA_Supplier_Reg';

/** Purchase bill (Alt+P) of `amount` = QA_Item_Exempt (amount / 50) x 50 for `supplier`, Invoice No. `inv`.
 *  `cash`: amount in the Mode Of Payment window (Control Room 'Mode of Payment required in Purchase' = Yes). */
/** In the open 'Select Party' window of a purchase: Create/F2 the supplier `name` (Sundry Creditors, Station Others). */
export async function createSupplier(app: App, name: string): Promise<void> {
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party (the supplier is missing)' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { insideModal: true, note: `Party Name ${name}` });
  const grp = app.page.locator('#drpAccountGroup').first();
  const now = await grp.inputValue().catch(() => '');
  if (!/Sundry Creditors/i.test(now)) {
    if (await grp.evaluate((e) => e.tagName === 'SELECT').catch(() => false)) await grp.selectOption({ label: 'Sundry Creditors' });
    else {
      await app.fill('#drpAccountGroup', 'Sundry Creditors', { insideModal: true, note: 'Account Group Sundry Creditors' });
      await app.sleep(2);
      await app.click('xpath=//*[self::li or self::button or self::a or self::div][normalize-space()="Sundry Creditors"]', { insideModal: true, optional: true });
    }
  }
  await app.assertValue('#drpAccountGroup', 'Sundry Creditors', { note: 'Account Group Sundry Creditors' });
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true, note: 'Station Others' });
  await app.fill('#txtMobile', '{{mobile}}', { insideModal: true, optional: true, note: 'Mobile No. 1' });
  // live 21-Dec-2026 (TC_MCAU_049, Mobile Trader, login 2: Mobile No. 1 is mandatory there): on a slow app the typing
  // timed out after 7 digits and the save was refused. An incomplete number is set again in one go.
  const mob = app.page.locator('ngb-modal-window #txtMobile').first();
  if ((await mob.isVisible().catch(() => false)) && !/^\d{10}$/.test((await mob.inputValue().catch(() => '')).replace(/\D/g, ''))) {
    await mob.fill(`9${String(Date.now()).slice(-9)}`);
    await app.note(`Mobile No. 1 set again in one go: ${await mob.inputValue().catch(() => '')}`);
  }
  await app.press('F10', { target: '#txtlegername', note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { note: 'Close the cleared Create Ledger window' });
  await app.click('#btnYes', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
}

export async function purchaseBill(app: App, supplier: string, inv: string, amount: number, opts: { cash?: number } = {}): Promise<void> {
  const qty = amount / os.RATE;
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true, note: `Search ${supplier}` });
  await app.sleep(2.5);
  const row = app.page.locator(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`).first();
  if (!(await row.waitFor({ state: 'visible', timeout: 8000 }).then(() => true, () => false))) {
    // Live 14-Dec-2026: QA_Supplier_Reg is no longer in QA GST Billing General ("Not Found!"). Missing test data is
    // made, not the case changed: the supplier is created here once (Create/F2, Sundry Creditors) and used from then on.
    await createSupplier(app, supplier);
  }
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true, note: `Supplier ${supplier}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice Date: today' });
  await app.sleep(2);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', os.ITEM, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[contains(.,"${os.ITEM}")]`);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { insideModal: true, note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // TODO live: QA_Item_Exempt purchase rate 50 (the sale side refused a rate above the M.R.P. 60; 50 is below it)
  await app.fill('#txt-salePurchaseRate-0', os.RATE, { insideModal: true, note: `Rate ${os.RATE}` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible(`xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"${amount.toFixed(2)}")]`,
    { note: `Invoice Value ${amount.toFixed(2)}` });
  await purchaseSave(app, opts.cash);
}

/** F10 save of the open purchase bill: Mode Of Payment (cash or nothing), Proceed / Bill Adjustment Save when asked. */
export async function purchaseSave(app: App, cash?: number, updated = false): Promise<void> {
  // Live 14-Dec-2026 (FE_OS_041): a purchase save takes up to 3 F10s (Bill Discount -> Bill Value -> save); the page itself
  // has the words 'Mode Of Payment', so F10 is pressed until a window opens or the bill is saved.
  const toasts = os.watchToasts(app);
  // Live 1-Jan-2027 (pre, FE_OS_041 with QA_Supplier_Reg): a 'GST Summary' window can come first; its own Save goes on
  // with the save (the window purchaseSteps.savePurchaseBill already takes). Only acted on when that window is open.
  for (let i = 0, gst = 0; i < 3;) {
    if (gst < 2 && await app.page.locator('ngb-modal-window', { hasText: 'GST Summary' }).count()) {
      gst++;
      await app.click(GST_SUMMARY_SAVE, { insideModal: true, note: 'GST Summary: Save' });
      await app.sleep(2.5);
      await enterOnBillValue(app);
      await app.sleep(1.5);
      continue;
    }
    if (await app.page.locator('ngb-modal-window').count()) break;
    if (/Purchase Bill (saved|Updated) successfully/i.test(await toasts())) break;
    await app.press('F10', { note: i ? 'F10 again (Bill Discount / Bill Value)' : 'F10 Save' });
    i++;
    await app.sleep(2.5);
  }
  if (await app.page.locator('ngb-modal-window', { hasText: 'GST Summary' }).count()) {
    await app.click(GST_SUMMARY_SAVE, { insideModal: true, note: 'GST Summary: Save (after the last F10)' });
    await app.sleep(2.5);
    await enterOnBillValue(app);
    await app.sleep(1.5);
  }
  if (/Mode Of Payment/i.test(await windowsText(app))) {
    if (cash !== undefined) await mopCash(app, cash);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'SAVE in Mode Of Payment' });
    await app.sleep(2);
  }
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // the saved toast lasts ~3 s: read it from the toasts seen since the save started
  const want = updated ? /Purchase Bill Updated Successfully/i : /Purchase Bill saved successfully/i;
  for (let t = 0; t < 40 && !want.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), 'the purchase bill is saved').toMatch(want);
  await app.press('Escape', { optional: true, note: 'Close the next empty bill / print window' });
  await app.sleep(1.5);
  await os.home(app);
}

/** Side menu Purchase > Bill / Return list. */
export async function purchaseList(app: App, title: 'Bill' | 'Return', plus = false): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: fold the other group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase' });
  await app.sleep(2);
  if (plus) await app.click(`xpath=//a[starts-with(@id,"menu-3-") and @title="${title}"]/following-sibling::a[contains(@class,"addLInks")]`, { note: `Purchase > ${title} > +` });
  else await app.click(`xpath=//a[starts-with(@id,"menu-3-") and @title="${title}"]`, { note: `Purchase > ${title}` });
  await app.sleep(3);
}

const pRow = (inv: string) => `(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="${inv}"]])[1]`;

/** Purchase Bill list -> pencil of the bill with Invoice No. `inv`: the bill is open for modification. */
export async function openPurchaseBill(app: App, inv: string): Promise<void> {
  await purchaseList(app, 'Bill');
  await app.waitText('Purchase Bill List');
  await app.click(`xpath=${pRow(inv)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit purchase bill ${inv}` });
  await app.sleep(6);
  await os.okAlerts(app);
}

/** Purchase Bill list -> three dots -> Delete -> Yes. Returns the toasts / windows seen. Is the bill still listed after? */
export async function deletePurchaseBill(app: App, inv: string): Promise<{ said: string; stillListed: boolean; asked: string }> {
  await purchaseList(app, 'Bill');
  await app.waitText('Purchase Bill List');
  const toasts = os.watchToasts(app);
  await app.click(`xpath=${pRow(inv)}//div[@col-id="tmp_LedgerName"]`, { note: `Focus ${inv}` });
  await app.sleep(1);
  await app.click(`xpath=${pRow(inv)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
  await app.sleep(2);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
  await app.sleep(2);
  // Live 14-Dec-2026 (FE_OS_041, 043): Delete shows first a warning alert ('Stock going in negative! OK') and then
  // the question 'Do you want to delete this Bill No.- ...?'. The warning is OK'd and the question answered Yes; any
  // other window is the server's answer and is read below.
  const asked: string[] = [];
  for (let q = 0; q < 4; q++) {
    const top = app.page.locator('ngb-modal-window').last();
    if (!(await top.waitFor({ state: 'visible', timeout: q ? 5000 : 10000 }).then(() => true, () => false))) break;
    const text = ((await top.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    if (/stock going in negative/i.test(text)) {
      asked.push(text);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { insideModal: true, note: `OK: ${text.slice(0, 80)}` });
    } else if (/do you want to delete|are you sure/i.test(text)) {
      asked.push(text);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: `Yes: ${text.slice(0, 80)}` });
    } else break;                                         // the answer
    await app.sleep(2);
  }
  await app.note('Delete questions: ' + asked.join(' / '));
  await until(app, async () => (await toasts()).length > 0 || /\S/.test(await windowsText(app)), 10000);
  await wait(app, 1000);
  const said = `${await toasts()} ${(await windowsText(app)).replace(/\s+/g, ' ')}`.trim();
  await app.note(`Delete purchase bill ${inv}: ${said || '(no message)'}`);
  await os.okAlerts(app);
  await purchaseList(app, 'Bill');
  await app.sleep(2);
  const stillListed = (await app.page.locator(`xpath=${pRow(inv)}`).count()) > 0;
  // asked: the warnings / questions answered on the way (e.g. 'Stock going in negative!') - when the delete is then
  // refused with no further window, that warning IS the app's message (TC_GARM_049, 21-Dec-2026)
  return { said, stillListed, asked: asked.join(' / ') };
}

/**
 * Manual purchase return (Purchase > Return > +, Returns of Bills = Manual) of `amount` for `supplier`. When a Bill
 * Adjustment window opens, nothing is ticked: F10 and the advance prompt Yes keep the return unadjusted. Returns the Dr. Note No.
 */
export async function purchaseReturn(app: App, supplier: string, amount: number): Promise<string> {
  const qty = amount / os.RATE;
  const rtoasts = os.watchToasts(app);
  await purchaseList(app, 'Return', true);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true });
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.select('#returnOfBill', 'Manual');
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
  // Live 14-Dec-2026 (FE_OS_042): the number offered (DN00001) already existed and the save said 'Bill No. Already
  // Exists!': give each return its own Dr. Note No.
  const given = `DN${Date.now().toString().slice(-7)}`;
  await app.fill('[formcontrolname="entryNo"]', given, { note: `Dr. Note No. ${given}` });
  const no = await app.readValue('[formcontrolname="entryNo"]', 'drNo', { note: 'Dr. Note No.' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', os.ITEM, { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { insideModal: true, note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', os.RATE, { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10', { unlessText: 'Bill Adjustment', optional: true });
  await app.sleep(2);
  // TODO live: does the purchase return open Bill Adjustment on save (the sale return does not, reviewer remark)?
  if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app, 'Yes');
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Live 14-Dec-2026 (FE_OS_042): with 'Mode of Payment required in Purchase = Yes' the return asks Mode Of Payment
  // too: SAVE with nothing paid
  if (await until(app, async () => /Mode Of Payment/i.test(await windowsText(app)), 4000)) {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment on the return: SAVE, nothing paid' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  }
  // the saved toast is short; the next empty return ('Select Party') may or may not open (FE_OS_042, 14-Dec-2026)
  const saved = await until(app, async () => /Saved Successfully/i.test(await rtoasts()) || /Select Party/.test(await windowsText(app)), 20000);
  await app.note(`Return save: ${(await rtoasts()) || '(no toast)'}`);
  if (!saved) { await app.screenshot('purchase_return_not_saved'); throw new Error(`the purchase return was not saved: ${await windowsText(app)}`); }
  await app.press('Escape');
  await app.sleep(1.5);
  await os.home(app);
  return no;
}

/** Payment voucher (Ctrl+F2): Dr `supplier` `amount`, Bill Adjustment: tick the bill `inv` -> F10; Cr Cash -> Save. */
export async function paymentAgainst(app: App, supplier: string, amount: number, inv: string): Promise<void> {
  await os.home(app);
  await app.press('Control+F2', { note: 'Payment (Ctrl+F2)' });
  await app.waitText('Payment Voucher');
  await app.press('F2', { ifText: 'Payment Voucher List' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Mode: Cash Account' });
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', supplier, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a');
  for (const ch of String(amount)) await app.press(ch, { note: `Amount ${amount}` });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { note: 'Short amount 0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"${inv}")]]`, { insideModal: true, note: `Bill ${inv}` });
  await app.press('Space');
  await app.sleep(1);
  await os.adjSave(app, 'Yes');
  await app.press('F10', { note: 'Save the payment' });
  await app.waitText('Saved Successfully');
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

export type PayRow = { text: string; BillAmt: number; Adjustment: number; Outstanding: number };

/** Outstanding (Alt+O) > Payable > the supplier > Enter: bill-wise rows (each with its whole row text, to find an Invoice No.). */
export async function outstandingPayable(app: App, supplier: string, shot?: string): Promise<{ listed: boolean; balance: string; rows: PayRow[] }> {
  await os.home(app);
  // Live 14-Dec-2026 (FE_OS_041): Alt+O opens the Receivable report and has no 'Payable' switch. The Payable report is
  // its own route (code: OutstandingagencyreportComponent.pageType, 'Ledger Master : Outstanding Payable Report').
  await app.goto('/partymaster/outstanding-payable-report');
  await app.waitText('Outstanding Payable Report');
  await app.sleep(4);
  const cell = `xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="${supplier}"]`;
  for (let t = 0; t < 3 && !(await app.page.locator(cell).count()); t++) {
    await app.fill('input#SearchBox >> visible=true', supplier, { optional: true, note: `Search ${supplier}` });
    await app.sleep(2.5);
  }
  if (!(await app.page.locator(cell).count())) {
    await app.note(`${supplier} is not in the Outstanding Payable list`);
    if (shot) await app.screenshot(shot);
    return { listed: false, balance: '', rows: [] };
  }
  const balance = (await app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="${supplier}"]]//div[@col-id="0"]`).first().innerText().catch(() => '')).trim();
  await app.click(cell, { note: `Supplier ${supplier}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Bill-wise view' });
  await app.waitText('Due Date');
  await app.sleep(3);
  const raw = await app.page.evaluate(async () => {
    const v = document.querySelector('.ag-body-viewport') as HTMLElement | null;
    const seenRows: Record<string, Record<string, string>> = {};
    const grab = () => document.querySelectorAll('[role=row]').forEach((r) => {
      if (r.closest('.ag-header') || !((r as HTMLElement).innerText || '').trim()) return;
      const k = String(Math.round(r.getBoundingClientRect().top));
      seenRows[k] = seenRows[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => { seenRows[k][c.getAttribute('col-id')!] = ((c as HTMLElement).innerText || '').trim(); });
    });
    grab();
    if (v) {
      for (let x = 0; x <= v.scrollWidth + 600; x += 600) { v.scrollLeft = x; await new Promise((r) => setTimeout(r, 250)); grab(); }
      v.scrollLeft = 0;
    }
    return Object.values(seenRows);
  });
  const rows = (raw as Record<string, string>[]).filter((r) => !/Grand\s*Total/i.test(r.Station || '')).map((r) => ({
    text: Object.values(r).join(' | '), BillAmt: os.num(r.BillAmt), Adjustment: os.num(r.Adjustment), Outstanding: os.num(r.Outstanding),
  }));
  await app.note(`Outstanding Payable of ${supplier}: ${JSON.stringify(rows).slice(0, 1500)} balance ${balance}`);
  if (shot) await app.screenshot(shot);
  return { listed: true, balance, rows };
}

/** dd-mm-yyyy of today + `days`. */
export function dayDash(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
}
