// TC_CMAS_028: Party wise Brk/Exp rate is used in the Brk/Exp entry   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: QA Chemist (sheet). Setting: Control Room 'Brk/Exp Entry' (select#ddl4522) = Yes; the fixture puts it back.
// Test data the script makes itself:
//   - a NEW party QA_Brk_Party_CMAS_028_<time> (the sheet's QA_Brk_Party), made as a supplier from the 'Select Party'
//     window of a Brk/Exp Issue that is then left unsaved (outstandingMoreSteps.createSupplier, live-verified 14-Dec-2026);
//     deleted at the end;
//   - the batch item QA_BATCH_ITEM with stock (testData.ensureBatchItem, which buys batch QA_B_STK with M.R.P. 80 and
//     sale rate 70 when it is missing), i.e. "an item whose MRP differs from its sale rate".
// Brk/Exp entry screen: Purchase > Brk/Exp Issue (openScreen 'purchase_brk_exp', live-verified by TC_CHEM_052 in QA
// Chemist, 11-Dec-2026: Entry Date, Select Party, Bill Details Manual / OK, Select Item, batch window 'Closing Qty.').
// QUESTION: the sheet marks the menu path of "the Brk/Exp entry screen" UNVERIFIED; Purchase > Brk/Exp Issue is used.
// Expected: the Rate of the line equals the M.R.P. of the line (both read from the line, by their column headers).
// Screens NOT seen live: Others > Brk/Exp Rate > 'Add Details' window with 'Sale Rate' (careportal 296960).
// Destructive: creates one ledger (deleted at the end); the Brk/Exp entry is not saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as oms from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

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

const COMPANY = 'QA Chemist';
const ITEM = 'QA_BATCH_ITEM';

test('Party wise Brk/Exp rate is used in the Brk/Exp entry → QA Chemist, Brk/Exp Entry = Yes → F3 → Others → Brk/Exp Rate Add Details → Sale Rate M.R.P → Update twice → Brk/Exp entry for the party → Rate = item M.R.P',
  { tag: ['@TC_CMAS_028', '@p2', '@masters', '@ledger', '@brk-exp'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_028', createsData: true });
  const party = os.freshName('QA_Brk_Party_CMAS_028');

  try {
    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Brk/Exp Entry = Yes');
      await td.ensureBatchItem(app);
      // precondition: party QA_Brk_Party (made from the Select Party window of an unsaved Brk/Exp Issue)
      await openBrkExp(app);
      await oms.createSupplier(app, party);
      await pur.leaveBill(app);
      await ledgerList(app);
    });

    await test.step('2. Type QA_Brk_Party in the search box and select the row', async () => {
      await search(app, party);
      await app.click(`xpath=${ROW(party)}//div[@col-id="LedgerName"]`, { note: `Select the row ${party}` });
    });

    await test.step('3. Press F3 (or click the Edit icon); the Modify Ledger window opens', async () => {
      await app.click(`xpath=${ROW(party)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit icon (F3)' });
      await app.waitText('Modify Party');
      await app.sleep(2);
      await app.assertValue('#txtlegername', party);
    });

    await test.step('4. Click Others; Add Details for Brk/Exp Rate', async () => {
      await othersTab(app);
      await addDetails(app, 'Brk/Exp');
    });

    await test.step('5. Sale Rate: M.R.P', async () => {
      await app.select(winField('Sale Rate', 'select'), 'M.R.P', { insideModal: true, note: 'Sale Rate M.R.P' });
      halt(app);
      expect(await selectedText(app, winField('Sale Rate', 'select'))).toBe('M.R.P');
    });

    await test.step('6. Click Update; click Update again', async () => {
      await winUpdate(app);
      const said = await f10(app);
      halt(app);
      expect(said, 'the ledger is updated').toMatch(/Record (Updated|Uploaded) Suc+es+ful+y/i);
      await os.home(app);
    });

    await test.step('7. Open the Brk/Exp entry screen', async () => {
      await openBrkExp(app);
    });

    await test.step('8. Party QA_Brk_Party; add the item; read Rate', async () => {
      await pur.pickParty(app, party);
      await app.select('xpath=//ngb-modal-window[contains(.,"Bill Details")]//select', 'Manual', { optional: true, insideModal: true, ifText: 'Bill Details', note: 'Return of Bills = Manual' });
      await app.click('xpath=//ngb-modal-window[contains(.,"Bill Details")]//button[translate(normalize-space(),"ok","OK")="OK"]', { optional: true, insideModal: true, ifText: 'Bill Details', note: 'Bill Details: OK' });
      await app.sleep(1.5);
      await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', ITEM, { insideModal: true });
      await app.sleep(3);
      await app.press('Enter', { target: 'input#searchItems', note: `Take ${ITEM}` });
      await app.waitText('Closing Qty.', { note: 'Batch window' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Take the first batch' });
      await app.sleep(2);
      await pur.cell(app, 'quantity', 1);
      await app.sleep(1.5);
      const line = await lineValues(app);
      await app.note(`Line 1: ${JSON.stringify(line)}`);
      halt(app);
      await app.screenshot('TC_CMAS_028');
      expect(line.mrp, 'the line has an M.R.P.').toBeGreaterThan(0);
      expect(line.rate, 'The Brk/Exp entry Rate equals the item MRP for QA_Brk_Party').toBe(line.mrp);
      await pur.leaveBill(app);   // not saved
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await deleteLedger(app, party);
      await os.home(app);
    });
  }
});

/** Purchase > Brk/Exp Issue > Create (+): Entry Date kept (Enter), the 'Select Party' window is open (TC_CHEM_052). */
async function openBrkExp(app: App): Promise<void> {
  await pur.home(app);
  await app.openScreen('purchase_brk_exp', { note: 'Purchase > Brk/Exp Issue > Create (+)' });
  await app.sleep(2);
  await app.assertText('Brk/Exp Issue');
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true, unlessText: 'Select Party', note: 'Entry Date: Enter' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
}

/** M.R.P. and Rate of line 1, read by the column headers of the entry grid (the editor's value when a cell is open). */
async function lineValues(app: App): Promise<{ mrp: number; rate: number; raw: Record<string, string> }> {
  const raw = await app.page.evaluate(() => {
    const out: Record<string, string> = {};
    const heads = [...document.querySelectorAll('.ag-header-cell[col-id]')].filter((h) => !h.closest('ngb-modal-window')) as HTMLElement[];
    for (const [key, re] of [['mrp', /^m\.?\s*r\.?\s*p\.?$/i], ['rate', /^rate$/i]] as [string, RegExp][]) {
      const h = heads.find((x) => re.test((x.innerText || '').trim()));
      const id = h?.getAttribute('col-id');
      const cell = id ? document.querySelector(`[role=row][row-index="0"] [col-id="${id}"]`) as HTMLElement | null : null;
      const inp = cell?.querySelector('input') as HTMLInputElement | null;
      out[key] = inp ? inp.value : (cell?.innerText || '').trim();
      out[`${key}_col`] = id || '';
    }
    return out;
  });
  return { mrp: os.num(raw.mrp), rate: os.num(raw.rate), raw };
}
