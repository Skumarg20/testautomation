// TC_CMAS_024: Sale bill above the party credit limit is flagged   (P1)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run; it used QA Grocery, a 500 limit and changed a sale-bill screen setting).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY), where the sale bill
// steps are live-verified (lib/outstandingSteps.ts).
// Test data the script makes itself: a NEW debtor QA_Credit_Party_CMAS_024_<time> (the sheet's QA_Credit_Party, balance 0),
// made from 'Select Party' of an unsaved sale bill (outstandingMoreSteps.newParty, live-verified by FE_OS_010), with
// Credit Limit 5000 (precondition, from TC_CMAS_023).
// Data note (as TC_ACC_072, live 11-Dec-2026): the sheet's QA_Item_GST12 is replaced by the 0% item QA_Item_Exempt at its
// sale rate 50, so the bill total is exact: 120 x 50 = 6,000 (excess over the limit 6,000 - 5,000 = 1,000); the
// "within 5000" bill of step 8 is 80 x 50 = 4,000.
// Data note: the Only Indicate bill (step 7) is deleted before step 8, so the party's balance is 0 again for the Follow
// Strictly bill, as the precondition says (the KB: available = limit - balance, CALC-PO-07).
// Screens NOT seen live: Others > Credit Limit > '+ Add Details' (careportal 307274 / 309022) and the 'Credit Limit Alert'
// popup (KB PrimaryandCreditlimitTemplate: header 'Credit Limit Alert', 'Balance of Rs.<total>').
// QUESTION: the KB names the popup text 'Balance of Rs.<total>'; the sheet expects the excess (about 1000) to be shown -
// the spec asserts the sheet (1,000 in the popup).
// Destructive: saves two sale bills (both deleted) and creates one ledger (deleted at the end).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as oms from '../../lib/outstandingMoreSteps';

// ------------------------------------------------------------------------------------------------ local steps: ledger

const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

/** Dashboard, then Master > Accounts Master > Ledger (Alt+L): the 'Ledger Master' list. */
async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
}

/** Type the name in the list's search box (the matching rows move to the top: e2e_specs/masters.md). */
async function search(app: App, name: string): Promise<void> {
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
}

/** Ledger list -> search -> click the row -> its Edit/F3 icon: 'Modify Party' is open (as testData.openLedgerEdit, live 15-Dec-2026). */
async function openModify(app: App, name: string): Promise<void> {
  await ledgerList(app);
  await search(app, name);
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Select the row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', name, { note: `Modify Party is ${name}` });
}

/** F10 on the open ledger form; returns the toasts seen (waits up to 8 s for the first one). */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save / Update' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** Text of the selected option of a <select>. */
async function selectedText(app: App, sel: string): Promise<string> {
  return ((await app.page.locator(sel).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return s.options[s.selectedIndex]?.text || '';
  }).catch(() => '')) || '').trim();
}

/** Clean-up: delete the ledger when it is listed (row Delete icon -> Confirmation Yes). */
async function deleteLedger(app: App, name: string): Promise<void> {
  await ledgerList(app);
  await search(app, name);
  if (!(await app.page.locator(`xpath=${ROW(name)}`).count())) return;
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete');
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

// ------------------------------------------------------------------------------------------------ local steps: ledger Others tab
// NOT seen live: the Others tab and its '+ Add Details' sub-windows (careportal 307274 / 309022 / 308689 / 307116 /
// 296960 name them; backend/knowledge/accounts.yaml lists the sub-window buttons btnOthers, btnLimit, btnRates, btnDiscounts).
// Fields of a sub-window are found by the label text in front of them.

const WIN = '(//ngb-modal-window)[last()]';
/** The first <tag> after the label text `label` in the open sub-window. */
const winField = (label: string, tag = 'input') =>
  `xpath=(${WIN}//*[starts-with(normalize-space(text()),"${label}")]/following::${tag}[1])[1]`;

/** Click the Others tab of the open ledger form. */
async function othersTab(app: App): Promise<void> {
  await app.click('xpath=(//*[@id="btnOthers"] | //a[normalize-space()="Others"] | //button[normalize-space()="Others"])[1]', { note: 'Others tab' });
  await app.sleep(1.5);
}

/** '+ Add Details' of the row `label` in the Others tab: its sub-window opens. */
async function addDetails(app: App, label: string): Promise<void> {
  await app.click(`xpath=(//*[starts-with(normalize-space(text()),"${label}")]/following::*[self::button or self::a][contains(normalize-space(),"Add Details")])[1]`,
    { note: `${label}: + Add Details` });
  await app.sleep(2);
}

/** Update / Save of the open sub-window (careportal: "Update (F10) in the window"). */
async function winUpdate(app: App): Promise<void> {
  await app.click(`xpath=(${WIN}//button[contains(normalize-space(),"Update") or contains(normalize-space(),"Save")])[1]`, { insideModal: true, note: 'Sub-window: Update' });
  await app.sleep(2);
}

/** Type a value in a sub-window field (Ctrl+A first). */
async function winFill(app: App, label: string, value: string | number): Promise<void> {
  const f = winField(label);
  await app.click(f, { insideModal: true, note: label });
  await app.press('Control+a', { target: f });
  await app.fill(f, value, { insideModal: true, note: `${label} = ${value}` });
}

/** Value of a sub-window input. */
async function winValue(app: App, label: string): Promise<string> {
  return ((await app.page.locator(winField(label)).first().inputValue().catch(() => '')) || '').trim();
}

const LIMIT = 5000;
const OVER = 6000;      // 120 x 50
const WITHIN = 4000;    // 80 x 50
const EXCESS = OVER - LIMIT;
const POPUP_BTN = 'xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Continue")]';

test('Sale bill above the party credit limit is flagged → party with Credit Limit 5000 → Only Indicate: bill of 6,000 shows the credit-limit warning (excess 1,000) and still saves → Follow Strictly: the same bill is refused until it is within 5,000',
  { tag: ['@TC_CMAS_024', '@p1', '@masters', '@ledger', '@credit-limit'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_024', createsData: true });
  const party = os.freshName('QA_Credit_Party_CMAS_024');
  const bills: string[] = [];

  try {
    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(os.COMPANY);
      await oms.newParty(app, party);   // precondition: QA_Credit_Party, balance 0
      await ledgerList(app);
    });

    await test.step('2. Type QA_Credit_Party in the search box and select the row', async () => {
      await search(app, party);
      await app.click(`xpath=${ROW(party)}//div[@col-id="LedgerName"]`, { note: `Select the row ${party}` });
    });

    await test.step('3. Press F3 (or click the Edit icon); the Modify Ledger window opens', async () => {
      await app.click(`xpath=${ROW(party)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit icon (F3)' });
      await app.waitText('Modify Party');
      await app.sleep(2);
      await app.assertValue('#txtlegername', party);
    });

    await test.step('4. Others > Credit Limit > + Add Details: Credit Limit Action = Only Indicate; Update twice', async () => {
      await setCreditLimit(app, 'Only Indicate');
    });

    await test.step('5. Open Sale > Bill; Party = QA_Credit_Party', async () => {
      await os.newSaleBill(app);
      await os.pickParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
    });

    await test.step('6. Add QA_Item_GST12 with qty / rate so the bill total is about 6000', async () => {
      await os.itemLine(app, OVER);   // QA_Item_Exempt 120 x 50; checks the Invoice Value 6,000.00 (see the data note)
      bills.push(await app.readValue('[formcontrolname="entryNo"]', 'bill1', { note: 'Bill No.' }));
    });

    await test.step('7. Press F10 / End to save; read the popup', async () => {
      const popup = await f10Bill(app);
      halt(app);
      await app.screenshot('TC_CMAS_024_only_indicate');
      expect(popup, 'Only Indicate: a credit-limit warning popup appears').toMatch(/credit\s*limit/i);
      expect(popup, `the popup shows the excess (about ${EXCESS})`).toMatch(amountRe(EXCESS));
      // ... and the bill can still be saved
      const toasts = os.watchToasts(app);
      await app.click(POPUP_BTN, { insideModal: true, note: 'Credit limit warning: go on (Yes / OK)' });
      await app.sleep(2);
      if (/Mode Of Payment/i.test(await oms.windowsText(app))) {
        await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE with nothing received (credit bill)' });
      }
      await app.waitText('Sale Bill Saved Successfully');
      halt(app);
      expect(await toasts(), 'Only Indicate: the bill can still be saved').toMatch(/Sale Bill Saved Successfully/i);
      await os.home(app);
      // balance back to 0 for step 8 (see the data note)
      const said = await os.deleteBill(app, bills[0]);
      expect(said, 'the Only Indicate bill is deleted again (party balance 0 for step 8)').not.toMatch(/Can't Delete|Adjustment Available/i);
      bills.shift();
    });

    await test.step('8. Set Credit Limit Action = Follow Strictly and repeat the bill', async () => {
      await openModify(app, party);
      await setCreditLimit(app, 'Follow Strictly');
      await os.newSaleBill(app);
      await os.pickParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
      await os.itemLine(app, OVER);
      const no = await app.readValue('[formcontrolname="entryNo"]', 'bill2', { note: 'Bill No.' });
      const toasts = os.watchToasts(app);
      const popup = await f10Bill(app);
      halt(app);
      await app.screenshot('TC_CMAS_024_follow_strictly');
      expect(popup, 'Follow Strictly: the warning appears').toMatch(/credit\s*limit/i);
      await app.click(POPUP_BTN, { insideModal: true, note: 'Credit limit warning: OK' });
      await app.sleep(4);
      halt(app);
      expect(await toasts(), 'Follow Strictly: the bill of 6,000 is not saved').not.toMatch(/Saved Successfully/i);
      await app.assertValue('[formcontrolname="entryNo"]', no, { note: 'the unsaved bill is still open' });
      // ... until the total is within 5000
      await os.setQty(app, WITHIN);   // 80 x 50 = 4,000.00 (checks the Invoice Value)
      await os.saveBill(app);         // F10, Mode Of Payment SAVE, waits for 'Sale Bill Saved Successfully'
      bills.push(no);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      for (const b of bills) await os.deleteBill(app, b);
      await deleteLedger(app, party);
      await os.home(app);
    });
  }
});

/** In the open Modify Party: Others > Credit Limit > + Add Details: limit 5000, `action`; Update in the window and on the ledger. */
async function setCreditLimit(app: App, action: string): Promise<void> {
  await othersTab(app);
  await addDetails(app, 'Credit Limit');
  await app.waitText('Credit Limit Action');
  await winFill(app, 'Credit Limit', LIMIT);
  await app.select(winField('Credit Limit Action', 'select'), action, { insideModal: true, note: `Credit Limit Action ${action}` });
  await winUpdate(app);
  const said = await f10(app);
  halt(app);
  expect(said, `ledger updated with Credit Limit ${LIMIT}, ${action}`).toMatch(/Record (Updated|Uploaded) Suc+es+ful+y/i);
  await os.home(app);
}

/** F10 on the open bill (at most 3 presses) until a window opens; returns the text of the open windows. */
async function f10Bill(app: App): Promise<string> {
  const open = async () => (await app.page.locator('ngb-modal-window:visible').count()) > 0;
  for (let i = 0; i < 3 && !(await open()); i++) {
    await app.press('F10', { note: 'F10 Save' });
    for (let t = 0; t < 12 && !(await open()); t++) await app.page.waitForTimeout(250);
  }
  const text = (await oms.windowsText(app)).replace(/\s+/g, ' ');
  await app.note(`Window after F10: ${text.slice(0, 300)}`);
  return text;
}

/** 1000 written as 1000 / 1,000 / 1000.00 (not inside a bigger number). */
function amountRe(n: number): RegExp {
  return new RegExp(`(^|[^\\d,.])(${n}|${n.toLocaleString('en-IN')})(\\.\\d+)?(?![\\d,])`);
}
