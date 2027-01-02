/**
 * Steps shared by the Outstanding specs FE_OS_001-020 (Downloads/TestCases.xlsx, sheet "Outstanding", with the
 * reviewer's Remark column, 11-Dec-2026). Each function is one manual step of the sheet, built from app.* steps.
 *
 * Seen live in QA GST Billing General on 11-Dec-2026 (MargBooks 4.3.617.b), and used here:
 *  - The sheet's item QA_Item_Nil does not exist in the company, and a rate above the M.R.P. is refused
 *    ("As Per M.R.P Allowed Upto :60"). The 0% item is QA_Item_Exempt at its sale rate 50, so the bill value is made
 *    with the quantity: amount / 50 (1,000 = 20 x 50).
 *  - A sale bill / sale return saved with F10 shows NO Bill Adjustment window (reviewer's remark 2). The window opens
 *    when the document is saved with the Tab key: Tab walks mobile, name, address, Additional Details, the empty
 *    product row, and the next Tab saves ("Sale ... Updated Successfully!") and opens "Bill Adjustment".
 *  - A return that is adjusted cannot be deleted (reviewer's remark 1): "Can't Delete/Cancel Sale Return, Adjustment
 *    Available, Please Rollback The Adjusted Bill And Try Deleting".
 *  - Outstanding Receivable (Alt+O) lists the parties; Enter on a party opens the bill-wise view with the columns
 *    Bill No, Bill Date, Due Date, BillAmt, Adjustment, Outstanding (the last ones are drawn only after scrolling).
 *
 * Selectors of the receipt and the lists come from the recorded specs accounting/TC_ACC_072-079.
 */
import { expect } from '@playwright/test';
import type { App } from './app';
import { spinnerVisible } from './settle';
import { settings } from './config';
import { slowBannerShown } from './overlays';

export const COMPANY = 'QA GST Billing General';
export const ITEM = 'QA_Item_Exempt';
/** The Tax Category of the 0% item (MargBooks' list, live 23-Dec-2026). */
export const EXEMPT_TAX = 'GST Sale-Exempt';
export const RATE = 50;

const MODAL = 'ngb-modal-window';
const pad = (n: number) => String(n).padStart(2, '0');

/** A party name no other run uses: <prefix>_<ddHHmmss>. */
export function freshName(prefix: string): string {
  const d = new Date();
  return `${prefix}_${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/** '1,000.00 Dr' -> 1000 */
export const num = (s: string | undefined | null): number => {
  const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : 0;
};

const wait = (app: App, ms: number) => app.page.waitForTimeout(ms);

/** Is this text on the screen right now? */
export async function seen(app: App, text: string): Promise<boolean> {
  const t = app.page.getByText(text, { exact: false });
  const n = Math.min(await t.count().catch(() => 0), 6);
  for (let i = 0; i < n; i++) if (await t.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

const modalOpen = async (app: App) => (await app.page.locator(`${MODAL}:visible`).count()) > 0;

/** Text of all open windows (a prompt may sit before the Bill Adjustment window in the page, so not only the last). */
async function topModalText(app: App): Promise<string> {
  const ms = app.page.locator(`${MODAL}:visible`);
  const n = await ms.count();
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n');
}

/** Wait until `test()` is true, checking every 250 ms, at most `ms`. */
async function until(app: App, test: () => Promise<boolean>, ms: number): Promise<boolean> {
  for (let t = 0; t < ms; t += 250) {
    if (await test()) return true;
    await wait(app, 250);
  }
  return test();
}

/** The visible Yes / OK (#btnYes) of a confirmation: two can be in the page, one hidden (11-Dec-2026, FE_OS_003). */
const YES = `${MODAL} #btnYes >> visible=true`;
const NO = `${MODAL} #btnNo >> visible=true`;
const hasYes = async (app: App) => (await app.page.locator(YES).count()) > 0;

/**
 * Dashboard from anywhere: every open window is closed (Esc), "Transaction data will be loss ... close?" is answered
 * Yes, then Alt+H. A print window or the party list of the next empty bill blocks Alt+H, so they are closed first.
 */
export async function home(app: App): Promise<void> {
  const page = app.page;
  const onDash = () => new URL(page.url()).pathname.startsWith('/dashboard');
  let storeTakes = 0;
  for (let i = 0; i < 12; i++) {
    // the print window ('Select Format') carries a hidden-ish #btnYes of its own: close it with Esc, never 'Yes' (FE_OS_013/018)
    if (/Select Format/.test(await topModalText(app))) {
      await app.press('Escape', { note: 'Close the print window' });
      await until(app, async () => !/Select Format/.test(await topModalText(app)), 3000);
      continue;
    }
    if (await hasYes(app)) {
      // the confirmation can be closing already when it is seen: a short click, and look again (11-Dec-2026, FE_OS_005/013/016/018)
      const yes = page.locator(YES).first();
      const txt = ((await page.locator(`${MODAL}:visible`).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 90);
      const ok = await yes.click({ timeout: 3000 }).then(() => true, () => false);
      await app.note(`Confirmation "${txt}": Yes ${ok ? 'clicked' : 'could not be clicked: Esc instead'}`);
      if (!ok) {
        // a window like 'Select Party' holds a #btnYes that cannot be clicked (FE_OS_018): close the window instead
        await app.press('Escape', { note: 'Close the open window' });
        await wait(app, 1200);
      } else await until(app, async () => !(await hasYes(app)), 3000);
      continue;
    }
    // live 22-Dec-2026 (TC_GRBI_168, QA Grocery): after a sale saves, the next bill opens with 'Select Store' on top;
    // Esc does not close it (it comes back) - Enter takes the highlighted store, then the empty bill is left as usual
    // ... and in a billing company the new bill's 'Customer List' (or a chemist's 'Patient List') does the same
    if (/^\s*(Select Store|Customer List|Patient List|Doctor List)/.test(await topModalText(app))) {
      await app.press('Enter', { note: "'Select Store' / 'Customer List' on the next bill: take the highlighted row" });
      await wait(app, 1500);
      // live 23-Dec-2026 (TC_CHEM_024, Sale Return in QA Pharma Distribution): Alt+H on the next empty document brings
      // 'Select Store' back again and again - after the second time the document is left by its own 'Esc Close' button
      if (++storeTakes >= 2) {
        const close = page.locator('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]').filter({ visible: true }).last();
        if (await close.count()) {
          await close.click({ timeout: 3000 }).catch(() => undefined);
          await app.note("The empty document is left by its 'Close' button (Alt+H kept bringing 'Select Store' back)");
          await wait(app, 1500);
        }
      }
      continue;
    }
    if (await modalOpen(app)) {
      const before = await page.locator(`${MODAL}:visible`).count();
      await app.press('Escape', { note: 'Close the open window' });
      await until(app, async () => (await hasYes(app)) || (await page.locator(`${MODAL}:visible`).count()) < before, 3000);
      continue;
    }
    if (onDash()) break;
    await app.press('Alt+H', { note: 'Dashboard (Alt+H)' });
    await until(app, async () => onDash() || (await modalOpen(app)), 4000);
  }
  if (!onDash() && !(await modalOpen(app))) {
    // 1-Jan-2027 (TC_ACC_005 on pre: every check had passed, then 12 x Alt+H never left the Ledger screen while the app
    // showed 'Slow internet connection'): open the Dashboard directly, as the fixture's ensureNeutral does
    const slow = await slowBannerShown(page);
    await app.note(`Alt+H did not reach the Dashboard${slow ? " (the app shows 'Slow internet connection')" : ''}: opening it directly`);
    await page.goto(`${settings.BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
    await until(app, async () => onDash(), 15000);
  }
  await app.waitText('Net Sale');
}

// ------------------------------------------------------------------------------------------------ sale bill

/** Sale > Bill > Create (Alt+N): the 'Select Party' window is open. */
let itemEnsured = false;

export async function newSaleBill(app: App): Promise<void> {
  // 21-Dec-2026: a new QA company (login 2) has no QA_Item_Exempt; it is made once per run when missing (M.R.P. 60,
  // Rate A 50 as the QA item; standing rule: the script creates missing test data). Present: only looked up.
  if (!itemEnsured) {
    itemEnsured = true;
    const td = await import('./testData');
    // the 0% item must be 'GST Sale-Exempt', once per run: live 23-Dec-2026 a new item took the first Tax Category
    // (books1: GST Sale - 12%, the bill came to 1,120 for 1,000), and the main QA login's item had been changed to 5%
    // (books6: 1,050) - the test data is set back, as any missing test data is made (only when it differs)
    await td.ensureItem(app, ITEM, 'Others', { mrp: 60, rateA: RATE });
    await td.ensureItemTax(app, ITEM, EXEMPT_TAX);
  }
  await home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Select Party');
  await app.sleep(2);
}

/** In the open 'Select Party' window: Create/F2 a NEW Bill-By-Bill debtor (no opening balance, Credit Days 0) and pick it. */
export async function createParty(app: App, party: string): Promise<void> {
  await app.press('F2', { target: 'input#SearchBox', note: 'Create/F2 in Select Party' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { insideModal: true, note: `Party Name ${party}` });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
  await app.assertValue('#txtCreditDays', '0', { note: 'Credit Days 0' });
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
  await pickParty(app, party);
}

/** In the open 'Select Party' window: search the party and take it. */
export async function pickParty(app: App, party: string): Promise<void> {
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  // Live 14-Dec-2026 (FE_OS_029, 044): an Enter sent before the list was filtered took the first row, Cash Account.
  // Wait for the party's own row and click it first (as itemLine does for the item).
  const row = app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`).first();
  if (await row.waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false)) {
    await row.click();
    await app.press('Enter', { note: `Party ${party}` });
  } else {
    await app.press('Enter', { target: 'input#SearchBox', note: `Party ${party}` });
  }
  await app.sleep(3);
}

/** Line 1: QA_Item_Exempt, quantity = amount / 50 at the item's sale rate 50; the Invoice Value must be `amount`. */
export async function itemLine(app: App, amount: number): Promise<void> {
  const qty = amount / RATE;
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', ITEM, { insideModal: true, note: `Search ${ITEM}` });
  await app.sleep(3);
  // click the item's row first (as TC_ACC_073 does): an Enter sent before the list is filtered takes nothing (11-Dec-2026)
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true, note: `Row ${ITEM}` });
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")]`, { note: `Line 1 is ${ITEM}` });
  await setQty(app, amount);
  void qty;
}

/** Quantity of line 1 so that the document value is `amount` (rate stays 50); checks the Invoice Value. */
export async function setQty(app: App, amount: number): Promise<void> {
  const qty = amount / RATE;
  if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty} (x ${RATE} = ${amount})` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', note: `Rate stays ${RATE}` });
  await app.sleep(1.5);
  await clearDisc1(app);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'Disc 1 % empty' });
  await app.sleep(1.5);
  await ackLossWarning(app);
  await app.assertVisible(
    `xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"${amount.toFixed(2)}")]`,
    { note: `Invoice Value ${amount.toFixed(2)}` });
}

/**
 * The app's loss indication ('Net Loss' / 'Margin Loss' ... 'Loss Amt', a Yes / No window) after a line sold below its
 * cost: answered Yes so the bill goes on - the cases using this line are not about the margin (FE_OS_001 live
 * 23-Dec-2026, login 1: the window stayed open, so f10() saw an open window and sent no F10). Nothing when none shows.
 */
export async function ackLossWarning(app: App): Promise<void> {
  const win = app.page.locator(`${MODAL}:visible`).filter({ hasText: /loss amt/i }).last();
  if (!(await win.waitFor({ state: 'visible', timeout: 2500 }).then(() => true, () => false))) return;
  const txt = ((await win.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 120);
  await win.locator('#btnYes').first().click({ timeout: 5000 }).catch(() => undefined);
  await app.note(`Loss indication answered Yes: "${txt}"`);
  await until(app, async () => !(await win.isVisible().catch(() => false)), 4000);
}

/**
 * The steps leave Disc 1 of line `row` empty, but items can come with a saved item discount (5 % in QA GST Billing
 * General, live 23-Dec-2026: QA_Item_Exempt 1,000 -> Invoice Value 997.50, QA_Item_GST12 1,120 -> 1,064): set it to 0
 * so the line is the plain qty x rate the case means. Nothing is done when Disc 1 is empty or 0.
 */
export async function clearDisc1(app: App, row = 0): Promise<void> {
  const id = `#txt-discount1-${row}`;
  const disc = app.page.locator(`${id}:visible`);
  // the box is there only while the cell is edited (FE_OS_001 live 23-Dec-2026: the cell still showed 5 but had no box
  // yet, so the check passed it by): read the box, else the cell text
  const cell = app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="discount1"])[1]`);
  const shown = (await disc.count())
    ? await disc.inputValue().catch(() => '')
    : ((await cell.innerText({ timeout: 3000 }).catch(() => '')) || '').trim();
  if (Number(shown.replace(/,/g, '') || 0) !== 0) {
    await app.note(`Disc 1 came prefilled with ${shown} %: set to 0 (the steps leave it empty)`);
    await app.press('Control+a', { target: id });   // opens the cell's box when it is not open yet
    await app.fill(id, 0, { note: 'Disc 1 % = 0' });
  }
}

/**
 * Fill every empty name box a sale document asks for before it saves, in screen order: Customer / Patient, then Doctor
 * ('Doctor Name required !', FE_CR_044 22-Dec-2026). Space opens the box's list and Enter takes the first entry; when
 * no list opens a name is typed. Returns how many boxes were filled.
 */
export async function fillNameBoxes(app: App): Promise<number> {
  let filled = 0;
  for (const label of ['Customer Name', 'Patient Name', 'Doctor Name']) {
    const who = app.page.locator(`xpath=(//*[normalize-space()="${label}"]/following::input[1])[1]`);
    if (!(await who.isVisible().catch(() => false)) || (await who.inputValue().catch(() => '')).trim()) continue;
    await who.click({ timeout: 5000 }).catch(() => undefined);
    await app.page.keyboard.press('Space').catch(() => undefined);
    await app.sleep(2);
    if (await modalOpen(app)) {
      await app.press('Enter', { optional: true, note: `${label} list: take the first entry` });
    } else {
      await who.fill(label === 'Doctor Name' ? 'QA Doctor' : 'QA Walk-in').catch(() => undefined);
      await app.press('Enter', { optional: true, note: `${label}: typed` });
    }
    await app.sleep(2);
    filled++;
  }
  return filled;
}

/** F10 until the document is saved or asks something (at most 3 presses, never into an open window). */
async function f10(app: App): Promise<void> {
  // live 23-Dec-2026 (books1, a new QA GST Billing General with no Mode Of Payment / print window): F10 saved at once and
  // no window came, so a second F10 saved the bill again (two bills for one party) - a NEW 'Saved / Updated
  // Successfully' toast after an F10 stops the F10 keys too (toasts already on screen, like the party's 'Record Saved
  // Successfully', do not count: the first F10 is always sent; login 1, FE_OS_001)
  const savedToasts = () => app.page.locator('.notifier__notification:visible, #toast-container .toast:visible, .toast-message:visible')
    .filter({ hasText: /(Bill|Return|Note|Order|Challan|Voucher|Receipt|Payment|Entry)\s+(Saved|Updated) Successfully/i })
    .count().catch(() => 0);                               // a document's toast: not the ledger's 'Record Saved'
  const before = await savedToasts();
  const savedNow = async () => (await savedToasts()) > before;
  for (let i = 0; i < 3; i++) {
    if ((await modalOpen(app)) || (i > 0 && (await savedNow()))) break;
    await app.press('F10', { note: 'F10 Save' });
    // a save with no window takes 3-4 s before its toast (books1): 8 s before another F10 (a window ends it at once)
    await until(app, async () => (await modalOpen(app)) || (await savedNow()), 8000);
  }
  // live 22-Dec-2026 (TC_GRBI_168 cash sale, FE_CR_019 chemist sale): the focus jumps to an empty 'Customer Name' /
  // 'Patient Name' box ('Press SpaceBar') and the bill does not save without one - Space opens its list, Enter takes the
  // first entry; when no list opens a name is typed
  if (!(await modalOpen(app)) && !/Saved Successfully/i.test((await app.page.locator('body').innerText().catch(() => '')) || '')) {
    const filled = await fillNameBoxes(app);
    if (filled) {
      for (let i = 0; i < 2 && !(await modalOpen(app)); i++) {
        await app.press('F10', { note: 'F10 Save (after the customer / patient name)' });
        await until(app, () => modalOpen(app), 3000);
      }
    }
  }
  // live 21-Dec-2026 (TC_GRBI_168, a cash sale): the focus sat in 'Customer Name' and the F10 keys did nothing - when no
  // window came and nothing was saved, the page's own Save button is clicked once
  if (!(await modalOpen(app)) && !/Saved Successfully/i.test((await app.page.locator('body').innerText().catch(() => '')) || '')) {
    await app.click('button[id^="btnSave"] >> visible=true', { optional: true, note: 'F10 / End Save button (the F10 key was not taken)' });
    await until(app, () => modalOpen(app), 3000);
  }
}

/**
 * Save the open sale bill with F10 (credit bill). `cash`: amount typed in the Mode Of Payment window (the window
 * must be on: Control Room 'Mode of Payment required in Sale = Yes'). Ends on the dashboard.
 */
export async function saveBill(app: App, opts: { cash?: number; updated?: boolean } = {}): Promise<void> {
  await f10(app);
  if (opts.cash !== undefined) {
    await app.waitText('Mode Of Payment');
    await app.sleep(1);
    await app.press('Control+a', { target: '.modal.show #txt-amount-0 >> nth=0' });
    await app.fill('.modal.show #txt-amount-0 >> nth=0', opts.cash, { insideModal: true, note: `Cash ${opts.cash}` });
    await app.press('Enter', { target: '.modal.show #txt-amount-0 >> nth=0' });
    await app.sleep(1);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'SAVE in Mode Of Payment' });
  } else if (/Mode Of Payment/i.test(await topModalText(app))) {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE with nothing received (credit bill)' });
  }
  await app.waitText(opts.updated ? 'Sale Bill Updated Successfully' : 'Sale Bill Saved Successfully');
  // the print window may or may not come (4.3.617.b): wait for it a short time only (it cost 10 s a save)
  await until(app, async () => /Select Format/.test(await topModalText(app)), 4000);
  await home(app);
}

/** One credit sale bill of `amount` for `party`; returns its Bill No. `create`: the party is made first (Create/F2). */
export async function saleBill(app: App, party: string, amount: number, opts: { create?: boolean; cash?: number } = {}): Promise<string> {
  await newSaleBill(app);
  if (opts.create) await createParty(app, party); else await pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await itemLine(app, amount);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await saveBill(app, { cash: opts.cash });
  return no;
}

const listRow = (no: string) => `//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]]`;

/** Sale > Bill list (Alt+M). */
export async function saleBillList(app: App): Promise<void> {
  await home(app);
  await app.press('Alt+m', { note: 'Sale Bill list (Alt+M)' });
  await app.waitText('Bill No.');
  await app.sleep(4);
}

/** Alerts shown when an adjusted document is opened ("300 Cr Adjusted in Vch No. ..."): OK. Returns their text. */
export async function okAlerts(app: App): Promise<string> {
  let text = '';
  for (let i = 0; i < 3; i++) {
    const t = await topModalText(app);
    if (!/Alert!/i.test(t)) break;
    text += t.replace(/\s+/g, ' ') + ' ';
    await app.click(YES, { insideModal: true, note: `Alert: ${t.replace(/\s+/g, ' ').slice(0, 80)} -> OK` });
    await until(app, async () => !/Alert!/i.test(await topModalText(app)), 4000);
  }
  return text;
}

/** Sale > Bill list -> Edit (pencil) of the bill: the bill is open for modification. Returns the alert text, if any. */
export async function openBill(app: App, no: string): Promise<string> {
  await saleBillList(app);
  await app.click(`xpath=${listRow(no)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit bill ${no}` });
  await app.sleep(6);
  const alert = await okAlerts(app);
  await app.assertValue('[formcontrolname="entryNo"]', no, { note: `Bill ${no} is open` });
  return alert;
}

/** Edit the bill -> quantity so that the value is `amount` -> Save (F10). */
export async function modifyBill(app: App, no: string, amount: number): Promise<void> {
  await openBill(app, no);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
  await app.sleep(1);
  await setQty(app, amount);
  await saveBill(app, { updated: true });
}

/** Status column of the bill in the Sale Bill list (Paid / Partial / Unpaid). */
export async function billStatus(app: App, no: string): Promise<string> {
  await saleBillList(app);
  await app.assertVisible(`xpath=${listRow(no)}`, { note: `Bill ${no} in the list` });
  // the Status column is far right and drawn only when scrolled to (11-Dec-2026, FE_OS_020): scroll and read it by its header
  const got = await app.page.evaluate(async (bill) => {
    const v = document.querySelector('.ag-body-viewport, .ag-center-cols-viewport') as HTMLElement | null;
    for (let x = 0; v && x <= v.scrollWidth + 600; x += 600) {
      const head = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /^\s*(payment\s*)?status\s*$/i.test((h as HTMLElement).innerText || ''));
      if (head) {
        const id = head.getAttribute('col-id');
        const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === bill));
        const idx = row?.getAttribute('row-index');
        const cell = [...document.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${id}"]`)].pop() as HTMLElement | undefined;
        if (cell && cell.innerText.trim()) return cell.innerText.trim();
      }
      v.scrollLeft = x; await new Promise((r) => setTimeout(r, 300));
    }
    return '';
  }, no);
  await app.note(`Status of bill ${no}: ${got || '(not found)'}`);
  return got;
}

/** In an open list: three dots of the row -> Delete -> confirmation Yes. Returns every toast/alert text seen after it. */
async function deleteRow(app: App, no: string, ask: string): Promise<string> {
  await app.click(`xpath=${listRow(no)}//div[@col-id="entryNo"]`, { note: `Focus row ${no}` });
  await app.click(`xpath=${listRow(no)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
  await app.sleep(1.5);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
  await app.waitText(ask);
  await app.assertText(no);
  const toasts = watchToasts(app);
  await app.click(YES, { insideModal: true, note: 'Yes, delete' });
  await until(app, async () => (await toasts()).length > 0, 8000);
  await wait(app, 1000);
  return (await toasts()) + ' ' + (await topModalText(app)).replace(/\s+/g, ' ');
}

/** Collects the toast texts from now on; call the returned function to read them. */
export function watchToasts(app: App): () => Promise<string> {
  const page = app.page;
  const armed = page.evaluate(() => {
    const w = window as unknown as { __osT?: string[]; __osO?: MutationObserver };
    w.__osT = [];
    w.__osO?.disconnect();
    const grab = () => document.querySelectorAll('.notifier__notification').forEach((e) => {
      const t = ((e as HTMLElement).innerText || '').trim();
      if (t && !w.__osT!.includes(t)) w.__osT!.push(t);
    });
    w.__osO = new MutationObserver(grab);
    w.__osO.observe(document.body, { childList: true, subtree: true });
  }).catch(() => undefined);
  return async () => {
    await armed;
    return ((await page.evaluate(() => (window as unknown as { __osT?: string[] }).__osT || []).catch(() => [])) as string[]).join(' | ');
  };
}

/** Is the document `no` in the list that is open now? */
export async function inList(app: App, no: string): Promise<boolean> {
  return (await app.page.locator(`xpath=${listRow(no)}`).count()) > 0;
}

/** Sale > Bill list -> three dots -> Delete -> Yes. Returns the app's answer (toasts). */
export async function deleteBill(app: App, no: string): Promise<string> {
  await saleBillList(app);
  return deleteRow(app, no, 'Do you want to delete this');
}

// ------------------------------------------------------------------------------------------------ Tab save + Bill Adjustment

/**
 * Save the open bill / return with the Tab key (careportal 308692; reviewer's remark): Tab is pressed until the
 * document saves and the 'Bill Adjustment' window opens. 'Allow Without Bill No.?' (manual return) is answered Yes.
 * Returns the toasts seen (e.g. "Can't Adjust, Already Adjusted Previously" when no window opens).
 */
export async function tabSave(app: App): Promise<string> {
  const toasts = watchToasts(app);
  const saved = async () => /Updated Successfully|Saved Successfully/.test(await toasts());
  // where each Tab left the focus: told only when no window and no save came (1-Jan-2027, pre: FE_OS_010/018 went 16
  // Tabs with nothing, and the screen ended on an earlier Receipt tab)
  const focus: string[] = [];
  let reached = false;
  for (let i = 0; i < 16; i++) {
    const t = await topModalText(app);
    if (/Bill Adjustment/.test(t)) break;
    if (/Allow Without Bill No/.test(t)) {
      await app.click(YES, { insideModal: true, note: 'Allow Without Bill No.? Yes' });
      // the save and then the adjustment window can take >8 s on a busy server (11-Dec-2026, FE_OS_017)
      await until(app, async () => /Bill Adjustment|Select Format/.test(await topModalText(app)), 20000);
      if (!(await modalOpen(app))) break;       // saved, and no adjustment window came
      continue;
    }
    if (/Alert!/.test(t)) { await okAlerts(app); continue; }
    if (/Mode Of Payment/.test(t)) {
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
      await until(app, async () => /Bill Adjustment|Select Format/.test(await topModalText(app)), 8000);
      continue;
    }
    if (/Select Format/.test(t)) break;         // saved without the adjustment window
    if (await saved()) {                        // saved: no more Tab (it would go into the adjustment window)
      await until(app, async () => /Bill Adjustment|Select Format/.test(await topModalText(app)), 20000);
      break;
    }
    await app.press('Tab', { note: 'Tab (towards save)' });
    await until(app, async () => (await modalOpen(app)) || (await saved()), 1200);
    focus.push(await app.page.evaluate(() => {
      const e = document.activeElement as HTMLElement | null;
      if (!e || e === document.body) return 'body';
      const fc = e.getAttribute('formcontrolname'); const txt = (e.innerText || (e as HTMLInputElement).value || '').trim().slice(0, 20);
      return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${fc ? '[' + fc + ']' : ''}${txt ? ' "' + txt + '"' : ''}`;
    }).catch(() => '?'));
  }
  reached = /Bill Adjustment|Select Format/.test(await topModalText(app)) || (await saved());
  if (!reached && focus.length) {
    const tabs = await app.page.locator('.nav-tabs .nav-link, [role=tab]').allInnerTexts().catch(() => [] as string[]);
    await app.note(`Tab save: no window and no save after ${focus.length} Tabs. Focus went: ${focus.join(' > ')}. Open tabs: ${tabs.map((t) => t.trim()).filter(Boolean).join(', ') || '?'}; page ${new URL(app.page.url()).pathname}`);
  }
  if (/Bill Adjustment/.test(await topModalText(app))) {
    // the grid loads after the window: wait for its rows
    await until(app, () => adjFilled(app), 5000);
  }
  return toasts();
}

async function adjFilled(app: App): Promise<boolean> {
  return app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window [role=row][row-index] [col-id]')]
    .some((c) => c.getAttribute('col-id') !== '0' && /\S/.test((c as HTMLElement).innerText || '')));
}

export type AdjRow = { ref: string; invoice: number; balance: number; balanceText: string; adjusted: number; selected: boolean };

/** Rows of the open Bill Adjustment window. */
export async function adjRows(app: App): Promise<AdjRow[]> {
  await until(app, () => adjFilled(app), 5000);   // rows are drawn first and filled a moment later
  // columns are found by their header text: the inner column names differ between windows (Ref No / Invoice No.)
  const raw = await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return [];
    const head: Record<string, string> = {};
    m.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      const t = ((h as HTMLElement).innerText || '').trim().toLowerCase();
      const id = h.getAttribute('col-id')!;
      if (/^(ref no|invoice no)/.test(t)) head.ref = id;
      else if (t.startsWith('invoice amt')) head.invoice = id;
      else if (t.startsWith('balance amt')) head.balance = id;
      else if (t.startsWith('adjusted amt')) head.adjusted = id;
    });
    const by: Record<string, Record<string, string>> = {};
    const roots = [...m.querySelectorAll('.ag-root')];
    m.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('[class*="floating"]') || r.closest('.ag-header')) return;
      // the window has two grids (rows + a totals grid), both with row-index 0: keep them apart
      const k = roots.indexOf(r.closest('.ag-root') as Element) + ':' + r.getAttribute('row-index')!;
      by[k] = by[k] || {};
      if (r.classList.contains('ag-row-selected')) by[k].__sel = '1';
      r.querySelectorAll('[col-id]').forEach((c) => {
        const inp = c.querySelector('input:not([type=checkbox])') as HTMLInputElement | null;
        by[k][c.getAttribute('col-id')!] = ((inp ? inp.value + ' ' : '') + ((c as HTMLElement).innerText || '')).trim();
      });
    });
    return Object.values(by).map((r) => ({ ref: r[head.ref || 'cus_invoiceNo'] || '', invoice: r[head.invoice || 'totalAmount'] || '',
      balance: r[head.balance || 'balanceAmount'] || '', adjusted: r[head.adjusted || 'adjustmentAmount'] || '', sel: r.__sel || '' }));
  });
  if (!(raw as unknown[]).some((r) => ((r as Record<string, string>).ref || '').trim())) {
    const dbg = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window')].map((m) => ({
      vis: m.getClientRects().length, title: ((m as HTMLElement).innerText || '').slice(0, 30).replace(/\s+/g, ' '),
      heads: [...m.querySelectorAll('.ag-header-cell')].map((h) => h.getAttribute('col-id') + '=' + ((h as HTMLElement).innerText || '').trim()).join(','),
      rows: [...m.querySelectorAll('[role=row]')].filter((r) => /\S/.test((r as HTMLElement).innerText || '')).map((r) => String(r.parentElement?.className).slice(0, 30) + '>' + (r.getAttribute('row-index') ?? '-') + ':' + String(r.className).slice(0, 30) + ':' + [...r.querySelectorAll('[col-id]')].map((c) => c.getAttribute('col-id') + '=' + ((c as HTMLElement).innerText || '').trim()).join('|')).join(' ;; '),
    })));
    await app.note('adjRows found no rows: ' + JSON.stringify(dbg).slice(0, 1800));
  }
  return (raw as Record<string, string>[]).filter((r) => r.ref.trim()).map((r) => ({
    ref: r.ref.trim().split(/\s+/)[0], invoice: num(r.invoice), balance: num(r.balance), balanceText: r.balance.trim(),
    adjusted: num(r.adjusted), selected: r.sel === '1',
  }));
}

/** Footer of the open Bill Adjustment window. */
export async function adjFooter(app: App): Promise<{ selected: number; adjusted: number; pending: number; text: string }> {
  const t = (await topModalText(app)).replace(/\s+/g, ' ');
  const f = t.slice(t.indexOf('Selected Bills'));
  return {
    selected: num((f.match(/Selected Bills\s*:\s*(\d+)/) || [])[1]),
    adjusted: num((f.match(/Adjusted Amount\s*([\d,.]+)/) || [])[1]),
    pending: num((f.match(/Pending Amount\s*([\d,.]+)/) || [])[1]),
    text: f,
  };
}

/** Reference Type of the open Bill Adjustment window. */
export async function adjRefType(app: App, type: 'Agst Ref' | 'New Ref'): Promise<void> {
  const sel = app.page.locator(`${MODAL} #drpRefType >> visible=true`).last();
  const shown = async () => ((await sel.evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text || '').catch(() => '')) || '').trim();
  for (let t = 0; t < 3; t++) {
    if (t === 0) await app.select('#drpRefType', type, { insideModal: true, note: `Reference Type '${type}'` });
    else {
      // the choice did not stay (seen after a return was modified, FE_OS_016): choose it again on the visible list
      await sel.selectOption({ label: type }).catch(() => undefined);
      await sel.dispatchEvent('change').catch(() => undefined);
      await app.note(`Reference Type chosen again (${t + 1}): now '${await shown()}'`);
    }
    await wait(app, 1000);
    if ((await shown()) === type) break;
  }
  await until(app, () => adjFilled(app), 5000);
  await wait(app, 500);
  expect.soft(await shown(), 'Reference Type shown').toBe(type);
}

const adjRowX = (ref: string) => `//ngb-modal-window//div[@role="row"][@row-index][.//div[@col-id][normalize-space()="${ref}" or starts-with(normalize-space(),"${ref} ")]]`;

/** Tick / untick (Space) the row of `ref` in the Bill Adjustment window. */
export async function adjTick(app: App, ref: string): Promise<void> {
  const idx = await app.page.locator(`xpath=(${adjRowX(ref)})[1]`).getAttribute('row-index', { timeout: 8000 }).catch(async () => {
    await app.screenshot(`adj_no_row_${ref}`);
    throw new Error(`Bill Adjustment has no row ${ref}. Rows: ${JSON.stringify(await adjRows(app))}`);
  });
  await app.click(`xpath=(//ngb-modal-window//div[@role="row"][@row-index="${idx}"]//span[contains(@class,"checkbox")])[1]`, { insideModal: true, note: `Select / unselect ${ref}` });
  await app.sleep(1.5);
}

/** Type an amount in 'Adjusted Amt.' of the row of `ref`. Returns the toasts it caused. */
export async function adjType(app: App, ref: string, amount: number): Promise<string> {
  const toasts = watchToasts(app);
  const cell = `xpath=${adjRowX(ref)}//div[@col-id="adjustmentAmount"]`;
  if (!(await app.page.locator(`${cell}//input`).count())) {
    await app.dblclick(cell, { insideModal: true, note: `Adjusted Amt. of ${ref}` });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: `${cell}//input` });
  for (const ch of String(amount)) await app.press(ch, { target: `${cell}//input`, note: `Adjusted Amt. ${amount}` });
  await app.press('Enter', { target: `${cell}//input` });
  await app.sleep(2);
  return toasts();
}

/**
 * F10 in the Bill Adjustment window. The prompt "<n> Amount will be transfered into Advance. Want to proceed ?" is
 * answered `advance` (default Yes); its text is returned ('' when it did not come).
 */
export async function adjSave(app: App, advance: 'Yes' | 'No' = 'Yes'): Promise<string> {
  const toasts = watchToasts(app);
  // the window's own 'F10 Save' / 'F10 Update' button: the F10 key is lost while focus is in the grid (11-Dec-2026, FE_OS_006)
  await app.click(`${MODAL} button#btn-Save >> visible=true`, { insideModal: true, optional: true, note: 'Bill Adjustment: F10 Save' });
  await app.click(`${MODAL} button#btn-Update >> visible=true`, { insideModal: true, optional: true, unlessText: 'Amount will be transfer', note: 'Bill Adjustment: F10 Update' });
  // either the window closes, or a confirmation (Advance prompt) comes
  const moved = async () => (await hasYes(app)) || !/Bill Adjustment/.test(await topModalText(app));
  if (!(await until(app, moved, 4000))) {
    // still open: an edited cell keeps the save from running; leave the cell (click the title), then Save again
    await app.click(`xpath=(//ngb-modal-window)[last()]//*[normalize-space(text())="Bill Adjustment"]`, { insideModal: true, optional: true, note: 'Leave the grid cell (window title)' });
    await wait(app, 800);
    await app.screenshot('adj_before_second_save');
    await app.press('F10', { optional: true, note: 'F10 again' });
    await until(app, moved, 3000);
    if (!(await moved())) await app.click(`${MODAL} button#btn-Save >> visible=true`, { insideModal: true, optional: true, note: 'Bill Adjustment: Save again' });
    await until(app, moved, 4000);
  }
  if (await hasYes(app)) {
    const t = (await topModalText(app)).replace(/\s+/g, ' ');
    const m = t.match(/[\d,.]+\s*Amount will be transfer+ed into Advance[^?]*\?/i);
    await app.click(advance === 'Yes' ? YES : NO, { insideModal: true, note: `${(m ? m[0] : t).slice(0, 100)} -> ${advance}` });
    await until(app, async () => !(await hasYes(app)), 4000);
    if (!(await until(app, async () => !/Bill Adjustment/.test(await topModalText(app)), 4000))) {
      // after Yes the window shows the advance row (Reference Type 'Advance'): F10 closes it (as TC_ACC_079)
      await app.screenshot('adj_advance_window');
      await app.click(`xpath=(//ngb-modal-window)[last()]//*[normalize-space(text())="Bill Adjustment"]`, { insideModal: true, optional: true, note: 'Leave the grid cell (window title)' });
      await wait(app, 800);
      await app.press('F10', { optional: true, note: 'F10: close the advance window' });
      await until(app, async () => !/Bill Adjustment/.test(await topModalText(app)), 4000);
      if (/Bill Adjustment/.test(await topModalText(app))) await app.click(`${MODAL} button#btn-Save >> visible=true`, { insideModal: true, optional: true, note: 'Advance window: Save' });
      await until(app, async () => !/Bill Adjustment/.test(await topModalText(app)), 4000);
    }
    return m ? m[0] : t.slice(0, 200);
  }
  await app.screenshot('adj_after_save');
  const html = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, [role=dialog], .swal2-popup')].filter((e) => (e as HTMLElement).getClientRects().length)
    .map((e) => e.tagName + '.' + String((e as HTMLElement).className).slice(0, 40) + ': ' + ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').slice(0, 160) + ' BTN[' + [...e.querySelectorAll('button')].filter((b) => (b as HTMLElement).getClientRects().length).map((b) => ((b as HTMLElement).innerText || '').trim() + '#' + b.id).join(',') + ']').join(' || '));
  await app.note(`F10 in Bill Adjustment: no confirmation came; toasts: ${await toasts() || '(none)'}; windows: ${html}`);
  return '';
}

// ------------------------------------------------------------------------------------------------ receipt

async function typeDigits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await wait(app, 300); }
}

/** Accounting Transactions > Receipt (Alt+R) > Create: Cr party, amount, Enter -> the Bill Adjustment window is open. */
export async function receiptTo(app: App, party: string, amount: number): Promise<void> {
  await home(app);
  await app.press('Alt+r', { note: 'New Receipt (Alt+R)' });
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  await app.press('Enter', { note: 'Receipt Mode: Cash Account' });
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`, { insideModal: true, note: `Party ${party}` });
  await app.press('Enter');
  await app.sleep(3);
  await typeDigits(app, '#txt-drAmount-0', amount);
  await app.press('Enter', { target: '#txt-drAmount-0', note: `Amount ${amount}` });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0', note: 'Short amount 0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
}

/** Save (F10) the receipt after its Bill Adjustment window closed. */
export async function saveReceipt(app: App): Promise<void> {
  await app.press('F10', { note: 'Save the receipt (F10)' });
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.sleep(2);
  await home(app);
}

/** Receipt of `amount` adjusted 'Agst Ref' against the bills `refs` (Space on each); saved. Returns the advance prompt text. */
export async function receipt(app: App, party: string, amount: number, refs: string[]): Promise<string> {
  await receiptTo(app, party, amount);
  for (const r of refs) await adjTick(app, r);
  const prompt = await adjSave(app);
  await saveReceipt(app);
  return prompt;
}

/** Leave an unsaved voucher / bill (the "read the rows; Esc without saving" steps). */
export async function leave(app: App): Promise<void> {
  await home(app);
}

/** Accounting Transactions > Receipt list -> the party's receipt opened (Enter) -> F3 Modify. */
export async function openReceipt(app: App, party: string): Promise<void> {
  await home(app);
  await app.openScreen('receipt');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  await app.click(`xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]])[1]//div[@col-id="tmp_ledgername"]`, { note: `Receipt of ${party}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
}

const vRow = (name: string, exact = true) => `//div[@role="row"][.//div[@col-id="ledgerLinkID" and ${exact ? `normalize-space()="${name}"` : `contains(normalize-space(),"${name}")`}]]`;

/** In the opened receipt: F3 Modify -> party line Credit = amount, Enter -> the Bill Adjustment window is open. */
export async function receiptAmount(app: App, party: string, amount: number): Promise<void> {
  await app.click('role=button:F3 Modify', { note: 'F3 Modify' });
  await app.sleep(2);
  const cr = `xpath=${vRow(party)}//div[@col-id="crAmount"]`;
  await app.click(cr, { note: 'Party line: Credit amount' });
  await app.sleep(1);
  await typeDigits(app, `${cr}//input`, amount);
  await app.press('Enter', { target: `${cr}//input`, note: `Credit ${amount}` });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
}

/** After the adjustment: Cash line Debit = amount, then F10 updates the receipt. */
export async function receiptCashAndSave(app: App, amount: number): Promise<void> {
  const dr = `xpath=${vRow('Cash', false)}//div[@col-id="drAmount"]`;
  await app.click(dr, { note: 'Cash line: Debit amount' });
  await app.sleep(1);
  await typeDigits(app, `${dr}//input`, amount);
  await app.press('Enter', { target: `${dr}//input`, note: `Debit ${amount}` });
  await app.sleep(1);
  await app.press('F10', { note: 'Update the receipt (F10)' });
  await app.waitText('Successfully');
  await app.sleep(2);
  await home(app);
}

/** Receipt list -> open the party's receipt -> Del -> Yes. */
export async function deleteReceipt(app: App, party: string): Promise<void> {
  await openReceipt(app, party);
  await app.press('Delete', { note: 'Del Delete' });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
  await app.waitText('deleted successfully');
  await app.sleep(3);
  await home(app);
}

// ------------------------------------------------------------------------------------------------ sale return

/**
 * Sale > Return (Credit Note) > Create: party, QA_Item_Exempt for `amount`, Save (F10). 'Returns of Bills' is closed
 * (manual return) and 'Allow Without Bill No.?' answered Yes. No Bill Adjustment window opens here (reviewer's
 * remark): the return is saved unadjusted. Returns the Cr. Note No.
 */
export async function saleReturn(app: App, party: string, amount: number): Promise<string> {
  await home(app);
  await app.openScreen('sale_return', { note: 'Sale > Return > + (new Credit Note)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await pickParty(app, party);
  await app.waitText('Returns of Bills');
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, note: 'Close Bill Details: manual return' });
  await app.sleep(3);
  await itemLine(app, amount);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'crNo', { note: 'Cr. Note No.' });
  await f10(app);
  if (/Allow Without Bill No/.test(await topModalText(app))) {
    await app.click('#btnYes', { insideModal: true, note: 'Allow Without Bill No.? Yes' });
  }
  // Live 14-Dec-2026 (FE_OS_024, 026): with 'Mode of Payment required in Sale = Yes' the return asks Mode Of Payment
  // too: SAVE with nothing paid (the credit stays on the party)
  if (await until(app, async () => /Mode Of Payment/.test(await topModalText(app)), 3000)) {
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment on the return: SAVE, nothing paid' });
  }
  await app.waitText('Sale Return Credit Note Saved Successfully');
  await app.sleep(2);
  if (await seen(app, 'Bill Adjustment')) throw new Error('Bill Adjustment opened while creating the sale return: the reviewer says it does not (11-Dec-2026)');
  await home(app);
  return no;
}

/** Sale > Return list ('Sale Return Credit Note List'). */
export async function saleReturnList(app: App): Promise<void> {
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]', { note: 'Side menu: fold (Purchase)' });
  await app.sleep(1);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]', { note: 'Side menu: Sale' });
  await app.sleep(1);
  await app.click('xpath=//a[@title="Return" and starts-with(@id,"menu-") and not(contains(@class,"addLInks"))]', { note: 'Sale > Return' });
  await app.waitText('Cr. Note No.');
  await app.sleep(3);
}

/** Credit Note list -> Edit (pencil) of the return. Returns the alert text shown on opening, if any. */
export async function openReturn(app: App, no: string): Promise<string> {
  await saleReturnList(app);
  await app.click(`xpath=${listRow(no)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit Cr. Note ${no}` });
  await app.sleep(6);
  const alert = await okAlerts(app);
  await app.assertValue('[formcontrolname="entryNo"]', no, { note: `Cr. Note ${no} is open` });
  return alert;
}

/**
 * Reviewer's flow for adjusting a return: after the return is saved, open it and save it with the Tab key ->
 * Bill Adjustment -> 'Agst Ref' -> tick the bill(s) -> F10. Returns the footer read before F10.
 */
export async function adjustReturn(app: App, crNo: string, bills: string[]): Promise<{ selected: number; adjusted: number; pending: number; text: string }> {
  await openReturn(app, crNo);
  const said = await tabSave(app);
  if (!(await seen(app, 'Bill Adjustment'))) throw new Error(`Bill Adjustment did not open after saving Cr. Note ${crNo} with Tab. App said: ${said || '(nothing)'}`);
  await adjRefType(app, 'Agst Ref');
  for (const b of bills) await adjTick(app, b);
  const foot = await adjFooter(app);
  await adjSave(app);
  await app.sleep(2);
  await home(app);
  return foot;
}

/** Credit Note list -> three dots -> Delete -> Yes. Returns the app's answer (toasts). */
export async function deleteReturn(app: App, no: string): Promise<string> {
  await saleReturnList(app);
  return deleteRow(app, no, 'Do you want to delete this Cr Note No.');
}

// ------------------------------------------------------------------------------------------------ outstanding report

export type OsRow = { BillNo: string; BillDate: string; DueDate: string; BillAmt: number; Adjustment: number; Outstanding: number };
export type OsReport = { listed: boolean; balance: string; rows: OsRow[]; total?: OsRow };

/**
 * Outstanding Receivable Ledger Wise (Alt+O) -> the party -> Enter -> bill-wise view. `listed` is false when the
 * party is not in the list (no outstanding). `balance` is the party's '₹ Balance' in the list (e.g. '1,000.00 Dr').
 */
export async function outstanding(app: App, party: string, shot?: string, opts: { showAll?: boolean } = {}): Promise<OsReport> {
  await home(app);
  await app.press('Alt+o', { note: 'Outstanding Receivable Ledger Wise (Alt+O)' });
  await app.waitText('Outstanding Receivable Report');
  await app.sleep(4);
  const cell = `xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="${party}"]`;
  // Live 18-Dec-2026 (FE_OS_049): the party list of QA GST Billing General has grown; it was still loading (spinner on
  // the screen) while the search was typed, so the search did not filter. Wait for the list to finish loading first.
  const loaded = async () => { for (let w = 0; w < 90000 && (await spinnerVisible(app.page)); w += 500) await app.page.waitForTimeout(500); };
  await loaded();
  for (let t = 0; t < 4 && !(await app.page.locator(cell).count()); t++) {
    // the search box is sometimes not ready yet (typing timed out once, FE_OS_016): try again
    if (t) await app.fill('input#SearchBox >> visible=true', '', { optional: true, note: 'Clear the search' });
    await app.fill('input#SearchBox >> visible=true', party, { optional: true, note: `Search ${party}` });
    await app.sleep(2.5);
    await loaded();
  }
  if (opts.showAll && !(await app.page.locator(cell).count())) {
    // a party whose bills and advances net to 0 is left out of the list; 'F7 Show All Ledger' shows it
    // the F7 key alone did not switch the list (11-Dec-2026): click the 'F7 Show All Ledger' button
    await app.click('xpath=//button[contains(normalize-space(.),"Show All Ledger")]', { note: 'F7 Show All Ledger' });
    await app.sleep(4);
    // Live 21-Dec-2026 (FE_OS_009 runs 1-2, login 2): the toast says 'Display All Party - On' but the list still shows
    // only the parties with a balance; opening the report again resets the switch to Off (it is not kept).
    // the list did not reload by itself after 'Display All Party - On' (11-Dec-2026): press the report's refresh, if it has one
    await app.click('xpath=//*[(@title="Refresh" or @ngbtooltip="Refresh" or @mattooltip="Refresh") and not(ancestor::ngb-modal-window)]', { optional: true, timeoutMs: 3000, note: 'Refresh the list' });
    await app.sleep(4);
    await app.screenshot('os_after_f7');
    // the old search text stays in the box: clear it so the search runs again on the full list
    await app.fill('input#SearchBox >> visible=true', '', { optional: true, note: 'Clear the search' });
    await app.sleep(3);
    await app.fill('input#SearchBox >> visible=true', party, { optional: true, note: `Search ${party}` });
    await app.sleep(2.5);
    await app.screenshot('os_after_f7_search');
  }
  if (!(await app.page.locator(cell).count())) {
    await app.note(`${party} is not in the Outstanding Receivable list`);
    if (shot) await app.screenshot(shot);
    return { listed: false, balance: '', rows: [] };
  }
  // the '₹ Balance' cell of the party's line (the 'Balance' column on the same row-index, else at the same height).
  // Live 23-Dec-2026 (books1, a new QA GST Billing General): the balances are filled a moment after the names, and it
  // was read empty - it is read again for up to 15 s
  const readBalance = () => app.page.evaluate((p) => {
    const norm = (t: string) => (t || '').replace(/\s+/g, ' ').trim();
    const head = Array.from(document.querySelectorAll('.ag-header-cell[col-id]')).find((h) => /^\W*balance$/i.test(norm((h as HTMLElement).innerText)));
    const col = head?.getAttribute('col-id') || '0';
    const name = Array.from(document.querySelectorAll('[role=row] [col-id="LedgerName"]')).find((c) => norm((c as HTMLElement).innerText) === p) as HTMLElement | undefined;
    if (!name) return '';
    const row = name.closest('[role=row]') as HTMLElement | null;
    const idx = row?.getAttribute('row-index');
    const cells = Array.from(document.querySelectorAll(`[role=row]${idx !== null && idx !== undefined ? `[row-index="${idx}"]` : ''} [col-id="${col}"]`)) as HTMLElement[];
    const top = name.getBoundingClientRect().top;
    const hit = cells.find((c) => Math.abs(c.getBoundingClientRect().top - top) < 6 && norm(c.innerText)) || (idx != null ? cells.find((c) => norm(c.innerText)) : undefined);
    return hit ? norm(hit.innerText) : '';
  }, party).catch(() => '');
  let balance = await readBalance();
  for (let w = 0; !balance && w < 15000; w += 500) {
    await app.page.waitForTimeout(500);
    balance = await readBalance();
  }
  if (!balance) {
    // the party made a moment ago is listed without its balance until the list is loaded again (live 23-Dec-2026,
    // books1; read again later it showed '1,000.00 Dr'): the report's Refresh, the search again, and read once more
    await app.click('xpath=//*[(@title="Refresh" or @ngbtooltip="Refresh" or @mattooltip="Refresh" or contains(@class,"refresh")) and not(ancestor::ngb-modal-window)]',
      { optional: true, timeoutMs: 3000, note: 'Refresh the list (the balance was not shown yet)' });
    await app.sleep(3);
    await loaded();
    await app.fill('input#SearchBox >> visible=true', party, { optional: true, note: `Search ${party}` });
    await app.sleep(2.5);
    await loaded();
    for (let w = 0; !balance && w < 15000; w += 500) {
      balance = await readBalance();
      if (!balance) await app.page.waitForTimeout(500);
    }
  }
  await app.click(cell, { note: `Party ${party}` });
  await app.sleep(1);
  // Live 14-Dec-2026 (FE_OS_027): a plain Enter opened another ledger ('General Ledger- Outstanding') because the grid's
  // keyboard focus was on another row: Enter is sent to the party's own cell, and the title is checked.
  await app.press('Enter', { target: cell, note: 'Bill-wise view' });
  await app.waitText('Due Date');
  await app.sleep(3);
  await app.waitText(`${party}- Outstanding`, { note: `the bill-wise view is ${party}'s` });
  const raw = await app.page.evaluate(async () => {
    const v = document.querySelector('.ag-body-viewport') as HTMLElement | null;
    const seenRows: Record<string, Record<string, string>> = {};
    const grab = () => document.querySelectorAll('[role=row]').forEach((r) => {
      if (r.closest('.ag-header') || !((r as HTMLElement).innerText || '').trim()) return;
      const k = String(Math.round(r.getBoundingClientRect().top));   // bill row and Grand Total row share row-index 0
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
  const all = (raw as Record<string, string>[]).map((r) => ({
    station: r.Station || '', BillNo: (r.BillNo || '').trim().split(/\s+/)[0], /* '0000029 [0000002]' after an adjustment */ BillDate: r.BillDate || '', DueDate: r.DueDate || '',
    BillAmt: num(r.BillAmt), Adjustment: num(r.Adjustment), Outstanding: num(r.Outstanding),
  }));
  const total = all.find((r) => /Grand\s*Total/i.test(r.station));
  const rows = all.filter((r) => !/Grand\s*Total/i.test(r.station) && (r.BillNo || r.BillAmt || r.Outstanding));
  await app.note(`Outstanding of ${party}: ${JSON.stringify(rows)} total ${JSON.stringify(total)} balance ${balance}`);
  if (shot) await app.screenshot(shot);
  return { listed: true, balance, rows, total };
}

/** dd-mm-yyyy of today (the report's date format). */
export function todayDash(): string {
  const d = new Date();
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}
