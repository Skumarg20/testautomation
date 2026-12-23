// TC_CMAS_027: Party wise Billing Rate set to M.R.P is picked in that party's sale bill   (P1)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY), where the sale bill
// steps are live-verified (lib/outstandingSteps.ts).
// Test data the script makes itself: two NEW debtors, QA_Rate_Party_CMAS_027_<time> (the sheet's QA_Rate_Party) and
// QA_Party_Debtor_CMAS_027_<time> (the sheet's QA_Party_Debtor), both from 'Select Party' of a sale bill (os.createParty,
// live-verified); both deleted at the end. No bill is saved.
// Data note: the sheet's item "QA_Item_GST12 whose MRP differs from its sale rate (e.g. MRP 120, Rate A 100)" is an
// example; the item used is QA_Item_Exempt of this company, seen live 11-Dec-2026 (FE_OS_001): sale rate 50 (os.RATE) and
// M.R.P. 60 ("As Per M.R.P Allowed Upto :60"). So the expected rates are 60 (M.R.P) and 50 (normal rate).
// Screens NOT seen live: Others > Billing Rate > 'Add Details' window with 'Sales Rate' (careportal 308689).
// Destructive: creates two ledgers (deleted at the end); both bills are discarded.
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

// ------------------------------------------------------------------------------------------------ local steps: sale bill
// The bill steps are os.itemLine / os.setQty (live-verified, FE_OS_*) without their Invoice Value check, because the
// party setting of this case changes the rate / discount of the line.

/** Line 1 of the open bill: `item` taken from 'Select Item'. */
async function pickItem(app: App, item: string): Promise<void> {
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
}

/** Quantity of line 1, Enter: the cursor is on the Rate cell (#txt-salePurchaseRate-0). */
async function qty(app: App, n: number): Promise<void> {
  if (!(await app.page.locator('#txt-quantity-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', n, { note: `Qty ${n}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
}

const ITEM = os.ITEM;    // QA_Item_Exempt
const MRP = 60;          // its M.R.P. (live 11-Dec-2026)
const RATE = os.RATE;    // its sale rate 50 (live 11-Dec-2026)

test("Party wise Billing Rate set to M.R.P is picked in that party's sale bill → F3 → Others → Billing Rate Add Details → Sales Rate M.R.P → Update twice → that party's bill: Rate = M.R.P (60) → another party's bill: normal rate (50)",
  { tag: ['@TC_CMAS_027', '@p1', '@masters', '@ledger', '@rate'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_027', createsData: true });
  const party = os.freshName('QA_Rate_Party_CMAS_027');
  const other = os.freshName('QA_Party_Debtor_CMAS_027');
  const made: string[] = [];

  try {
    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(os.COMPANY);
      made.push(party);
      await oms.newParty(app, party);   // precondition: party QA_Rate_Party
      await ledgerList(app);
    });

    await test.step('2. Type QA_Rate_Party in the search box and select the row', async () => {
      await search(app, party);
      await app.click(`xpath=${ROW(party)}//div[@col-id="LedgerName"]`, { note: `Select the row ${party}` });
    });

    await test.step('3. Press F3 (or click the Edit icon); the Modify Ledger window opens', async () => {
      await app.click(`xpath=${ROW(party)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit icon (F3)' });
      await app.waitText('Modify Party');
      await app.sleep(2);
      await app.assertValue('#txtlegername', party);
    });

    await test.step("4. Click Others; in Billing Rate click 'Add Details'", async () => {
      await othersTab(app);
      await addDetails(app, 'Billing Rate');
    });

    await test.step('5. Sales Rate: M.R.P', async () => {
      await app.select(winField('Sales Rate', 'select'), 'M.R.P', { insideModal: true, note: 'Sales Rate M.R.P' });
      halt(app);
      expect(await selectedText(app, winField('Sales Rate', 'select'))).toBe('M.R.P');
    });

    await test.step('6. Click Update; click Update again', async () => {
      await winUpdate(app);
      const said = await f10(app);
      halt(app);
      expect(said, 'the ledger is updated').toMatch(/Record (Updated|Uploaded) Suc+es+ful+y/i);
      await os.home(app);
    });

    await test.step('7. Open Sale > Bill; Party = QA_Rate_Party; add QA_Item_GST12; read Rate', async () => {
      await os.newSaleBill(app);
      await os.pickParty(app, party);
      await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
      await pickItem(app, ITEM);
      await qty(app, 1);
      const rate = await app.readValue('#txt-salePurchaseRate-0', 'rate_party', { note: 'Rate of line 1' });
      halt(app);
      await app.screenshot('TC_CMAS_027_mrp');
      expect(os.num(rate), `QA_Rate_Party bill: Rate defaults to MRP (${MRP})`).toBe(MRP);
      await os.home(app);   // discard the bill
    });

    await test.step("8. Start another bill for QA_Party_Debtor with the same item; read Rate; discard both", async () => {
      await os.newSaleBill(app);
      made.push(other);
      await os.createParty(app, other);   // the other debtor of this case, made now
      await app.assertValue('[formcontrolname="ledgerName"]', other, { note: `Party is ${other}` });
      await pickItem(app, ITEM);
      await qty(app, 1);
      const rate = await app.readValue('#txt-salePurchaseRate-0', 'rate_other', { note: 'Rate of line 1' });
      halt(app);
      await app.screenshot('TC_CMAS_027');
      expect(os.num(rate), `QA_Party_Debtor bill: normal rate (${RATE}) - the setting applies to that party only`).toBe(RATE);
      await os.home(app);   // discard the bill
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      for (const p of made) await deleteLedger(app, p);
      await os.home(app);
    });
  }
});
